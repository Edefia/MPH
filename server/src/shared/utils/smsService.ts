import axios from 'axios';
import { env } from '../config/environment.js';
import { logger } from './logger.js';
import { getMoolreSmsHeaders, MOOLRE_ENDPOINTS, normalizeGhanaMomoPhone } from './moolre.js';

/**
 * Moolre SMS — POST /open/sms/send (type 1, senderid, messages[])
 * Auth: X-API-USER, X-API-PUBKEY, X-API-VASKEY (see Moolre Getting Started)
 */

interface SMSOptions {
  to: string | string[];
  message: string;
  senderId?: string;
}

function isMoolreSmsConfigured(): boolean {
  const u = env.MOOLRE_API_USER.trim();
  const pub = env.MOOLRE_API_PUBKEY.trim();
  const vas = env.MOOLRE_API_VASKEY.trim();
  return !!(u && pub && vas);
}

/**
 * Send SMS via Moolre
 */
export const sendSMS = async (options: SMSOptions): Promise<boolean> => {
  if (!isMoolreSmsConfigured()) {
    logger.info(`📱 SMS (mock):`, {
      to: options.to,
      message: options.message.substring(0, 50) + '...',
    });
    return true;
  }

  try {
    const rawRecipients = Array.isArray(options.to) ? options.to : [options.to];
    const senderid = (options.senderId || env.SMS_SENDER_ID).trim();
    const messages = rawRecipients.map((r) => ({
      recipient: normalizeGhanaMomoPhone(String(r)),
      message: options.message,
    }));

    const response = await axios.post(
      `${env.MOOLRE_API_URL}${MOOLRE_ENDPOINTS.SMS_SEND}`,
      {
        type: 1,
        senderid,
        messages,
      },
      { headers: getMoolreSmsHeaders(), timeout: 20000 }
    );

    const ok = response.data?.status === 1 || response.data?.code === 'SMS01';
    if (ok) {
      logger.info(`📱 SMS sent to ${messages.length} recipient(s)`);
      return true;
    }

    logger.error('SMS send failed:', response.data);
    return false;
  } catch (error: any) {
    logger.error('SMS service error:', error.response?.data || error.message);
    return false;
  }
};

// ─── SMS Templates ──────────────────────────────────────────

export const smsTemplates = {
  welcome: (name: string) =>
    `Welcome to Metro Plus Hostel, ${name}! Your account is now active. Log in at ${env.CLIENT_URL}`,

  paymentConfirmation: (name: string, amount: string, ref: string) =>
    `Hi ${name}, your payment of ${amount} (Ref: ${ref}) has been confirmed. — Metro Plus Hostel`,

  maintenanceUpdate: (name: string, status: string) =>
    `Hi ${name}, your maintenance request has been updated to: ${status}. — Metro Plus Hostel`,

  announcement: (message: string) =>
    `Metro Plus Hostel: ${message}`,

  // ─── WiFi Captive Portal Templates ──────────────────────
  voucherPurchased: (code: string, planName: string, duration: string) =>
    `Your Metro WiFi voucher: ${code}\nPlan: ${planName}\nValid for: ${duration}\nConnect at any Metro WiFi hotspot. — Metro Plus Hostel`,

  voucherActivated: (planName: string, duration: string) =>
    `Your Metro WiFi ${planName} plan has been activated! Valid for ${duration}. Enjoy your connection. — Metro Plus Hostel`,

  sessionExpiring: () =>
    `Your Metro WiFi session is expiring soon. Purchase a new plan to stay connected. — Metro Plus Hostel`,

  // ─── Restaurant Order Templates ─────────────────────────

  /** Sent to kitchen staff when a new order comes in */
  kitchenNewOrder: (orderNumber: string, items: string, total: string, orderType: string, customerName: string) =>
    `🔔 NEW ORDER #${orderNumber}\nItems: ${items}\nTotal: GHS ${total}\nType: ${orderType}\nCustomer: ${customerName}\n— Metro Kitchen`,

  /** Sent to admin when a new order comes in */
  adminNewOrder: (orderNumber: string, total: string, orderType: string, paymentMethod: string) =>
    `📋 New Order #${orderNumber}\nTotal: GHS ${total}\nType: ${orderType}\nPayment: ${paymentMethod}\n— Metro Kitchen`,

  /** Sent to customer when order is confirmed */
  orderConfirmation: (customerName: string, orderNumber: string, total: string, estimatedTime: string) =>
    `Hi ${customerName}, your order #${orderNumber} has been confirmed! Total: GHS ${total}. Estimated time: ${estimatedTime}. — Metro Kitchen`,

  /** Sent to customer when order is ready */
  orderReady: (customerName: string, orderNumber: string) =>
    `Hi ${customerName}, your order #${orderNumber} is ready! Please come pick it up. — Metro Kitchen`,

  /** Sent to customer on payment success */
  orderPaymentSuccess: (customerName: string, orderNumber: string, amount: string, ref: string) =>
    `Hi ${customerName}, payment of GHS ${amount} for order #${orderNumber} confirmed (Ref: ${ref}). — Metro Kitchen`,

  // ─── Reservation Templates ──────────────────────────────

  /** Sent to guest when request is received */
  reservationPending: (name: string, venue: string, date: string, time: string) =>
    `Hi ${name}, we've received your table request for ${venue} on ${date} at ${time}. We're checking availability and will confirm soon! — METRO Kitchen`,

  /** Sent to guest when confirmed */
  reservationConfirmed: (name: string, venue: string, date: string, time: string) =>
    `Table Confirmed! Hi ${name}, your reservation at ${venue} for ${date} at ${time} is confirmed. See you soon! — METRO Kitchen`,

  /** Sent to guest as a reminder (2h before) */
  reservationReminder: (name: string, venue: string, time: string) =>
    `Friendly Reminder: Hi ${name}, your table at ${venue} is ready in 2 hours (${time}). We look forward to seeing you! — METRO Kitchen`,

  /** Sent to staff for every new reservation */
  staffNewReservation: (name: string, guests: number, date: string, time: string) =>
    `🔔 NEW RESERVATION\nGuest: ${name}\nSize: ${guests} people\nWhen: ${date} @ ${time}\n— METRO Kitchen System`,
};
