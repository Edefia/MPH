import { Request, Response, NextFunction } from 'express';
import { hostelService } from './hostel.service.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';
import { parsePagination } from '../../shared/utils/pagination.js';
import { TenantStatus, MaintenanceStatus } from '../../shared/config/constants.js';

class HostelController {
  // ─── Rooms ──────────────────────────────────────────────
  async createRoom(req: Request, res: Response, next: NextFunction) {
    try { const room = await hostelService.createRoom(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Room created', data: { room } }); } catch (e) { next(e); }
  }
  async getRooms(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await hostelService.getRooms(pagination, req.query as any); apiResponse({ res, message: 'Rooms retrieved', data: { rooms: result.rooms }, meta: result.meta }); } catch (e) { next(e); }
  }
  async getRoomById(req: Request, res: Response, next: NextFunction) {
    try { const result = await hostelService.getRoomById(req.params.id as string); apiResponse({ res, message: 'Room details retrieved', data: result }); } catch (e) { next(e); }
  }
  async updateRoom(req: Request, res: Response, next: NextFunction) {
    try { const room = await hostelService.updateRoom(req.params.id as string, req.body, req.user!.userId); apiResponse({ res, message: 'Room updated', data: { room } }); } catch (e) { next(e); }
  }
  async deleteRoom(req: Request, res: Response, next: NextFunction) {
    try { await hostelService.deleteRoom(req.params.id as string, req.user!.userId); apiResponse({ res, message: 'Room deleted' }); } catch (e) { next(e); }
  }

  // ─── Beds ───────────────────────────────────────────────
  async createBed(req: Request, res: Response, next: NextFunction) {
    try { const bed = await hostelService.createBed(req.body.roomId, req.body.label, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Bed created', data: { bed } }); } catch (e) { next(e); }
  }
  async getBedsInRoom(req: Request, res: Response, next: NextFunction) {
    try { const beds = await hostelService.getBedsInRoom(req.params.roomId as string); apiResponse({ res, message: 'Beds retrieved', data: { beds } }); } catch (e) { next(e); }
  }

  // ─── Allocations ────────────────────────────────────────
  async allocateTenant(req: Request, res: Response, next: NextFunction) {
    try { const result = await hostelService.allocateTenant(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Tenant allocated', data: result }); } catch (e) { next(e); }
  }
  async deallocateTenant(req: Request, res: Response, next: NextFunction) {
    try { const result = await hostelService.deallocateTenant(req.params.id as string, req.user!.userId); apiResponse({ res, message: 'Tenant deallocated', data: { allocation: result } }); } catch (e) { next(e); }
  }
  async getAllocations(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await hostelService.getAllocations(pagination, req.query as any); apiResponse({ res, message: 'Allocations retrieved', data: { allocations: result.allocations }, meta: result.meta }); } catch (e) { next(e); }
  }

  // ─── Tenants ────────────────────────────────────────────
  async getTenants(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await hostelService.getTenants(pagination, req.query as any); apiResponse({ res, message: 'Tenants retrieved', data: { tenants: result.tenants }, meta: result.meta }); } catch (e) { next(e); }
  }
  async updateTenantStatus(req: Request, res: Response, next: NextFunction) {
    try { const tenant = await hostelService.updateTenantStatus(req.params.id as string, req.body.status as TenantStatus, req.user!.userId); apiResponse({ res, message: 'Tenant status updated', data: { tenant } }); } catch (e) { next(e); }
  }

  // ─── Maintenance ────────────────────────────────────────
  async createMaintenance(req: Request, res: Response, next: NextFunction) {
    try { const request = await hostelService.createMaintenance(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Maintenance request created', data: { request } }); } catch (e) { next(e); }
  }
  async getMaintenanceRequests(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await hostelService.getMaintenanceRequests(pagination, req.query as any); apiResponse({ res, message: 'Maintenance requests retrieved', data: { requests: result.requests }, meta: result.meta }); } catch (e) { next(e); }
  }
  async updateMaintenanceStatus(req: Request, res: Response, next: NextFunction) {
    try { const request = await hostelService.updateMaintenanceStatus(req.params.id as string, req.body.status as MaintenanceStatus, req.body.resolution || '', req.user!.userId); apiResponse({ res, message: 'Maintenance status updated', data: { request } }); } catch (e) { next(e); }
  }

  // ─── Complaints ─────────────────────────────────────────
  async createComplaint(req: Request, res: Response, next: NextFunction) {
    try { const complaint = await hostelService.createComplaint(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Complaint filed', data: { complaint } }); } catch (e) { next(e); }
  }
  async getComplaints(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await hostelService.getComplaints(pagination, req.query as any); apiResponse({ res, message: 'Complaints retrieved', data: { complaints: result.complaints }, meta: result.meta }); } catch (e) { next(e); }
  }
  async resolveComplaint(req: Request, res: Response, next: NextFunction) {
    try { const complaint = await hostelService.resolveComplaint(req.params.id as string, req.body.resolution, req.user!.userId); apiResponse({ res, message: 'Complaint resolved', data: { complaint } }); } catch (e) { next(e); }
  }

  // ─── Stats ──────────────────────────────────────────────
  async getStats(req: Request, res: Response, next: NextFunction) {
    try { const stats = await hostelService.getStats(); apiResponse({ res, message: 'Hostel stats', data: { stats } }); } catch (e) { next(e); }
  }
}

export const hostelController = new HostelController();
