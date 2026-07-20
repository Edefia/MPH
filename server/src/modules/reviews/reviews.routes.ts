import { Router } from 'express';
import { reviewsController } from './reviews.controller.js';
import { upload } from '../../shared/utils/uploadService.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { UserRole } from '../../shared/config/constants.js';

const router = Router();

// ─── Public Endpoints ─────────────────────────────────────
router.get('/', reviewsController.getPublicReviews);
router.get('/item/:menuItemId', reviewsController.getItemReviews);
router.get('/verify/:token', reviewsController.verifyToken);
router.post('/', reviewsController.submitReview);
router.post('/upload-photo', upload.single('photo'), reviewsController.uploadPhoto);

// ─── Admin Endpoints ──────────────────────────────────────
const adminRouter = Router();
adminRouter.use(authenticate, authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN));

adminRouter.get('/', reviewsController.getAdminReviews);
adminRouter.get('/analytics', reviewsController.getAnalytics);
adminRouter.patch('/bulk-status', reviewsController.bulkUpdateStatus);
adminRouter.patch('/:id/status', reviewsController.updateStatus);
adminRouter.post('/:id/reply', reviewsController.addReply);
adminRouter.delete('/:id/reply', reviewsController.deleteReply);
adminRouter.put('/featured/reorder', reviewsController.reorderFeatured);
adminRouter.delete('/:id', reviewsController.deleteReview);

router.use('/admin', adminRouter);

export default router;
