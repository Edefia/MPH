import { Router } from 'express';
import { venueController } from './venue.controller.js';
import { validate } from '../../shared/middleware/validate.js';
import { createReservationSchema } from './venue.validation.js';

const router = Router();

// ─── Public Website Routes ────────────────────────────────
router.get('/venues', (req, res, next) => venueController.getActiveVenues(req, res, next));
router.get('/venues/:slug', (req, res, next) => venueController.getVenueBySlug(req, res, next));
router.post('/reservations', validate(createReservationSchema), (req, res, next) => venueController.createReservation(req, res, next));

export default router;
