import { Router } from 'express';
import { restaurantController } from './restaurant.controller.js';
import { venueController } from './venue.controller.js';
import { operatingHoursController } from './operatingHours.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { audit } from '../../shared/middleware/audit.js';
import { UserRole } from '../../shared/config/constants.js';
import { upload } from '../../shared/utils/uploadService.js';
import { createCategorySchema, createMenuItemSchema, updateMenuItemSchema, createOrderSchema, updateOrderStatusSchema } from './restaurant.validation.js';

const router = Router();
router.use(authenticate);

// ─── Dashboard ────────────────────────────────────────────
router.get('/dashboard', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.getDashboard(req, res, next));
router.get('/stats', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.getStats(req, res, next));

// ─── Image Upload ─────────────────────────────────────────
router.post('/upload', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), upload.single('image'), (req, res, next) => restaurantController.uploadImage(req, res, next));

// ─── Categories ───────────────────────────────────────────
router.get('/categories', (req, res, next) => restaurantController.getCategories(req, res, next));
router.post('/categories', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), validate(createCategorySchema), (req, res, next) => restaurantController.createCategory(req, res, next));
router.put('/categories/:id', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), validate(createCategorySchema), (req, res, next) => restaurantController.updateCategory(req, res, next));
router.delete('/categories/:id', authorize(UserRole.ADMIN), audit('delete', 'category'), (req, res, next) => restaurantController.deleteCategory(req, res, next));

// ─── Menu Items ───────────────────────────────────────────
router.get('/menu', (req, res, next) => restaurantController.getMenuItems(req, res, next));
router.post('/menu', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), validate(createMenuItemSchema), (req, res, next) => restaurantController.createMenuItem(req, res, next));
router.put('/menu/:id', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), validate(updateMenuItemSchema), (req, res, next) => restaurantController.updateMenuItem(req, res, next));
router.patch('/menu/:id/availability', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.toggleAvailability(req, res, next));
router.patch('/menu/:id/featured', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.toggleFeatured(req, res, next));
router.patch('/menu/:id/popular', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.togglePopular(req, res, next));
router.delete('/menu/:id', authorize(UserRole.ADMIN), audit('delete', 'menu'), (req, res, next) => restaurantController.deleteMenuItem(req, res, next));

// ─── Orders ───────────────────────────────────────────────
router.post('/orders', validate(createOrderSchema), (req, res, next) => restaurantController.createAuthOrder(req, res, next));
router.get('/orders', (req, res, next) => restaurantController.getOrders(req, res, next));
router.get('/orders/:id', (req, res, next) => restaurantController.getOrderById(req, res, next));
router.put('/orders/:id/status', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN, UserRole.STAFF_RECEPTION), validate(updateOrderStatusSchema), audit('update', 'orders'), (req, res, next) => restaurantController.updateOrderStatus(req, res, next));

// ─── Kitchen ──────────────────────────────────────────────
router.get('/kitchen/queue', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.getKitchenQueue(req, res, next));

// ─── Customers ────────────────────────────────────────────
router.get('/admin/customers', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.getCustomers(req, res, next));

// ─── Top Selling Items ───────────────────────────────────
router.get('/admin/top-selling', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.getTopSellingItems(req, res, next));

// ─── Reservations (Admin) ─────────────────────────────────
router.get('/admin/reservations', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN, UserRole.STAFF_RECEPTION), (req, res, next) => venueController.getReservations(req, res, next));
router.patch('/admin/reservations/:id/status', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), (req, res, next) => venueController.updateReservationStatus(req, res, next));

// Operating Hours
router.get('/admin/operating-hours', authorize(UserRole.ADMIN), (req, res, next) => operatingHoursController.getOperatingHours(req, res, next));
router.put('/admin/operating-hours', authorize(UserRole.ADMIN), (req, res, next) => operatingHoursController.updateOperatingHours(req, res, next));
router.post('/admin/operating-hours/special-dates', authorize(UserRole.ADMIN), (req, res, next) => operatingHoursController.addSpecialDate(req, res, next));
router.put('/admin/operating-hours/special-dates/:dateId', authorize(UserRole.ADMIN), (req, res, next) => operatingHoursController.updateSpecialDate(req, res, next));
router.delete('/admin/operating-hours/special-dates/:dateId', authorize(UserRole.ADMIN), (req, res, next) => operatingHoursController.removeSpecialDate(req, res, next));
router.post('/admin/operating-hours/pause', authorize(UserRole.ADMIN), (req, res, next) => operatingHoursController.pauseOrders(req, res, next));
router.delete('/admin/operating-hours/pause', authorize(UserRole.ADMIN), (req, res, next) => operatingHoursController.cancelPause(req, res, next));
router.post('/admin/operating-hours/manual-override', authorize(UserRole.ADMIN), (req, res, next) => operatingHoursController.setManualOverride(req, res, next));
router.delete('/admin/operating-hours/manual-override', authorize(UserRole.ADMIN), (req, res, next) => operatingHoursController.clearManualOverride(req, res, next));

// ─── Location Settings (Admin) ────────────────────────────
router.put('/admin/settings/location', authorize(UserRole.ADMIN), (req, res, next) => venueController.updateLocation(req, res, next));
router.post('/admin/settings/location/extract-coordinates', authorize(UserRole.ADMIN), (req, res, next) => venueController.extractCoordinates(req, res, next));

// ─── Payment Management (Admin / Kitchen) ─────────────────
router.get('/admin/payments/dashboard', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.getPaymentDashboard(req, res, next));
router.get('/admin/payments/transactions', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.getPaymentTransactions(req, res, next));
router.get('/admin/payments/failed', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.getFailedPayments(req, res, next));
router.post('/admin/payments/recover/:id', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), audit('recover', 'payments'), (req, res, next) => restaurantController.logRecoveryAttempt(req, res, next));
router.post('/admin/payments/verify/:id', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), audit('verify', 'payments'), (req, res, next) => restaurantController.markPaymentVerified(req, res, next));
router.get('/admin/payments/analytics', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), (req, res, next) => restaurantController.getPaymentAnalytics(req, res, next));

// ─── SMS Balance (Admin / Kitchen) ────────────────────────
router.get('/admin/sms-balance', authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN), async (req, res, next) => {
  try {
    const { getSmsBalance } = await import('../../shared/utils/smsService.js');
    const balance = await getSmsBalance();
    res.json({ success: true, data: { balance } });
  } catch(e) { next(e); }
});

// ─── SMS Test (Admin) ─────────────────────────────────────
router.post('/admin/test-sms', authorize(UserRole.ADMIN), async (req, res, next) => {
  try {
    const { testSMS } = await import('../../shared/utils/smsService.js');
    const phone = req.body.phone as string;
    if (!phone || phone.length < 10) {
      res.status(400).json({ success: false, message: 'Provide a valid phone number in the body: { "phone": "0241234567" }' });
      return;
    }
    const result = await testSMS(phone);
    res.json({ success: result.success, message: result.details });
  } catch (e) { next(e); }
});

export default router;
