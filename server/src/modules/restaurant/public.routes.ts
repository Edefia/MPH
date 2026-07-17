import { Router } from 'express';
import { restaurantController } from './restaurant.controller.js';
import { venueController } from './venue.controller.js';
import { operatingHoursController } from './operatingHours.controller.js';
import { validate } from '../../shared/middleware/validate.js';
import { createReservationSchema } from './venue.validation.js';
import { paymentLimiter, rateLimiter, webhookLimiter, trackLimiter, newsletterLimiter } from '../../shared/middleware/rateLimiter.js';
import {
  guestOrderSchema,
  initiatePaymentSchema,
  moolreGuestCheckoutSchema,
  submitPaymentOtpSchema,
  trackOrderSchema,
} from './restaurant.validation.js';

// Rate limiter: max 5 orders per 5 minutes per IP
const orderLimiter = rateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 5,
  keyPrefix: 'restaurant_order',
  message: 'Too many orders. Please wait a few minutes before trying again.',
});

const router = Router();

// ─── Public Website Routes (No Auth) ─────────────────────

// Venues
router.get('/venues', (req, res, next) => venueController.getActiveVenues(req, res, next));
router.get('/venues/:slug', (req, res, next) => venueController.getVenueBySlug(req, res, next));
router.get('/location', (req, res, next) => venueController.getLocation(req, res, next));
router.post('/reservations', validate(createReservationSchema), (req, res, next) => venueController.createReservation(req, res, next));

// Operating Hours
router.get('/operating-hours/status', (req, res, next) => operatingHoursController.getStatus(req, res, next));
router.get('/operating-hours/week', (req, res, next) => operatingHoursController.getWeek(req, res, next));

// Menu
router.get('/menu', (req, res, next) => restaurantController.getPublicMenu(req, res, next));
router.get('/menu/featured', (req, res, next) => restaurantController.getFeaturedItems(req, res, next));

// Guest Orders (cash / non-MoMo — MoMo uses /checkout/momo)
router.post('/orders', orderLimiter, validate(guestOrderSchema), (req, res, next) => restaurantController.createGuestOrder(req, res, next));

// MoMo: charge first, order created only after Moolre confirms funds
router.post('/checkout/momo', orderLimiter, paymentLimiter, validate(moolreGuestCheckoutSchema), (req, res, next) =>
  restaurantController.startMoolreCheckout(req, res, next)
);
router.post('/checkout/momo/:paymentRef/otp', paymentLimiter, validate(submitPaymentOtpSchema), (req, res, next) =>
  restaurantController.submitMoolreCheckoutOtp(req, res, next)
);
router.get('/checkout/momo/:paymentRef', (req, res, next) => restaurantController.getMoolreCheckoutStatus(req, res, next));

// Legacy: order created before pay (avoid for MoMo)
router.post('/orders/:id/pay', paymentLimiter, validate(initiatePaymentSchema), (req, res, next) => restaurantController.initiatePayment(req, res, next));
router.post('/orders/:id/pay/otp', paymentLimiter, validate(submitPaymentOtpSchema), (req, res, next) => restaurantController.submitPaymentOtp(req, res, next));
router.get('/orders/:id/payment-status', (req, res, next) => restaurantController.verifyPayment(req, res, next));

// Webhook (Moolre callback)
router.post('/payments/webhook', webhookLimiter, (req, res, next) => restaurantController.handlePaymentWebhook(req, res, next));

// Track Order
router.get('/orders/track', trackLimiter, (req, res, next) => restaurantController.trackOrder(req, res, next));

// Newsletter
router.post('/newsletter', newsletterLimiter, (req, res, next) => restaurantController.subscribeNewsletter(req, res, next));

// Status
router.get('/status', (req, res, next) => restaurantController.getRestaurantStatus(req, res, next));

export default router;
