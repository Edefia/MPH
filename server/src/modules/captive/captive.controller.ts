import { Request, Response, NextFunction } from 'express';
import { captiveService } from './captive.service.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';
import { parsePagination } from '../../shared/utils/pagination.js';

class CaptiveController {
  async getPlans(_req: Request, res: Response, next: NextFunction) {
    try { const plans = await captiveService.getPlans(); apiResponse({ res, message: 'WiFi plans', data: { plans } }); } catch (e) { next(e); }
  }
  async createPlan(req: Request, res: Response, next: NextFunction) {
    try { const plan = await captiveService.createPlan(req.body); apiResponse({ res, statusCode: 201, message: 'Plan created', data: { plan } }); } catch (e) { next(e); }
  }
  async generateVouchers(req: Request, res: Response, next: NextFunction) {
    try { const vouchers = await captiveService.generateVouchers(req.body.count, req.body.planId, req.user!.userId); apiResponse({ res, statusCode: 201, message: `${vouchers.length} vouchers generated`, data: { vouchers } }); } catch (e) { next(e); }
  }
  async activateVoucher(req: Request, res: Response, next: NextFunction) {
    try { const voucher = await captiveService.activateVoucher(req.body.code, req.body.macAddress, req.user?.userId); apiResponse({ res, message: 'Voucher activated. Enjoy your internet!', data: { voucher } }); } catch (e) { next(e); }
  }
  async getVouchers(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await captiveService.getVouchers(pagination, req.query as any); apiResponse({ res, message: 'Vouchers', data: { vouchers: result.vouchers }, meta: result.meta }); } catch (e) { next(e); }
  }
  async revokeVoucher(req: Request, res: Response, next: NextFunction) {
    try { const voucher = await captiveService.revokeVoucher(req.params.id as string, req.user!.userId); apiResponse({ res, message: 'Voucher revoked', data: { voucher } }); } catch (e) { next(e); }
  }
  async getDevices(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await captiveService.getDevices(pagination); apiResponse({ res, message: 'Devices', data: { devices: result.devices }, meta: result.meta }); } catch (e) { next(e); }
  }
  async blockDevice(req: Request, res: Response, next: NextFunction) {
    try { const device = await captiveService.blockDevice(req.params.mac as string, req.user!.userId); apiResponse({ res, message: 'Device blocked', data: { device } }); } catch (e) { next(e); }
  }
  async getStats(_req: Request, res: Response, next: NextFunction) {
    try { const stats = await captiveService.getStats(); apiResponse({ res, message: 'WiFi stats', data: { stats } }); } catch (e) { next(e); }
  }
}

export const captiveController = new CaptiveController();
