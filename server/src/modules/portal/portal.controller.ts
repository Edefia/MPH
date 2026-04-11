import { Request, Response, NextFunction } from 'express';
import { portalService } from './portal.service.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';
import { parsePagination } from '../../shared/utils/pagination.js';

class PortalController {
  async getNotifications(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await portalService.getUserNotifications(req.user!.userId, pagination, req.query.unread === 'true'); apiResponse({ res, message: 'Notifications retrieved', data: { notifications: result.notifications, unreadCount: result.unreadCount }, meta: result.meta }); } catch (e) { next(e); }
  }
  async markRead(req: Request, res: Response, next: NextFunction) {
    try { await portalService.markRead(req.params.id as string, req.user!.userId); apiResponse({ res, message: 'Notification marked as read' }); } catch (e) { next(e); }
  }
  async markAllRead(req: Request, res: Response, next: NextFunction) {
    try { await portalService.markAllRead(req.user!.userId); apiResponse({ res, message: 'All notifications marked as read' }); } catch (e) { next(e); }
  }
  async createAnnouncement(req: Request, res: Response, next: NextFunction) {
    try { const announcement = await portalService.createAnnouncement(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Announcement created', data: { announcement } }); } catch (e) { next(e); }
  }
  async getAnnouncements(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await portalService.getAnnouncements(pagination, req.user?.role); apiResponse({ res, message: 'Announcements retrieved', data: { announcements: result.announcements }, meta: result.meta }); } catch (e) { next(e); }
  }
  async createEvent(req: Request, res: Response, next: NextFunction) {
    try { const event = await portalService.createEvent(req.body, req.user!.userId); apiResponse({ res, statusCode: 201, message: 'Event created', data: { event } }); } catch (e) { next(e); }
  }
  async getEvents(req: Request, res: Response, next: NextFunction) {
    try { const pagination = parsePagination(req); const result = await portalService.getEvents(pagination, req.query.upcoming === 'true'); apiResponse({ res, message: 'Events retrieved', data: { events: result.events }, meta: result.meta }); } catch (e) { next(e); }
  }
  async rsvpEvent(req: Request, res: Response, next: NextFunction) {
    try { const event = await portalService.rsvpEvent(req.params.id as string, req.user!.userId); apiResponse({ res, message: 'RSVP confirmed', data: { event } }); } catch (e) { next(e); }
  }
}

export const portalController = new PortalController();
