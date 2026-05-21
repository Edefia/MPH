import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service.js';
import { apiResponse, apiError } from '../../shared/utils/apiResponse.js';
import { logger } from '../../shared/utils/logger.js';

class AuthController {
  /**
   * POST /api/v1/auth/register
   */
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.register(req.body, req.ip || '');

      // Set refresh token as HTTP-only cookie
      this.setRefreshTokenCookie(res, result.refreshToken);

      apiResponse({
        res,
        statusCode: 201,
        message: 'Registration successful',
        data: {
          user: result.user,
          accessToken: result.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/login
   */
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.login(
        req.body,
        req.ip || '',
        req.get('user-agent') || ''
      );

      if (result.requiresPasswordReset) {
        apiResponse({
          res,
          message: result.message,
          data: {
            requiresPasswordReset: true,
            email: result.email,
          },
        });
        return;
      }

      if (result.requiresOtp) {
        apiResponse({
          res,
          message: 'OTP sent. Please verify.',
          data: {
            requiresOtp: true,
            email: result.email,
          },
        });
        return;
      }

      this.setRefreshTokenCookie(res, result.refreshToken!);

      apiResponse({
        res,
        message: 'Login successful',
        data: {
          user: result.user,
          accessToken: result.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/verify-login-otp
   */
  async verifyLoginOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.verifyLoginOtp(
        req.body.email,
        req.body.otp,
        req.ip || '',
        req.get('user-agent') || ''
      );

      this.setRefreshTokenCookie(res, result.refreshToken);

      apiResponse({
        res,
        message: 'Login successful',
        data: {
          user: result.user,
          accessToken: result.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/refresh
   */
  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      // Get refresh token from cookie or body
      const refreshToken =
        req.cookies?.refreshToken || req.body.refreshToken;

      if (!refreshToken) {
        apiError(res, 400, 'Refresh token is required');
        return;
      }

      const result = await authService.refreshToken(refreshToken, req.ip || '');

      this.setRefreshTokenCookie(res, result.refreshToken);

      apiResponse({
        res,
        message: 'Token refreshed',
        data: {
          accessToken: result.accessToken,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/logout
   */
  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const accessToken = req.headers.authorization?.split(' ')[1] || '';
      const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

      await authService.logout(accessToken, refreshToken);

      // Clear refresh token cookie
      res.clearCookie('refreshToken');

      apiResponse({
        res,
        message: 'Logged out successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/logout-all
   */
  async logoutAll(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        apiError(res, 401, 'Authentication required');
        return;
      }

      await authService.logoutAll(req.user.userId);
      res.clearCookie('refreshToken');

      apiResponse({
        res,
        message: 'Logged out of all devices',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/auth/me
   */
  async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        apiError(res, 401, 'Authentication required');
        return;
      }

      const user = await authService.getProfile(req.user.userId);

      apiResponse({
        res,
        message: 'Profile retrieved',
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/v1/auth/profile
   */
  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        apiError(res, 401, 'Authentication required');
        return;
      }

      const user = await authService.updateProfile(req.user.userId, req.body);

      apiResponse({
        res,
        message: 'Profile updated',
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/v1/auth/change-password
   */
  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        apiError(res, 401, 'Authentication required');
        return;
      }

      await authService.changePassword(req.user.userId, req.body, req.ip || '');

      res.clearCookie('refreshToken');

      apiResponse({
        res,
        message: 'Password changed. Please log in again.',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/forgot-password
   */
  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.forgotPassword(req.body.email);

      // Always return success (prevent email enumeration)
      apiResponse({
        res,
        message: 'If an account exists with that email, a reset link has been sent.',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/reset-password
   */
  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.resetPassword(req.body.email, req.body.otp, req.body.password);

      apiResponse({
        res,
        message: 'Password reset successful. Please log in.',
      });
    } catch (error) {
      next(error);
    }
  }

  // ─── Private Helpers ──────────────────────────────────────

  private setRefreshTokenCookie(res: Response, token: string) {
    res.cookie('refreshToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/api/v1/auth/refresh',
    });
  }
}

export const authController = new AuthController();
