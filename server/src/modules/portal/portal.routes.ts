import { Router } from 'express';
import { portalController } from './portal.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { UserRole } from '../../shared/config/constants.js';

const router = Router();
router.use(authenticate);

// Notifications
router.get('/notifications', (req, res, next) => portalController.getNotifications(req, res, next));
router.put('/notifications/:id/read', (req, res, next) => portalController.markRead(req, res, next));
router.put('/notifications/read-all', (req, res, next) => portalController.markAllRead(req, res, next));

// Announcements
router.get('/announcements', (req, res, next) => portalController.getAnnouncements(req, res, next));
router.post('/announcements', authorize(UserRole.ADMIN), (req, res, next) => portalController.createAnnouncement(req, res, next));

// Events
router.get('/events', (req, res, next) => portalController.getEvents(req, res, next));
router.post('/events', authorize(UserRole.ADMIN), (req, res, next) => portalController.createEvent(req, res, next));
router.post('/events/:id/rsvp', (req, res, next) => portalController.rsvpEvent(req, res, next));

export default router;
