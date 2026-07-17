import { Router } from 'express';
import { promotionsController } from './promotions.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { UserRole } from '../../shared/config/constants.js';

const router = Router();

// ─── Public Endpoints ─────────────────────────────────────
router.post('/validate', promotionsController.validatePromotion);

// ─── Admin Endpoints ──────────────────────────────────────
const adminRouter = Router();
adminRouter.use(authenticate, authorize(UserRole.ADMIN, UserRole.STAFF_KITCHEN));

adminRouter.post('/', promotionsController.createPromotion);
adminRouter.get('/', promotionsController.getPromotions);
adminRouter.get('/:id', promotionsController.getPromotionById);
adminRouter.put('/:id', promotionsController.updatePromotion);
adminRouter.delete('/:id', promotionsController.deletePromotion);

router.use('/admin', adminRouter);

export default router;
