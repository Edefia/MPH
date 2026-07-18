import { Request, Response, NextFunction } from 'express';
import { restaurantService } from './restaurant.service.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';
import { parsePagination } from '../../shared/utils/pagination.js';
import { uploadImage } from '../../shared/utils/uploadService.js';
import { getCurrentRestaurantStatus } from './operatingHours.service.js';

class RestaurantController {
  // ─── Categories ─────────────────────────────────────────
  async createCategory(req: Request, res: Response, next: NextFunction) {
    try { const cat = await restaurantService.createCategory(req.body); apiResponse({ res, statusCode: 201, message: 'Category created', data: { category: cat } }); } catch (e) { next(e); }
  }
  async getCategories(req: Request, res: Response, next: NextFunction) {
    try {
      const activeOnly = req.query.all !== 'true';
      const cats = await restaurantService.getCategories(activeOnly);
      apiResponse({ res, message: 'Categories retrieved', data: { categories: cats } });
    } catch (e) { next(e); }
  }
  async updateCategory(req: Request, res: Response, next: NextFunction) {
    try { const cat = await restaurantService.updateCategory(req.params.id as string, req.body); apiResponse({ res, message: 'Category updated', data: { category: cat } }); } catch (e) { next(e); }
  }
  async deleteCategory(req: Request, res: Response, next: NextFunction) {
    try { const cat = await restaurantService.deleteCategory(req.params.id as string); apiResponse({ res, message: 'Category deactivated', data: { category: cat } }); } catch (e) { next(e); }
  }

  // ─── Menu Items ─────────────────────────────────────────
  async createMenuItem(req: Request, res: Response, next: NextFunction) {
    try { const item = await restaurantService.createMenuItem(req.body); apiResponse({ res, statusCode: 201, message: 'Menu item created', data: { item } }); } catch (e) { next(e); }
  }
  async getMenuItems(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await restaurantService.getMenuItems(pagination, req.query); apiResponse({ res, message: 'Menu items retrieved', data: { items: result.items }, meta: result.meta }); } catch (e) { next(e); }
  }
  async updateMenuItem(req: Request, res: Response, next: NextFunction) {
    try { const item = await restaurantService.updateMenuItem(req.params.id as string, req.body); apiResponse({ res, message: 'Menu item updated', data: { item } }); } catch (e) { next(e); }
  }
  async toggleAvailability(req: Request, res: Response, next: NextFunction) {
    try { const item = await restaurantService.toggleAvailability(req.params.id as string); apiResponse({ res, message: `Item ${item.isAvailable ? 'available' : 'unavailable'}`, data: { item } }); } catch (e) { next(e); }
  }
  async toggleFeatured(req: Request, res: Response, next: NextFunction) {
    try { const item = await restaurantService.toggleFeatured(req.params.id as string); apiResponse({ res, message: `Item ${item.isFeatured ? 'featured' : 'unfeatured'}`, data: { item } }); } catch (e) { next(e); }
  }
  async togglePopular(req: Request, res: Response, next: NextFunction) {
    try { const item = await restaurantService.togglePopular(req.params.id as string); apiResponse({ res, message: `Item ${item.isPopular ? 'popular' : 'unpopular'}`, data: { item } }); } catch (e) { next(e); }
  }
  async deleteMenuItem(req: Request, res: Response, next: NextFunction) {
    try { await restaurantService.deleteMenuItem(req.params.id as string); apiResponse({ res, message: 'Menu item deleted' }); } catch (e) { next(e); }
  }

  // ─── Image Upload ───────────────────────────────────────
  async uploadImage(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        apiResponse({ res, statusCode: 400, success: false, message: 'No image file provided' });
        return;
      }
      const folder = (req.query.folder as string) || 'metro-plus/restaurant';
      const result = await uploadImage(req.file.buffer, { folder });
      if (!result.success) {
        apiResponse({ res, statusCode: 500, success: false, message: result.error || 'Upload failed' });
        return;
      }
      apiResponse({ res, statusCode: 201, message: 'Image uploaded', data: { url: result.url, publicId: result.publicId } });
    } catch (e) { next(e); }
  }

  // ─── Public Menu ────────────────────────────────────────
  async getPublicMenu(_req: Request, res: Response, next: NextFunction) {
    try { const menu = await restaurantService.getPublicMenu(); apiResponse({ res, message: 'Menu retrieved', data: { menu } }); } catch (e) { next(e); }
  }
  async getFeaturedItems(req: Request, res: Response, next: NextFunction) {
    try {
      const limit = parseInt(req.query.limit as string) || 6;
      const items = await restaurantService.getFeaturedItems(limit);
      apiResponse({ res, message: 'Featured items retrieved', data: { items } });
    } catch (e) { next(e); }
  }

  // ─── Guest Orders ──────────────────────────────────────
  async createGuestOrder(req: Request, res: Response, next: NextFunction) {
    try { const order = await restaurantService.createGuestOrder(req.body); apiResponse({ res, statusCode: 201, message: 'Order placed', data: { order } }); } catch (e) { next(e); }
  }

  // ─── Auth Orders ────────────────────────────────────────
  async createAuthOrder(req: Request, res: Response, next: NextFunction) {
    try { const order = await restaurantService.createAuthOrder(req.user!.userId, req.body); apiResponse({ res, statusCode: 201, message: 'Order placed', data: { order } }); } catch (e) { next(e); }
  }
  async getOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const customerId = req.user!.role === 'tenant' ? req.user!.userId : undefined;
      const result = await restaurantService.getOrders(pagination, req.query, customerId);
      apiResponse({ res, message: 'Orders retrieved', data: { orders: result.orders }, meta: result.meta });
    } catch (e) { next(e); }
  }
  async getOrderById(req: Request, res: Response, next: NextFunction) {
    try { const order = await restaurantService.getOrderById(req.params.id as string, req.user); apiResponse({ res, message: 'Order retrieved', data: { order } }); } catch (e) { next(e); }
  }
  async updateOrderStatus(req: Request, res: Response, next: NextFunction) {
    try { const order = await restaurantService.updateOrderStatus(req.params.id as string, req.body.status as string, req.user!.userId); apiResponse({ res, message: 'Order status updated', data: { order } }); } catch (e) { next(e); }
  }
  async getKitchenQueue(_req: Request, res: Response, next: NextFunction) {
    try { const queue = await restaurantService.getKitchenQueue(); apiResponse({ res, message: 'Kitchen queue', data: { queue } }); } catch (e) { next(e); }
  }
  async getStats(_req: Request, res: Response, next: NextFunction) {
    try { const stats = await restaurantService.getStats(); apiResponse({ res, message: 'Restaurant stats', data: { stats } }); } catch (e) { next(e); }
  }
  async getDashboard(_req: Request, res: Response, next: NextFunction) {
    try { const dashboard = await restaurantService.getDashboardData(); apiResponse({ res, message: 'Dashboard data', data: { dashboard } }); } catch (e) { next(e); }
  }
  async getCustomers(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const search = req.query.search as string | undefined;
      const result = await restaurantService.getCustomers(pagination, search);
      apiResponse({ res, message: 'Customers retrieved', data: { customers: result.customers }, meta: result.meta });
    } catch (e) { next(e); }
  }
  async getTopSellingItems(req: Request, res: Response, next: NextFunction) {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const items = await restaurantService.getTopSellingItems(limit);
      apiResponse({ res, message: 'Top selling items', data: { items } });
    } catch (e) { next(e); }
  }

  // ─── Payment ────────────────────────────────────────────
  async initiatePayment(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await restaurantService.initiateOrderPayment(req.params.id as string, req.body);
      apiResponse({ res, message: result.payment.message, data: { order: result.order, payment: result.payment } });
    } catch (e) { next(e); }
  }
  async submitPaymentOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await restaurantService.submitOrderPaymentOtp(req.params.id as string, req.body.otp);
      apiResponse({ res, message: result.payment.message, data: { order: result.order, payment: result.payment } });
    } catch (e) { next(e); }
  }
  async verifyPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await restaurantService.verifyOrderPayment(req.params.id as string);
      apiResponse({ res, message: 'Payment status', data: { order: result.order, payment: result.payment } });
    } catch (e) { next(e); }
  }

  async startMoolreCheckout(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await restaurantService.startMoolreGuestCheckout(req.body);
      apiResponse({
        res,
        message: result.payment.message,
        data: { order: result.order ?? null, payment: result.payment },
      });
    } catch (e) {
      next(e);
    }
  }

  async submitMoolreCheckoutOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const paymentRef = req.params.paymentRef as string;
      const payment = await restaurantService.submitMoolreGuestCheckoutOtp(paymentRef, req.body.otp);
      apiResponse({ res, message: payment.message, data: { order: null, payment } });
    } catch (e) {
      next(e);
    }
  }

  async getMoolreCheckoutStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await restaurantService.getMoolreGuestCheckoutStatus(req.params.paymentRef as string);
      apiResponse({ res, message: 'Checkout status', data });
    } catch (e) {
      next(e);
    }
  }

  async handlePaymentWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const signature = (req.headers['x-moolre-signature'] as string) || '';
      // Use preserved raw body for accurate signature verification
      const rawBody = (req as any).rawBody || JSON.stringify(req.body);
      const success = await restaurantService.handlePaymentWebhook(rawBody, signature, req.body);
      // Always return 200 to prevent retries
      apiResponse({ res, message: success ? 'Webhook processed' : 'Webhook failed', data: { received: true } });
    } catch (e) { next(e); }
  }

  async getRestaurantStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const current = await getCurrentRestaurantStatus();
      apiResponse({
        res,
        message: 'Restaurant status',
        data: {
          isOpen: current?.venue.isOpen ?? false,
          operatingStatus: current?.venue.operatingStatus ?? 'closed',
          nextChangeAt: current?.venue.nextStatusChange ?? null,
        },
      });
    } catch (e) {
      next(e);
    }
  }

  // ─── Newsletter ─────────────────────────────────────────
  async subscribeNewsletter(req: Request, res: Response, next: NextFunction) {
    try {
      const email = req.body.email;
      if (!email) {
        apiResponse({ res, statusCode: 400, message: 'Email is required', success: false });
        return;
      }
      await restaurantService.subscribeNewsletter(email);
      apiResponse({ res, message: 'Successfully subscribed to newsletter' });
    } catch (e) { next(e); }
  }

  // ─── Track Order ────────────────────────────────────────
  async trackOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const { orderNumber, phone } = req.query;
      const result = await restaurantService.trackOrder(orderNumber as string, phone as string);
      apiResponse({ res, message: 'Order tracked', data: { order: result } });
    } catch (e) { next(e); }
  }

  // ─── Payment Management ────────────────────────────────
  async getPaymentDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const period = (req.query.period as 'today' | 'week' | 'month') || 'today';
      const dashboard = await restaurantService.getPaymentDashboard(period);
      apiResponse({ res, message: 'Payment dashboard', data: { dashboard } });
    } catch (e) { next(e); }
  }
  async getPaymentTransactions(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const filters = {
        status: req.query.status as string | undefined,
        method: req.query.method as string | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        search: req.query.search as string | undefined,
      };
      const result = await restaurantService.getPaymentTransactions(pagination, filters);
      apiResponse({ res, message: 'Transactions retrieved', data: { transactions: result.transactions }, meta: result.meta });
    } catch (e) { next(e); }
  }
  async getFailedPayments(_req: Request, res: Response, next: NextFunction) {
    try {
      const failed = await restaurantService.getFailedPayments();
      apiResponse({ res, message: 'Failed payments', data: { payments: failed } });
    } catch (e) { next(e); }
  }
  async logRecoveryAttempt(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await restaurantService.logRecoveryAttempt(req.params.id as string);
      apiResponse({ res, message: 'Recovery attempt logged', data: { order } });
    } catch (e) { next(e); }
  }
  async markPaymentVerified(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await restaurantService.markPaymentManuallyVerified(req.params.id as string, req.user!.userId);
      apiResponse({ res, message: 'Payment manually verified', data: { order } });
    } catch (e) { next(e); }
  }
  async getPaymentAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const days = parseInt(req.query.days as string) || 7;
      const analytics = await restaurantService.getPaymentAnalytics(days);
      apiResponse({ res, message: 'Payment analytics', data: { analytics } });
    } catch (e) { next(e); }
  }
}

export const restaurantController = new RestaurantController();
