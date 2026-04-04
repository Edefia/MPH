import { Router } from 'express';
import { captiveController } from './captive.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { audit } from '../../shared/middleware/audit.js';
import { UserRole } from '../../shared/config/constants.js';

const router = Router();

// Public captive portal pages (no auth needed for voucher activation)
router.get('/plans', (req, res, next) => captiveController.getPlans(req, res, next));
router.post('/activate', (req, res, next) => captiveController.activateVoucher(req, res, next));

// Protected routes
router.use(authenticate);

// Stats
router.get('/stats', authorize(UserRole.ADMIN), (req, res, next) => captiveController.getStats(req, res, next));

// Plans
router.post('/plans', authorize(UserRole.ADMIN), (req, res, next) => captiveController.createPlan(req, res, next));

// Vouchers
router.get('/vouchers', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), (req, res, next) => captiveController.getVouchers(req, res, next));
router.post('/vouchers/generate', authorize(UserRole.ADMIN), audit('generate', 'vouchers'), (req, res, next) => captiveController.generateVouchers(req, res, next));
router.put('/vouchers/:id/revoke', authorize(UserRole.ADMIN), audit('revoke', 'vouchers'), (req, res, next) => captiveController.revokeVoucher(req, res, next));

// Devices
router.get('/devices', authorize(UserRole.ADMIN, UserRole.STAFF_SECURITY), (req, res, next) => captiveController.getDevices(req, res, next));
router.put('/devices/:mac/block', authorize(UserRole.ADMIN), audit('block', 'devices'), (req, res, next) => captiveController.blockDevice(req, res, next));

export default router;
