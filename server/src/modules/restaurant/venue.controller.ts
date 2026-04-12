import { Request, Response, NextFunction } from 'express';
import { venueService } from './venue.service.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';

class VenueController {
  // ─── Public API ─────────────────────────────────────────

  async getActiveVenues(_req: Request, res: Response, next: NextFunction) {
    try {
      const venues = await venueService.getActiveVenues();
      apiResponse({ res, message: 'Active venues retrieved', data: { venues } });
    } catch (e) { next(e); }
  }

  async getVenueBySlug(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await venueService.getVenueBySlug(req.params.slug as string);
      apiResponse({ res, message: 'Venue retrieved', data: { venue } });
    } catch (e) { next(e); }
  }

  async createReservation(req: Request, res: Response, next: NextFunction) {
    try {
      const reservation = await venueService.createReservation(req.body);
      apiResponse({ res, statusCode: 201, message: 'Reservation created', data: { reservation } });
    } catch (e) { next(e); }
  }

  // ─── Admin API ──────────────────────────────────────────

  async createVenue(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await venueService.createVenue(req.body);
      apiResponse({ res, statusCode: 201, message: 'Venue created', data: { venue } });
    } catch (e) { next(e); }
  }

  async updateVenue(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await venueService.updateVenue(req.params.id as string, req.body);
      apiResponse({ res, message: 'Venue updated', data: { venue } });
    } catch (e) { next(e); }
  }

  async deleteVenue(req: Request, res: Response, next: NextFunction) {
    try {
      await venueService.deleteVenue(req.params.id as string);
      apiResponse({ res, message: 'Venue deleted' });
    } catch (e) { next(e); }
  }

  async getAllVenues(_req: Request, res: Response, next: NextFunction) {
    try {
      const venues = await venueService.getAllVenues();
      apiResponse({ res, message: 'All venues retrieved', data: { venues } });
    } catch (e) { next(e); }
  }

  async getReservations(req: Request, res: Response, next: NextFunction) {
    try {
      const { venueId } = req.query;
      const reservations = await venueService.getReservations(venueId as string);
      apiResponse({ res, message: 'Reservations retrieved', data: { reservations } });
    } catch (e) { next(e); }
  }

  async updateReservationStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.body;
      const reservation = await venueService.updateReservationStatus(req.params.id as string, status);
      apiResponse({ res, message: 'Reservation status updated', data: { reservation } });
    } catch (e) { next(e); }
  }
}

export const venueController = new VenueController();
