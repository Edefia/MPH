import { Request, Response, NextFunction } from 'express';
import { financeService } from './finance.service.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';
import { parsePagination } from '../../shared/utils/pagination.js';

class FinanceController {
  async initiatePayment(req: Request, res: Response, next: NextFunction) {
    try { const result = await financeService.initiatePayment(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Payment initiated', data: result }); } catch (e) { next(e); }
  }
  async webhookHandler(req: Request, res: Response, next: NextFunction) {
    try {
      const { reference, gateway_ref, status } = req.body;
      await financeService.verifyPaymentWebhook(reference, gateway_ref, status);
      res.status(200).json({ received: true });
    } catch (e) { next(e); }
  }
  async getPayments(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const userId = req.user!.role === 'tenant' ? req.user!.userId : undefined;
      const result = await financeService.getPayments(pagination, req.query as any, userId);
      apiResponse({ res, message: 'Payments retrieved', data: { payments: result.payments }, meta: result.meta });
    } catch (e) { next(e); }
  }
  async createInvoice(req: Request, res: Response, next: NextFunction) {
    try { const invoice = await financeService.createInvoice(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Invoice created', data: { invoice } }); } catch (e) { next(e); }
  }
  async getInvoices(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req);
      const tenantId = req.user!.role === 'tenant' ? req.user!.userId : undefined;
      const result = await financeService.getInvoices(pagination, req.query as any, tenantId);
      apiResponse({ res, message: 'Invoices retrieved', data: { invoices: result.invoices }, meta: result.meta });
    } catch (e) { next(e); }
  }
  async getInvoiceById(req: Request, res: Response, next: NextFunction) {
    try { const invoice = await financeService.getInvoiceById(req.params.id as string); apiResponse({ res, message: 'Invoice retrieved', data: { invoice } }); } catch (e) { next(e); }
  }
  async recordExpense(req: Request, res: Response, next: NextFunction) {
    try { const expense = await financeService.recordExpense(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Expense recorded', data: { expense } }); } catch (e) { next(e); }
  }
  async getExpenses(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await financeService.getExpenses(pagination, req.query as any); apiResponse({ res, message: 'Expenses retrieved', data: { expenses: result.expenses }, meta: result.meta }); } catch (e) { next(e); }
  }
  async getWallet(req: Request, res: Response, next: NextFunction) {
    try { const wallet = await financeService.getWallet((req.params.tenantId as string) || req.user!.userId); apiResponse({ res, message: 'Wallet retrieved', data: { wallet } }); } catch (e) { next(e); }
  }
  async getRevenueSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const { startDate, endDate } = req.query as { startDate: string; endDate: string };
      const summary = await financeService.getRevenueSummary(startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), endDate || new Date().toISOString());
      apiResponse({ res, message: 'Revenue summary', data: { summary } });
    } catch (e) { next(e); }
  }
}

export const financeController = new FinanceController();
