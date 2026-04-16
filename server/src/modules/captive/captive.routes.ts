import { Router } from 'express';
import { captiveController } from './captive.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { rateLimiter } from '../../shared/middleware/rateLimiter.js';
import { UserRole } from '../../shared/config/constants.js';

const router = Router();

// ─── Captive Portal Rate Limiter ─────────────────────────────
const captiveLoginLimiter = rateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 10,
  keyPrefix: 'captive-login',
  message: 'Too many login attempts. Please wait 5 minutes.',
});

const captivePurchaseLimiter = rateLimiter({
  windowMs: 1 * 60 * 1000,
  max: 3,
  keyPrefix: 'captive-purchase',
  message: 'Too many purchase requests. Please wait a moment.',
});

// ═══════════════════════════════════════════════════════════════
//  PUBLIC ROUTES — No authentication required
// ═══════════════════════════════════════════════════════════════

router.get('/plans', (req, res, next) => captiveController.getActivePlans(req, res, next));

router.post('/portal/login', captiveLoginLimiter, (req, res, next) => captiveController.portalLogin(req, res, next));
router.post('/portal/validate', (req, res, next) => captiveController.portalValidate(req, res, next));
router.post('/portal/logout', (req, res, next) => captiveController.portalLogout(req, res, next));

router.post('/portal/purchase', captivePurchaseLimiter, (req, res, next) => captiveController.portalPurchase(req, res, next));
router.get('/portal/payment/:ref', (req, res, next) => captiveController.portalVerifyPayment(req, res, next));
router.post('/portal/payments/webhook', (req, res, next) => captiveController.portalPaymentWebhook(req, res, next));
router.post('/portal/activate', (req, res, next) => captiveController.portalActivateVoucher(req, res, next));

// ═══════════════════════════════════════════════════════════════
//  ADMIN ROUTES — Authentication + Authorization required
// ═══════════════════════════════════════════════════════════════

router.use(authenticate);

router.get('/stats', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), (req, res, next) => captiveController.getStats(req, res, next));

// Plans
router.get('/admin/plans', authorize(UserRole.ADMIN), (req, res, next) => captiveController.getAllPlans(req, res, next));
router.get('/admin/plans/:id', authorize(UserRole.ADMIN), (req, res, next) => captiveController.getPlanById(req, res, next));
router.post('/admin/plans', authorize(UserRole.ADMIN), (req, res, next) => captiveController.createPlan(req, res, next));
router.put('/admin/plans/:id', authorize(UserRole.ADMIN), (req, res, next) => captiveController.updatePlan(req, res, next));
router.delete('/admin/plans/:id', authorize(UserRole.ADMIN), (req, res, next) => captiveController.deletePlan(req, res, next));

// Vouchers
router.get('/admin/vouchers', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), (req, res, next) => captiveController.getVouchers(req, res, next));
router.post('/admin/vouchers/generate', authorize(UserRole.ADMIN), (req, res, next) => captiveController.generateVouchers(req, res, next));
router.put('/admin/vouchers/:id/revoke', authorize(UserRole.ADMIN), (req, res, next) => captiveController.revokeVoucher(req, res, next));

// Devices
router.get('/admin/devices', authorize(UserRole.ADMIN, UserRole.STAFF_SECURITY), (req, res, next) => captiveController.getDevices(req, res, next));
router.put('/admin/devices/:mac/block', authorize(UserRole.ADMIN), (req, res, next) => captiveController.blockDevice(req, res, next));
router.put('/admin/devices/:mac/unblock', authorize(UserRole.ADMIN), (req, res, next) => captiveController.unblockDevice(req, res, next));

// Sessions
router.get('/admin/sessions', authorize(UserRole.ADMIN, UserRole.STAFF_SECURITY), (req, res, next) => captiveController.getSessions(req, res, next));
router.put('/admin/sessions/:id/end', authorize(UserRole.ADMIN), (req, res, next) => captiveController.endSession(req, res, next));

// Subscriptions
router.get('/admin/subscriptions', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), (req, res, next) => captiveController.getSubscriptions(req, res, next));

// Users
router.get('/admin/users', authorize(UserRole.ADMIN), (req, res, next) => captiveController.getUsers(req, res, next));

// Cleanup
router.post('/admin/cleanup', authorize(UserRole.ADMIN), (req, res, next) => captiveController.runCleanup(req, res, next));

export default router;
