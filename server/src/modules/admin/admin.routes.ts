import { Router } from 'express';
import { adminController } from './admin.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { audit } from '../../shared/middleware/audit.js';
import { UserRole } from '../../shared/config/constants.js';

const router = Router();
router.use(authenticate, authorize(UserRole.ADMIN));

// Dashboard
router.get('/dashboard', (req, res, next) => adminController.getDashboard(req, res, next));

// Users
router.get('/users', (req, res, next) => adminController.getUsers(req, res, next));
router.get('/users/:id', (req, res, next) => adminController.getUserById(req, res, next));
router.post('/users', audit('create_user', 'users'), (req, res, next) => adminController.createUser(req, res, next));
router.put('/users/:id', audit('update_user', 'users'), (req, res, next) => adminController.updateUser(req, res, next));
router.put('/users/:id/role', audit('change_role', 'users'), (req, res, next) => adminController.updateUserRole(req, res, next));
router.put('/users/:id/toggle-active', audit('toggle_active', 'users'), (req, res, next) => adminController.toggleUserActive(req, res, next));
router.delete('/users/:id', audit('delete_user', 'users'), (req, res, next) => adminController.deleteUser(req, res, next));

// Audit Logs
router.get('/audit-logs', (req, res, next) => adminController.getAuditLogs(req, res, next));

// System
router.get('/health', (req, res, next) => adminController.getSystemHealth(req, res, next));

export default router;
