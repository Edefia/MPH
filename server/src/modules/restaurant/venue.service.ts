import { Venue, Reservation } from './venue.model.js';
import { NotFoundError } from '../../shared/middleware/errorHandler.js';
import type { CreateVenueInput, CreateReservationInput } from './venue.validation.js';
import { sendEmail, emailTemplates } from '../../shared/utils/emailService.js';
import { sendSMS, smsTemplates } from '../../shared/utils/smsService.js';
import { env } from '../../shared/config/environment.js';
import { logger } from '../../shared/utils/logger.js';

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

  // ─── Location (Admin & Public) ─────────────────────────
  async getLocation() {
    const venue = await Venue.findOne();
    if (!venue) throw NotFoundError('Venue');
    return {
      location: venue.location,
      branches: venue.branches,
      deliveryZone: venue.deliveryZone,
    };
  }

  async updateLocation(data: { location?: any; branches?: any; deliveryZone?: any }) {
    const venue = await Venue.findOne();
    if (!venue) throw NotFoundError('Venue');

    if (data.location) venue.location = data.location;
    if (data.branches) venue.branches = data.branches;
    if (data.deliveryZone) venue.deliveryZone = data.deliveryZone;

    await venue.save();
    return {
      location: venue.location,
      branches: venue.branches,
      deliveryZone: venue.deliveryZone,
    };
  }

  // ─── Reservations ─────────────────────────────────────
  async createReservation(data: CreateReservationInput) {
    // Find venue by slug or id
    const venue = await Venue.findOne({ $or: [{ slug: data.venue }, { _id: data.venue.length === 24 ? data.venue : undefined }] });
    if (!venue) throw NotFoundError('Venue');

    const reservation = await Reservation.create({
      venue: venue._id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      date: new Date(data.date),
      time: data.time,
      guests: data.guests,
      specialRequests: data.specialRequests || '',
    });

    const dateStr = new Date(data.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    // ─── Guest Notification (Pending) ───
    sendEmail({
      to: data.email,
      ...emailTemplates.reservationRequest(data.name, venue.name, dateStr, data.time, data.guests)
    }).catch(err => logger.error(`Reservation email failed for ${data.email}`));

    sendSMS({
      to: data.phone,
      message: smsTemplates.reservationPending(data.name, venue.name, dateStr, data.time)
    }).catch(err => logger.error(`Reservation SMS failed for ${data.phone}`));

    // ─── Staff notification (Immediate SMS) ───
    if (env.ADMIN_PHONE) {
      sendSMS({
        to: env.ADMIN_PHONE,
        message: smsTemplates.staffNewReservation(data.name, data.guests, dateStr, data.time)
      }).catch(err => logger.error(`Staff alert SMS failed for new reservation`));
    }

    return reservation;
  }

  async getReservations(venueId?: string) {
    const query: any = {};
    if (venueId) query.venue = venueId;
    return Reservation.find(query).populate('venue', 'name slug').sort({ date: -1, time: -1 });
  }

  async updateReservationStatus(id: string, status: 'confirmed' | 'cancelled') {
    const reservation = await Reservation.findById(id).populate('venue', 'name');
    if (!reservation) throw NotFoundError('Reservation');

    reservation.status = status;
    await reservation.save();

    const venueName = (reservation.venue as any).name || 'METRO Kitchen';
    const dateStr = new Date(reservation.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    // ─── Guest Notification (Status Update) ───
    if (status === 'confirmed') {
      sendEmail({
        to: reservation.email,
        ...emailTemplates.reservationConfirmed(reservation.name, venueName, dateStr, reservation.time)
      }).catch(err => logger.error(`Confirm email failed for reservation ${id}`));

      sendSMS({
        to: reservation.phone,
        message: smsTemplates.reservationConfirmed(reservation.name, venueName, dateStr, reservation.time)
      }).catch(err => logger.error(`Confirm SMS failed for reservation ${id}`));
    }

    return reservation;
  }
}

export const venueService = new VenueService();
