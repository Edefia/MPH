import { Notification, Announcement, Event } from './portal.model.js';
import { eventBus, SystemEvents } from '../../shared/events/eventBus.js';
import { NotFoundError } from '../../shared/middleware/errorHandler.js';
import { paginationMeta, type PaginationQuery } from '../../shared/utils/pagination.js';

class PortalService {
  // ─── Notifications ──────────────────────────────────────
  async createNotification(data: { recipient: string; type: string; title: string; message: string; link?: string; metadata?: any }) {
    const notif = await Notification.create(data);
    eventBus.publish(SystemEvents.NOTIFICATION_SENT, { notificationId: notif._id, recipient: data.recipient });
    return notif;
  }

  async getUserNotifications(userId: string, pagination: PaginationQuery, unreadOnly = false) {
    const query: any = { recipient: userId };
    if (unreadOnly) query.isRead = false;
    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
      Notification.countDocuments(query),
      Notification.countDocuments({ recipient: userId, isRead: false }),
    ]);
    return { notifications, unreadCount, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async markRead(notifId: string, userId: string) {
    return Notification.findOneAndUpdate({ _id: notifId, recipient: userId }, { isRead: true }, { new: true });
  }

  async markAllRead(userId: string) {
    await Notification.updateMany({ recipient: userId, isRead: false }, { isRead: true });
  }

  // ─── Announcements ─────────────────────────────────────
  async createAnnouncement(data: any, authorId: string) {
    const announcement = await Announcement.create({ ...data, author: authorId });
    eventBus.publish(SystemEvents.ANNOUNCEMENT_CREATED, { announcementId: announcement._id });
    return announcement;
  }

  async getAnnouncements(pagination: PaginationQuery, role?: string) {
    const query: any = { isActive: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] };
    if (role) query.$or = [...(query.$or || []), { targetRoles: { $in: [role] } }, { targetRoles: { $size: 0 } }];
    const [announcements, total] = await Promise.all([
      Announcement.find(query).populate('author', 'firstName lastName').sort({ isPinned: -1, createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
      Announcement.countDocuments(query),
    ]);
    return { announcements, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  // ─── Events ─────────────────────────────────────────────
  async createEvent(data: any, organizerId: string) {
    return Event.create({ ...data, organizer: organizerId });
  }

  async getEvents(pagination: PaginationQuery, upcoming = false) {
    const query: any = {};
    if (upcoming) query.date = { $gte: new Date() };
    const [events, total] = await Promise.all([
      Event.find(query).populate('organizer', 'firstName lastName').sort({ date: 1 }).skip(pagination.skip).limit(pagination.limit),
      Event.countDocuments(query),
    ]);
    return { events, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async rsvpEvent(eventId: string, userId: string) {
    const event = await Event.findById(eventId);
    if (!event) throw NotFoundError('Event');
    if (event.maxAttendees > 0 && event.attendees.length >= event.maxAttendees) {
      throw new Error('Event is at full capacity');
    }
    // Use mongoose Types for comparison
    const alreadyRSVPd = event.attendees.some(a => a.toString() === userId);
    if (!alreadyRSVPd) {
      event.attendees.push(userId as any);
      await event.save();
    }
    return event;
  }
}

export const portalService = new PortalService();
