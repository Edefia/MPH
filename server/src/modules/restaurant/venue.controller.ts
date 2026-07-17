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

  async getLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const locationData = await venueService.getLocation();
      res.set('Cache-Control', 'public, max-age=300');
      apiResponse({ res, message: 'Location retrieved', data: locationData });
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

  async updateLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const locationData = await venueService.updateLocation(req.body);
      apiResponse({ res, message: 'Location updated', data: locationData });
    } catch (e) { next(e); }
  }

  async extractCoordinates(req: Request, res: Response, next: NextFunction) {
    try {
      const { googleMapsUrl } = req.body;
      if (!googleMapsUrl) {
        return res.status(400).json({ success: false, message: 'Google Maps URL is required' });
      }
      
      let latitude: number | null = null;
      let longitude: number | null = null;

      // Format 1: https://maps.google.com/?q=5.1234,-1.5678
      const qMatch = googleMapsUrl.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (qMatch) {
        latitude = parseFloat(qMatch[1]);
        longitude = parseFloat(qMatch[2]);
      } else {
        // Format 2: https://www.google.com/maps/place/.../@5.1234,-1.5678,...
        const atMatch = googleMapsUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (atMatch) {
          latitude = parseFloat(atMatch[1]);
          longitude = parseFloat(atMatch[2]);
        }
      }

      if (latitude !== null && longitude !== null) {
        apiResponse({ res, message: 'Coordinates extracted', data: { latitude, longitude } });
      } else {
        res.status(400).json({ success: false, message: 'Could not extract coordinates. Make sure it is a full Google Maps URL.' });
      }
    } catch (e) { next(e); }
  }
}

export const venueController = new VenueController();
