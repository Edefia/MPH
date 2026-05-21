import { Request, Response, NextFunction } from 'express';
import { adminService } from './admin.service.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';
import { parsePagination } from '../../shared/utils/pagination.js';
import { UserRole } from '../../shared/config/constants.js';

class AdminController {
  async getDashboard(_req: Request, res: Response, next: NextFunction) {
    try { const data = await adminService.getSystemDashboard(); apiResponse({ res, message: 'Dashboard data', data }); } catch (e) { next(e); }
  }
  async getUsers(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await adminService.getUsers(pagination, req.query); apiResponse({ res, message: 'Users retrieved', data: { users: result.users }, meta: result.meta }); } catch (e) { next(e); }
  }
  async getUserById(req: Request, res: Response, next: NextFunction) {
    try { const user = await adminService.getUserById(req.params.id as string); apiResponse({ res, message: 'User retrieved', data: { user } }); } catch (e) { next(e); }
  }
  async updateUserRole(req: Request, res: Response, next: NextFunction) {
    try { const user = await adminService.updateUserRole(req.params.id as string, req.body.role as UserRole, req.user!.userId); apiResponse({ res, message: 'User role updated', data: { user } }); } catch (e) { next(e); }
  }
  async toggleUserActive(req: Request, res: Response, next: NextFunction) {
    try { const user = await adminService.toggleUserActive(req.params.id as string, req.user!.userId); apiResponse({ res, message: `User ${user.isActive ? 'activated' : 'deactivated'}`, data: { user } }); } catch (e) { next(e); }
  }
  async getAuditLogs(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await adminService.getAuditLogs(pagination, req.query); apiResponse({ res, message: 'Audit logs', data: { logs: result.logs }, meta: result.meta }); } catch (e) { next(e); }
  }
  async getSystemHealth(_req: Request, res: Response, next: NextFunction) {
    try { const health = await adminService.getSystemHealth(); apiResponse({ res, message: 'System health', data: { health } }); } catch (e) { next(e); }
  }
  async createUser(req: Request, res: Response, next: NextFunction) {
    try { const user = await adminService.createUser(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'User created', data: { user } }); } catch (e) { next(e); }
  }
  async updateUser(req: Request, res: Response, next: NextFunction) {
    try { const user = await adminService.updateUser(req.params.id as string, req.body, req.user!.userId); apiResponse({ res, message: 'User updated', data: { user } }); } catch (e) { next(e); }
  }
  async deleteUser(req: Request, res: Response, next: NextFunction) {
    try { const result = await adminService.deleteUser(req.params.id as string, req.user!.userId); apiResponse({ res, message: result.message }); } catch (e) { next(e); }
  }
  async getSettings(req: Request, res: Response, next: NextFunction) {
    try { const settings = await adminService.getSettings(req.query.category as string); apiResponse({ res, message: 'Settings retrieved', data: { settings } }); } catch (e) { next(e); }
  }
  async updateSetting(req: Request, res: Response, next: NextFunction) {
    try { const setting = await adminService.updateSetting(req.params.key as string, req.body.value, req.user!.userId); apiResponse({ res, message: 'Setting updated', data: { setting } }); } catch (e) { next(e); }
  }
  async getSmsBalance(_req: Request, res: Response, next: NextFunction) {
    try { 
      const { getSmsBalance: fetchBalance } = await import('../../shared/utils/smsService.js');
      const balance = await fetchBalance();
      apiResponse({ res, message: 'SMS Balance retrieved', data: { balance } }); 
    } catch (e) { next(e); }
  }
}

export const adminController = new AdminController();
