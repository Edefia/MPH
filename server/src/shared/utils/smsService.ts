import axios from 'axios';
import { env } from '../config/environment.js';
import { logger } from './logger.js';
import { getMoolreSmsHeaders, MOOLRE_ENDPOINTS, formatMoolrePayerPhone } from './moolre.js';

/**
 * Moolre SMS — POST /open/sms/send (type 1, senderid, messages[])
 * Auth: X-API-USER, X-API-PUBKEY, X-API-VASKEY (see Moolre Getting Started)
*/

interface SMSOptions {
  to: string | string[];
  message: string;
  senderId?: string;
}

export function isMoolreSmsConfigured(): boolean {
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
    logger.warn(
      '📱 SMS skipped (mock): set MOOLRE_API_USER, MOOLRE_API_PUBKEY, and MOOLRE_API_VASKEY for real SMS. Payments use PUBKEY only; SMS needs the VAS key from Moolre Getting Started.'
    );
    logger.info(`📱 SMS (mock) would send to`, {
      to: options.to,
      preview: options.message.substring(0, 80),
    });
    return true;
  }

  try {
    const rawRecipients = Array.isArray(options.to) ? options.to : [options.to];
    const senderid = (options.senderId || env.SMS_SENDER_ID).trim();
    if (!senderid) {
      logger.error('SMS_SENDER_ID is empty — Moolre requires a registered sender ID');
      return false;
    }
    /** Moolre SMS uses the same local 0XXXXXXXXX format as MoMo payment for Ghana numbers */
    const messages = rawRecipients.map((r) => ({
      recipient: formatMoolrePayerPhone(String(r)),
      message: options.message,
    }));

    const headers = getMoolreSmsHeaders();
    const url = `${env.MOOLRE_API_URL}${MOOLRE_ENDPOINTS.SMS_SEND}`;
    const body = { type: 1, senderid, messages };

    logger.info(`📱 SMS sending to ${messages.length} recipient(s)`, {
      senderid,
      url,
      hasVasKey: !!env.MOOLRE_API_VASKEY?.trim(),
      hasApiKey: !!env.MOOLRE_API_KEY?.trim(),
      recipients: messages.map((m) => m.recipient),
    });

    const response = await axios.post(url, body, { headers, timeout: 20000 });

    const code = String(response.data?.code ?? '');
    const msg = String(response.data?.message ?? '');
    const ok =
      response.data?.status === 1 ||
      code === 'SMS01' ||
      (response.data?.success === true && /success/i.test(msg));

    if (ok) {
      logger.info(`📱 SMS sent successfully to ${messages.length} recipient(s)`, {
        code: response.data?.code,
        message: response.data?.message,
      });
      return true;
    }

    logger.error('📱 SMS send failed — Moolre response:', {
      status: response.data?.status,
      code: response.data?.code,
      message: response.data?.message,
      fullResponse: JSON.stringify(response.data).substring(0, 500),
    });
    return false;
  } catch (error: any) {
    logger.error('📱 SMS service error:', {
      responseData: error.response?.data,
      responseStatus: error.response?.status,
      errorMessage: error.message,
    });
    return false;
  }
};

/**
 * Test SMS — sends a diagnostic message. Use from admin endpoint to verify config.
 */
export const testSMS = async (phone: string): Promise<{ success: boolean; details: string }> => {
  if (!isMoolreSmsConfigured()) {
    return {
      success: false,
      details: `SMS not configured. MOOLRE_API_USER=${env.MOOLRE_API_USER ? '✅ set' : '❌ missing'}, MOOLRE_API_PUBKEY=${env.MOOLRE_API_PUBKEY ? '✅ set' : '❌ missing'}, MOOLRE_API_VASKEY=${env.MOOLRE_API_VASKEY ? '✅ set' : '❌ missing'}. The VAS key should be a JWT token from the Moolre "Getting Started" page.`,
    };
  }

  const ok = await sendSMS({
    to: phone,
    message: `Metro Plus test SMS — if you see this, SMS is working! Sent at ${new Date().toISOString()}`,
  });

  return {
    success: ok,
    details: ok
      ? `SMS sent to ${phone} successfully. Check your phone.`
      : `SMS failed. Check server logs for Moolre API response. Current config: SMS_SENDER_ID="${env.SMS_SENDER_ID}", VASKEY length=${env.MOOLRE_API_VASKEY?.length ?? 0} chars.`,
  };
};

/**
 * Send SMS with automatic retry on failure (max 2 retries, 30s delay)
 * Use this for critical notifications like kitchen orders
 */
export const sendSMSWithRetry = async (options: SMSOptions, maxRetries = 2): Promise<boolean> => {
  const success = await sendSMS(options);
  if (success) return true;

  // Schedule retries for critical messages
  let retryCount = 0;
  const retry = () => {
    retryCount++;
    logger.info(`[sms-retry] Retry ${retryCount}/${maxRetries} for ${Array.isArray(options.to) ? options.to.join(',') : options.to}`);
    sendSMS(options).then(ok => {
      if (!ok && retryCount < maxRetries) {
        setTimeout(retry, 30000);
      } else if (ok) {
        logger.info(`[sms-retry] Retry ${retryCount} succeeded`);
      } else {
        logger.error(`[sms-retry] All ${maxRetries} retries exhausted`);
      }
    }).catch(err => {
      logger.error(`[sms-retry] Retry ${retryCount} error:`, err);
      if (retryCount < maxRetries) setTimeout(retry, 30000);
    });
  };

  setTimeout(retry, 30000);
  return false; // Initial send failed, retrying in background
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
  kitchenNewOrder: (orderNumber: string, items: string, total: string, orderType: string, customerName: string, customerPhone: string) =>
    `🔔 NEW ORDER #${orderNumber}\nItems: ${items}\nTotal: GHS ${total}\nType: ${orderType}\nCustomer: ${customerName}\nPhone: ${customerPhone}\n— Metro Kitchen`,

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

  /** Cash / unpaid — order recorded, pay on pickup or delivery */
  guestOrderPlacedCash: (customerName: string, orderNumber: string, total: string) =>
    `Hi ${customerName}, we received order #${orderNumber} (GHS ${total}). Pay on pickup/delivery. — Metro Kitchen`,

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
