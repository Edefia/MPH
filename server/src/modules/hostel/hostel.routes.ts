import { Router } from 'express';
import { hostelController } from './hostel.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { audit } from '../../shared/middleware/audit.js';
import { UserRole } from '../../shared/config/constants.js';
import { createRoomSchema, updateRoomSchema, allocateTenantSchema, createMaintenanceSchema, createComplaintSchema, createBedSchema, updateTenantStatusSchema } from './hostel.validation.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ─── Stats ────────────────────────────────────────────────
router.get('/stats', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), (req, res, next) => hostelController.getStats(req, res, next));

// ─── Rooms ────────────────────────────────────────────────
router.get('/rooms', (req, res, next) => hostelController.getRooms(req, res, next));
router.post('/rooms', authorize(UserRole.ADMIN), validate(createRoomSchema), audit('create', 'rooms'), (req, res, next) => hostelController.createRoom(req, res, next));
router.get('/rooms/:id', (req, res, next) => hostelController.getRoomById(req, res, next));
router.put('/rooms/:id', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), validate(updateRoomSchema), audit('update', 'rooms'), (req, res, next) => hostelController.updateRoom(req, res, next));
router.delete('/rooms/:id', authorize(UserRole.ADMIN), audit('delete', 'rooms'), (req, res, next) => hostelController.deleteRoom(req, res, next));

// ─── Beds ─────────────────────────────────────────────────
router.get('/rooms/:roomId/beds', (req, res, next) => hostelController.getBedsInRoom(req, res, next));
router.post('/beds', authorize(UserRole.ADMIN), validate(createBedSchema), audit('create', 'beds'), (req, res, next) => hostelController.createBed(req, res, next));

// ─── Allocations ──────────────────────────────────────────
router.get('/allocations', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), (req, res, next) => hostelController.getAllocations(req, res, next));
router.post('/allocations', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), validate(allocateTenantSchema), audit('allocate', 'allocations'), (req, res, next) => hostelController.allocateTenant(req, res, next));
router.put('/allocations/:id/deallocate', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), audit('deallocate', 'allocations'), (req, res, next) => hostelController.deallocateTenant(req, res, next));

// ─── Tenants ──────────────────────────────────────────────
router.get('/tenants', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION, UserRole.STAFF_SECURITY), (req, res, next) => hostelController.getTenants(req, res, next));
router.put('/tenants/:id/status', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), validate(updateTenantStatusSchema), audit('status_update', 'tenants'), (req, res, next) => hostelController.updateTenantStatus(req, res, next));

// ─── Maintenance ──────────────────────────────────────────
router.get('/maintenance', (req, res, next) => hostelController.getMaintenanceRequests(req, res, next));
router.post('/maintenance', validate(createMaintenanceSchema), audit('create', 'maintenance'), (req, res, next) => hostelController.createMaintenance(req, res, next));
router.put('/maintenance/:id', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), audit('update', 'maintenance'), (req, res, next) => hostelController.updateMaintenanceStatus(req, res, next));

// ─── Complaints ───────────────────────────────────────────
router.get('/complaints', (req, res, next) => hostelController.getComplaints(req, res, next));
router.post('/complaints', validate(createComplaintSchema), audit('create', 'complaints'), (req, res, next) => hostelController.createComplaint(req, res, next));
router.put('/complaints/:id/resolve', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), audit('resolve', 'complaints'), (req, res, next) => hostelController.resolveComplaint(req, res, next));

export default router;
