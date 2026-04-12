import { Venue, Reservation } from './venue.model.js';
import { NotFoundError } from '../../shared/middleware/errorHandler.js';
import type { CreateVenueInput, CreateReservationInput } from './venue.validation.js';

class VenueService {
  // ─── Venues (Public) ───────────────────────────────────
  async getActiveVenues() {
    return Venue.find({ isActive: true }).sort({ name: 1 });
  }

  async getVenueBySlug(slug: string) {
    const venue = await Venue.findOne({ slug, isActive: true });
    if (!venue) throw NotFoundError('Venue');
    return venue;
  }

  // ─── Venues (Admin) ───────────────────────────────────
  async createVenue(data: CreateVenueInput) {
    return Venue.create(data);
  }

  async updateVenue(id: string, data: Partial<CreateVenueInput>) {
    const venue = await Venue.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!venue) throw NotFoundError('Venue');
    return venue;
  }

  async deleteVenue(id: string) {
    const venue = await Venue.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!venue) throw NotFoundError('Venue');
    return venue;
  }

  async getAllVenues() {
    return Venue.find().sort({ createdAt: -1 });
  }

  // ─── Reservations ─────────────────────────────────────
  async createReservation(data: CreateReservationInput) {
    // Find venue by slug or id
    const venue = await Venue.findOne({ $or: [{ slug: data.venue }, { _id: data.venue.length === 24 ? data.venue : undefined }] });
    if (!venue) throw NotFoundError('Venue');

    return Reservation.create({
      venue: venue._id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      date: new Date(data.date),
      time: data.time,
      guests: data.guests,
      specialRequests: data.specialRequests || '',
    });
  }

  async getReservations(venueId?: string) {
    const query: any = {};
    if (venueId) query.venue = venueId;
    return Reservation.find(query).populate('venue', 'name slug').sort({ date: -1, time: -1 });
  }

  async updateReservationStatus(id: string, status: 'confirmed' | 'cancelled') {
    const reservation = await Reservation.findByIdAndUpdate(id, { status }, { new: true });
    if (!reservation) throw NotFoundError('Reservation');
    return reservation;
  }
}

export const venueService = new VenueService();
