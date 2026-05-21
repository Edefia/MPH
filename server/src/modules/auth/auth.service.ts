import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { User, Session, IUser } from './auth.model.js';
import { env } from '../../shared/config/environment.js';
import {
  ARGON2_OPTIONS,
  MAX_LOGIN_ATTEMPTS,
  LOCK_DURATION_MINUTES,
  REFRESH_TOKEN_BYTES,
  UserRole,
} from '../../shared/config/constants.js';
import { generateToken, hashSHA256 } from '../../shared/utils/encryption.js';
import { blacklistCache, sessionCache } from '../../shared/utils/smartCache.js';
import { sendEmail, emailTemplates } from '../../shared/utils/emailService.js';
import { SystemSettings } from '../../shared/config/settings.model.js';
import { eventBus, SystemEvents } from '../../shared/events/eventBus.js';
import { createAuditLog } from '../../shared/middleware/audit.js';
import { logger } from '../../shared/utils/logger.js';
import {
  AppError,
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../../shared/middleware/errorHandler.js';
import type {
  RegisterInput,
  LoginInput,
  UpdateProfileInput,
  ChangePasswordInput,
} from './auth.validation.js';

// ─── Token Payload ───────────────────────────────────────────
interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

// ─── Auth Service ────────────────────────────────────────────
class AuthService {
  /**
   * Register a new user
   */
  async register(input: RegisterInput, ip: string = '') {
    // Check if email already exists
    const existingEmail = await User.findOne({ email: input.email });
    if (existingEmail) {
      throw ConflictError('An account with this email already exists');
    }

    // Check if phone already exists
    const existingPhone = await User.findOne({ phone: input.phone });
    if (existingPhone) {
      throw ConflictError('An account with this phone number already exists');
    }

    // Hash password with Argon2
    const hashedPassword = await argon2.hash(input.password, ARGON2_OPTIONS);

    // Create user
    const user = await User.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      password: hashedPassword,
      role: UserRole.TENANT, // Force tenant role on self-registration
    });

    // Generate tokens
    const { accessToken, refreshToken } = await this.generateTokens(user, ip);

    // Send welcome email (async, non-blocking)
    const template = emailTemplates.welcome(user.firstName);
    sendEmail({
      to: user.email,
      subject: template.subject,
      html: template.html,
    }).catch((err) => logger.error('Welcome email failed:', err));

    // Emit event
    eventBus.publish(SystemEvents.USER_REGISTERED, {
      userId: user._id,
      email: user.email,
      role: user.role,
    });

    // Audit
    await createAuditLog({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      action: 'user.register',
      resource: 'users',
      resourceId: user._id.toString(),
      ip,
    });

    logger.info(`New user registered: ${user.email} (${user.role})`);

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  /**
   * Login user
   */
  async login(input: LoginInput, ip: string = '', userAgent: string = '') {
    // Find user with password
    const user = await User.findOne({ email: input.email }).select('+password');

    if (!user) {
      throw UnauthorizedError('Invalid email or password');
    }

    // Check if account is active
    if (!user.isActive) {
      throw UnauthorizedError('Your account has been deactivated. Contact admin.');
    }

    // Check if account is locked
    if (user.lockUntil && user.lockUntil > new Date()) {
      const minutesLeft = Math.ceil(
        (user.lockUntil.getTime() - Date.now()) / 60000
      );
      throw UnauthorizedError(
        `Account locked due to too many failed attempts. Try again in ${minutesLeft} minutes.`
      );
    }

    // Verify password
    const isPasswordValid = await argon2.verify(user.password, input.password);

    if (!isPasswordValid) {
      // Increment login attempts
      user.loginAttempts += 1;

      if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(
          Date.now() + LOCK_DURATION_MINUTES * 60 * 1000
        );
        user.loginAttempts = 0;
        await user.save();
        throw UnauthorizedError(
          `Account locked after ${MAX_LOGIN_ATTEMPTS} failed attempts. Try again in ${LOCK_DURATION_MINUTES} minutes.`
        );
      }

      await user.save();
      throw UnauthorizedError('Invalid email or password');
    }

    // Check if password change is forced
    if (user.forcePasswordChange) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const hashedOtp = hashSHA256(otp);

      user.passwordResetToken = hashedOtp;
      user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
      await user.save();

      // Send OTP via SMS
      const { sendSMS } = await import('../../shared/utils/smsService.js');
      await sendSMS({
        to: user.phone,
        message: `Your Metro Plus Hostel password reset code is: ${otp}. It expires in 15 minutes.`
      });

      return {
        requiresPasswordReset: true,
        email: user.email,
        message: 'For security reasons, you must change your temporary password. A reset code has been sent to your phone.',
      };
    }

    // Check if 2FA/OTP is required
    const otpSetting = await SystemSettings.findOne({ key: 'REQUIRE_LOGIN_OTP' });
    if (otpSetting && otpSetting.value === 'true') {
      // Generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const hashedOtp = hashSHA256(otp);

      user.twoFactorOtp = hashedOtp;
      user.twoFactorExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 mins
      await user.save();

      // Send OTP via SMS
      const { sendSMS } = await import('../../shared/utils/smsService.js');
      await sendSMS({
        to: user.phone,
        message: `Your Metro Plus Hostel login code is: ${otp}. It expires in 5 minutes. Do not share this code.`
      });

      return {
        requiresOtp: true,
        email: user.email, // So frontend can pass it to verify
      };
    }

    // Reset login attempts on successful login
    user.loginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    user.lastLoginIp = ip;
    await user.save();

    // Generate tokens
    const { accessToken, refreshToken } = await this.generateTokens(
      user,
      ip,
      userAgent
    );

    // Emit event
    eventBus.publish(SystemEvents.USER_LOGIN, {
      userId: user._id,
      email: user.email,
      ip,
    });

    // Audit
    await createAuditLog({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      action: 'user.login',
      resource: 'sessions',
      ip,
    });

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  /**
   * Verify Login OTP
   */
  async verifyLoginOtp(email: string, otp: string, ip: string = '', userAgent: string = '') {
    const hashedOtp = hashSHA256(otp);

    const user = await User.findOne({
      email,
      twoFactorOtp: hashedOtp,
      twoFactorExpires: { $gt: new Date() },
    });

    if (!user) {
      throw UnauthorizedError('Invalid or expired OTP');
    }

    // Reset login attempts and OTP
    user.loginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    user.lastLoginIp = ip;
    user.twoFactorOtp = null;
    user.twoFactorExpires = null;
    await user.save();

    // Generate tokens
    const { accessToken, refreshToken } = await this.generateTokens(
      user,
      ip,
      userAgent
    );

    eventBus.publish(SystemEvents.USER_LOGIN, {
      userId: user._id,
      email: user.email,
      ip,
    });

    await createAuditLog({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      action: 'user.login_otp',
      resource: 'sessions',
      ip,
    });

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  /**
   * Refresh access token
   */
  async refreshToken(token: string, ip: string = '') {
    // Hash the token for lookup
    const hashedToken = hashSHA256(token);

    // Find session
    const session = await Session.findOne({ refreshToken: hashedToken });

    if (!session) {
      throw UnauthorizedError('Invalid refresh token');
    }

    // Check expiration
    if (session.expiresAt < new Date()) {
      await Session.deleteOne({ _id: session._id });
      throw UnauthorizedError('Refresh token expired. Please log in again.');
    }

    // Find user
    const user = await User.findById(session.userId);
    if (!user || !user.isActive) {
      await Session.deleteOne({ _id: session._id });
      throw UnauthorizedError('User not found or inactive');
    }

    // Rotate refresh token (invalidate old, create new)
    await Session.deleteOne({ _id: session._id });
    const { accessToken, refreshToken: newRefreshToken } =
      await this.generateTokens(user, ip);

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Logout user (invalidate tokens)
   */
  async logout(accessToken: string, refreshToken?: string) {
    // Blacklist the access token
    try {
      const decoded = jwt.decode(accessToken) as any;
      if (decoded?.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) {
          blacklistCache.add(accessToken, ttl);
        }
      }
    } catch {
      // Token might already be invalid, that's fine
    }

    // Invalidate refresh token session
    if (refreshToken) {
      const hashedToken = hashSHA256(refreshToken);
      await Session.deleteOne({ refreshToken: hashedToken });
    }
  }

  /**
   * Logout from all devices
   */
  async logoutAll(userId: string) {
    await Session.deleteMany({ userId });
    sessionCache.delAll(userId);
    logger.info(`All sessions terminated for user: ${userId}`);
  }

  /**
   * Get current user profile
   */
  async getProfile(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw NotFoundError('User');
    }
    return this.sanitizeUser(user);
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, input: UpdateProfileInput) {
    const user = await User.findById(userId);
    if (!user) {
      throw NotFoundError('User');
    }

    // Check phone uniqueness if changing
    if (input.phone && input.phone !== user.phone) {
      const phoneExists = await User.findOne({ phone: input.phone });
      if (phoneExists) {
        throw ConflictError('This phone number is already in use');
      }
    }

    Object.assign(user, input);
    await user.save();

    eventBus.publish(SystemEvents.USER_UPDATED, {
      userId: user._id,
      changes: Object.keys(input),
    });

    return this.sanitizeUser(user);
  }

  /**
   * Change password
   */
  async changePassword(userId: string, input: ChangePasswordInput, ip: string = '') {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw NotFoundError('User');
    }

    // Verify current password
    const isValid = await argon2.verify(user.password, input.currentPassword);
    if (!isValid) {
      throw BadRequestError('Current password is incorrect');
    }

    // Hash new password
    user.password = await argon2.hash(input.newPassword, ARGON2_OPTIONS);
    await user.save();

    // Invalidate all sessions (force re-login)
    await this.logoutAll(userId);

    // Audit
    await createAuditLog({
      userId: user._id.toString(),
      email: user.email,
      action: 'user.password_change',
      resource: 'users',
      resourceId: userId,
      ip,
    });
  }

  /**
   * Forgot password — generate 6-digit OTP sent via SMS
   */
  async forgotPassword(email: string) {
    const user = await User.findOne({ email });

    // Always return success (prevent email enumeration)
    if (!user) return;

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = hashSHA256(otp);

    user.passwordResetToken = hashedOtp;
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    await user.save({ validateModifiedOnly: true });

    // Send OTP via SMS
    const { sendSMS } = await import('../../shared/utils/smsService.js');
    await sendSMS({
      to: user.phone,
      message: `Your Metro Plus Hostel password reset code is: ${otp}. It expires in 15 minutes. Do not share this code.`
    });
  }

  /**
   * Reset password using OTP
   */
  async resetPassword(email: string, otp: string, newPassword: string) {
    const hashedOtp = hashSHA256(otp);

    const user = await User.findOne({
      email,
      passwordResetToken: hashedOtp,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) {
      throw BadRequestError('Invalid or expired reset code');
    }

    user.password = await argon2.hash(newPassword, ARGON2_OPTIONS);
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    user.loginAttempts = 0;
    user.lockUntil = null;
    user.forcePasswordChange = false;
    await user.save();

    // Invalidate all sessions
    await this.logoutAll(user._id.toString());

    eventBus.publish(SystemEvents.PASSWORD_RESET, {
      userId: user._id,
      email: user.email,
    });
  }

  // ─── Private Helpers ──────────────────────────────────────

  /**
   * Generate access + refresh tokens
   */
  private async generateTokens(
    user: IUser,
    ip: string = '',
    device: string = 'Unknown'
  ) {
    const payload: TokenPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    // Access token (short-lived)
    const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET as jwt.Secret, {
      expiresIn: env.JWT_ACCESS_EXPIRY as any,
    });

    // Refresh token (random + stored in DB)
    const rawRefreshToken = generateToken(REFRESH_TOKEN_BYTES);
    const hashedRefreshToken = hashSHA256(rawRefreshToken);

    // Parse refresh expiry to milliseconds
    const refreshExpiryMs = this.parseExpiry(env.JWT_REFRESH_EXPIRY);

    // Store session
    await Session.create({
      userId: user._id,
      refreshToken: hashedRefreshToken,
      device,
      ip,
      expiresAt: new Date(Date.now() + refreshExpiryMs),
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
    };
  }

  /**
   * Parse time string (e.g., '7d', '15m', '1h') to milliseconds
   */
  private parseExpiry(expiry: string): number {
    const unit = expiry.slice(-1);
    const value = parseInt(expiry.slice(0, -1));

    switch (unit) {
      case 's': return value * 1000;
      case 'm': return value * 60 * 1000;
      case 'h': return value * 60 * 60 * 1000;
      case 'd': return value * 24 * 60 * 60 * 1000;
      default: return 7 * 24 * 60 * 60 * 1000; // Default 7 days
    }
  }

  /**
   * Remove sensitive fields from user object
   */
  private sanitizeUser(user: IUser) {
    return {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

export const authService = new AuthService();
