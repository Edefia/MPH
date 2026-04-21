import { Request, Response, NextFunction } from 'express';
import { captiveService } from './captive.service.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';
import { parsePagination } from '../../shared/utils/pagination.js';
import {
  portalLoginSchema,
  portalValidateSchema,
  portalLogoutSchema,
  purchasePlanSchema,
  activateVoucherSchema,
  createPlanSchema,
  updatePlanSchema,
  generateVouchersSchema,
} from './captive.validation.js';
import { apiError } from '../../shared/utils/apiResponse.js';

class CaptiveController {

  // ═══════════════════════════════════════════════════════════
  //  PUBLIC — Captive Portal Endpoints
  // ═══════════════════════════════════════════════════════════

  /**
   * POST /captive/portal/login
   * Login via phone + voucher code + MAC address
   */
  async portalLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = portalLoginSchema.safeParse(req.body);
      if (!parsed.success) {
        return apiError(res, 400, 'Validation failed', parsed.error.flatten().fieldErrors as any);
      }
      const result = await captiveService.portalLogin(parsed.data);
      apiResponse({ res, message: 'Connected to Metro WiFi!', data: result });
    } catch (e) { next(e); }
  }

  /**
   * POST /captive/portal/validate
   * Validate if a MAC has an active session
   */
  async portalValidate(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = portalValidateSchema.safeParse(req.body);
      if (!parsed.success) {
        return apiError(res, 400, 'Validation failed', parsed.error.flatten().fieldErrors as any);
      }
      const result = await captiveService.portalValidate(parsed.data.clientMac);
      apiResponse({ res, message: result.authorized ? 'Session valid' : 'Session invalid', data: result });
    } catch (e) { next(e); }
  }

  /**
   * POST /captive/portal/logout
   * End session and disconnect
   */
  async portalLogout(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = portalLogoutSchema.safeParse(req.body);
      if (!parsed.success) {
        return apiError(res, 400, 'Validation failed', parsed.error.flatten().fieldErrors as any);
      }
      const result = await captiveService.portalLogout(parsed.data.phone, parsed.data.clientMac);
      apiResponse({ res, message: 'Disconnected from Metro WiFi', data: result });
    } catch (e) { next(e); }
  }

  /**
   * POST /captive/portal/purchase
   * Buy a plan and receive voucher via SMS
   */
  async portalPurchase(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = purchasePlanSchema.safeParse(req.body);
      if (!parsed.success) {
        return apiError(res, 400, 'Validation failed', parsed.error.flatten().fieldErrors as any);
      }
      const result = await captiveService.purchasePlan(parsed.data);
      apiResponse({ res, statusCode: 201, message: result.message, data: result });
    } catch (e) { next(e); }
  }

  /**
   * GET /captive/portal/payment/:ref
   * Poll for payment success
   */
  async portalVerifyPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await captiveService.verifyPlanPayment(req.params.ref as string);
      apiResponse({ res, message: result.message, data: result });
    } catch (e) { next(e); }
  }

  /**
   * POST /captive/portal/payments/webhook
   * Moolre webhook callback
   */
  async portalPaymentWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const rawBody = JSON.stringify(req.body);
      const signature = req.headers['x-moolre-signature'] as string || '';
      
      const success = await captiveService.handlePaymentWebhook(rawBody, signature, req.body);
      if (success) {
        res.status(200).send('OK');
      } else {
        res.status(400).send('Invalid webhook');
      }
    } catch (e) {
      next(e);
    }
  }

  /**
   * POST /captive/portal/activate
   * Activate a voucher code
   */
  async portalActivateVoucher(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = activateVoucherSchema.safeParse(req.body);
      if (!parsed.success) {
        return apiError(res, 400, 'Validation failed', parsed.error.flatten().fieldErrors as any);
      }
      const result = await captiveService.activateVoucher(parsed.data);
      apiResponse({ res, message: result.message, data: result });
    } catch (e) { next(e); }
  }

  /**
   * GET /captive/plans
   * Get all active plans (public)
   */
  async getActivePlans(_req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await captiveService.getActivePlans();
      apiResponse({ res, message: 'WiFi plans', data: { plans } });
    } catch (e) { next(e); }
  }

  // ═══════════════════════════════════════════════════════════
  //  ADMIN — Dashboard & Management
  // ═══════════════════════════════════════════════════════════

  async getStats(_req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await captiveService.getStats();
      apiResponse({ res, message: 'WiFi stats', data: { stats } });
    } catch (e) { next(e); }
  }

  // ─── Plans ────────────────────────────────────────────────

  async getAllPlans(_req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await captiveService.getAllPlans();
      apiResponse({ res, message: 'All WiFi plans', data: { plans } });
    } catch (e) { next(e); }
  }

  async getPlanById(req: Request, res: Response, next: NextFunction) {
    try {
      const plan = await captiveService.getPlanById(req.params.id as string);
      apiResponse({ res, message: 'WiFi plan', data: { plan } });
    } catch (e) { next(e); }
  }

  async createPlan(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createPlanSchema.safeParse(req.body);
      if (!parsed.success) {
        return apiError(res, 400, 'Validation failed', parsed.error.flatten().fieldErrors as any);
      }
      const plan = await captiveService.createPlan(parsed.data);
      apiResponse({ res, statusCode: 201, message: 'Plan created', data: { plan } });
    } catch (e) { next(e); }
  }

  async updatePlan(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = updatePlanSchema.safeParse(req.body);
      if (!parsed.success) {
        return apiError(res, 400, 'Validation failed', parsed.error.flatten().fieldErrors as any);
      }
      const plan = await captiveService.updatePlan(req.params.id as string, parsed.data);
      apiResponse({ res, message: 'Plan updated', data: { plan } });
    } catch (e) { next(e); }
  }

  async deletePlan(req: Request, res: Response, next: NextFunction) {
    try {
      await captiveService.deletePlan(req.params.id as string);
      apiResponse({ res, message: 'Plan deleted' });
    } catch (e) { next(e); }
  }

  // ─── Vouchers ─────────────────────────────────────────────

  async generateVouchers(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = generateVouchersSchema.safeParse(req.body);
      if (!parsed.success) {
        return apiError(res, 400, 'Validation failed', parsed.error.flatten().fieldErrors as any);
      }
      const vouchers = await captiveService.generateVouchers(parsed.data, req.user!.userId);
      apiResponse({ res, statusCode: 201, message: `${vouchers.length} vouchers generated`, data: { vouchers } });
    } catch (e) { next(e); }
  }

  async getVouchers(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const result = await captiveService.getVouchers(pagination, req.query);
      apiResponse({ res, message: 'Vouchers', data: { vouchers: result.vouchers }, meta: result.meta });
    } catch (e) { next(e); }
  }

  async revokeVoucher(req: Request, res: Response, next: NextFunction) {
    try {
      const voucher = await captiveService.revokeVoucher(req.params.id as string);
      apiResponse({ res, message: 'Voucher revoked', data: { voucher } });
    } catch (e) { next(e); }
  }

  // ─── Devices ──────────────────────────────────────────────

  async getDevices(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const result = await captiveService.getDevices(pagination, req.query);
      apiResponse({ res, message: 'Devices', data: { devices: result.devices }, meta: result.meta });
    } catch (e) { next(e); }
  }

  async blockDevice(req: Request, res: Response, next: NextFunction) {
    try {
      const device = await captiveService.blockDevice(req.params.mac as string);
      apiResponse({ res, message: 'Device blocked', data: { device } });
    } catch (e) { next(e); }
  }

  async unblockDevice(req: Request, res: Response, next: NextFunction) {
    try {
      const device = await captiveService.unblockDevice(req.params.mac as string);
      apiResponse({ res, message: 'Device unblocked', data: { device } });
    } catch (e) { next(e); }
  }

  // ─── Sessions ─────────────────────────────────────────────

  async getSessions(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const result = await captiveService.getSessions(pagination, req.query);
      apiResponse({ res, message: 'Sessions', data: { sessions: result.sessions }, meta: result.meta });
    } catch (e) { next(e); }
  }

  async endSession(req: Request, res: Response, next: NextFunction) {
    try {
      const session = await captiveService.endSession(req.params.id as string);
      apiResponse({ res, message: 'Session ended', data: { session } });
    } catch (e) { next(e); }
  }

  // ─── Subscriptions ────────────────────────────────────────

  async getSubscriptions(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const result = await captiveService.getSubscriptions(pagination, req.query);
      apiResponse({ res, message: 'Subscriptions', data: { subscriptions: result.subscriptions }, meta: result.meta });
    } catch (e) { next(e); }
  }

  // ─── Users ────────────────────────────────────────────────

  async getUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const result = await captiveService.getUsers(pagination);
      apiResponse({ res, message: 'Captive users', data: { users: result.users }, meta: result.meta });
    } catch (e) { next(e); }
  }

  // ─── Cleanup ──────────────────────────────────────────────

  async runCleanup(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await captiveService.cleanupExpired();
      apiResponse({ res, message: 'Cleanup completed', data: result });
    } catch (e) { next(e); }
  }
}

export const captiveController = new CaptiveController();
