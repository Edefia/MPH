import { Router } from 'express';
import { authController } from './auth.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { validate } from '../../shared/middleware/validate.js';
import { authLimiter } from '../../shared/middleware/rateLimiter.js';
import { audit } from '../../shared/middleware/audit.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyLoginOtpSchema,
} from './auth.validation.js';

const router = Router();

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 */
router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  audit('register', 'auth'),
  (req, res, next) => authController.register(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 */
router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  (req, res, next) => authController.login(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/verify-login-otp:
 *   post:
 *     summary: Verify OTP for login
 *     tags: [Auth]
 */
router.post(
  '/verify-login-otp',
  authLimiter,
  validate(verifyLoginOtpSchema),
  (req, res, next) => authController.verifyLoginOtp(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Auth]
 */
router.post(
  '/refresh',
  (req, res, next) => authController.refresh(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Auth]
 */
router.post(
  '/logout',
  authenticate,
  (req, res, next) => authController.logout(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/logout-all:
 *   post:
 *     summary: Logout from all devices
 *     tags: [Auth]
 */
router.post(
  '/logout-all',
  authenticate,
  (req, res, next) => authController.logoutAll(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Auth]
 */
router.get(
  '/me',
  authenticate,
  (req, res, next) => authController.getMe(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/profile:
 *   put:
 *     summary: Update user profile
 *     tags: [Auth]
 */
router.put(
  '/profile',
  authenticate,
  validate(updateProfileSchema),
  audit('update_profile', 'users'),
  (req, res, next) => authController.updateProfile(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/change-password:
 *   put:
 *     summary: Change password
 *     tags: [Auth]
 */
router.put(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  audit('change_password', 'users'),
  (req, res, next) => authController.changePassword(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/forgot-password:
 *   post:
 *     summary: Request password reset
 *     tags: [Auth]
 */
router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordSchema),
  (req, res, next) => authController.forgotPassword(req, res, next)
);

/**
 * @swagger
 * /api/v1/auth/reset-password:
 *   post:
 *     summary: Reset password with token
 *     tags: [Auth]
 */
router.post(
  '/reset-password',
  authLimiter,
  validate(resetPasswordSchema),
  (req, res, next) => authController.resetPassword(req, res, next)
);

export default router;
