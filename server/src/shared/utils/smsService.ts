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
 * Check SMS Balance (Moolre type 2)
 */
let lastLowBalanceAlert = 0;
export const getSmsBalance = async (): Promise<number | null> => {
  if (!isMoolreSmsConfigured()) return null;
  try {
    const headers = getMoolreSmsHeaders();
    const url = `${env.MOOLRE_API_URL}${MOOLRE_ENDPOINTS.SMS_QUERY}`;
    const body = { type: 2 };
    const response = await axios.post(url, body, { headers, timeout: 10000 });
    
    // Moolre returns balance directly or wrapped
    const d = response.data || {};
    const inner = d.data || {};
    const balanceStr = d.balance ?? inner.balance ?? d.bundle_balance ?? inner.bundle_balance ?? d.sms_balance ?? inner.sms_balance;
    
    logger.info('📱 Moolre SMS balance raw response:', d);

    if (balanceStr !== undefined && balanceStr !== null && !isNaN(Number(balanceStr))) {
      const balance = Number(balanceStr);
      
      // Warn Admin via SMS if balance < 100 (Throttle to once per 24 hours)
      if (balance < 100 && env.ADMIN_PHONE) {
        const now = Date.now();
        if (now - lastLowBalanceAlert > 24 * 60 * 60 * 1000) {
          lastLowBalanceAlert = now;
          await sendSMS({
            to: env.ADMIN_PHONE,
            message: `⚠️ URGENT: Metro Plus SMS Balance is critically low (${balance} SMS left). Please top up immediately to prevent service disruption.`,
          });
        }
      }

      return balance;
    }
    return null;
  } catch (error: any) {
    logger.error('📱 SMS balance error:', error.message);
    return null;
  }
};

/**
 * Check SMS Delivery Status (Moolre type 5)
 */
export const checkSmsDeliveryStatus = async (messageId: string): Promise<any> => {
  if (!isMoolreSmsConfigured()) return null;
  try {
    const headers = getMoolreSmsHeaders();
    const url = `${env.MOOLRE_API_URL}${MOOLRE_ENDPOINTS.SMS_SEND}`;
    const body = { type: 5, messageid: messageId };
    const response = await axios.post(url, body, { headers, timeout: 10000 });
    return response.data;
  } catch (error: any) {
    logger.error('📱 SMS status error:', error.message);
    return null;
  }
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

/** Helper: format current time as HH:MM AM/PM */
const formatTime = (date?: Date) => {
  const d = date || new Date();
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
};

/** Helper: summarize items list — first 2 items + "& X more" */
const summarizeItems = (items: { quantity: number; name: string; selectedAddons?: { name: string }[] }[], maxShow = 2): string => {
  if (!items?.length) return 'your items';
  const shown = items.slice(0, maxShow).map(i => {
    let str = `${i.quantity}x ${i.name}`;
    if (i.selectedAddons && i.selectedAddons.length > 0) {
      str += ` (+ ${i.selectedAddons.map(a => a.name).join(', ')})`;
    }
    return str;
  });
  const remaining = items.length - maxShow;
  return remaining > 0 ? `${shown.join(', ')} & ${remaining} more` : shown.join(', ');
};

/** Helper: human-friendly order type label */
const orderTypeLabel = (type: string): string => {
  switch (type) {
    case 'dine_in': return 'Dine-In';
    case 'takeaway': return 'Pickup';
    case 'delivery': return 'Delivery';
    default: return type.replace(/_/g, ' ');
  }
};

export const smsTemplates = {
  welcome: (name: string) => {
    const baseUrl = env.PORTAL_URL || env.CLIENT_URL;
    return `Welcome to Metro Plus Hostel, ${name}! Your account is now active. Log in at ${baseUrl}`;
  },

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
  kitchenNewOrder: (opts: {
    orderNumber: string; items: { quantity: number; name: string; selectedAddons?: { name: string }[] }[]; total: string;
    orderType: string; customerName: string; customerPhone: string; deliveryRoom?: string;
    paymentMethod: string; paymentStatus: string; time?: Date;
  }) => {
    const itemList = opts.items.map(i => {
      let str = `- ${i.quantity}x ${i.name}`;
      if (i.selectedAddons && i.selectedAddons.length > 0) {
        str += ` (+ ${i.selectedAddons.map(a => a.name).join(', ')})`;
      }
      return str;
    }).join('\n');
    const typeLine = orderTypeLabel(opts.orderType);
    const locLine = opts.orderType === 'delivery' && opts.deliveryRoom ? `\nDeliver to: ${opts.deliveryRoom}` : '';
    return `🔔 NEW ORDER\n⏰ ${formatTime(opts.time)}\nItems:\n${itemList}\nTotal: GHS ${opts.total}\nType: ${typeLine}${locLine}\nCustomer: ${opts.customerName}\nPhone: ${opts.customerPhone}\nPayment: ${opts.paymentMethod} (${opts.paymentStatus})\n— Metro Kitchen`;
  },

  /** Sent to admin when a new order comes in */
  adminNewOrder: (opts: {
    orderNumber: string; total: string; orderType: string; paymentMethod: string;
    paymentStatus: string; customerName: string; customerPhone?: string; deliveryRoom?: string; time?: Date;
    items?: { quantity: number; name: string; selectedAddons?: { name: string }[] }[];
  }) => {
    const itemList = opts.items ? opts.items.map(i => {
      let str = `- ${i.quantity}x ${i.name}`;
      if (i.selectedAddons && i.selectedAddons.length > 0) {
        str += ` (+ ${i.selectedAddons.map(a => a.name).join(', ')})`;
      }
      return str;
    }).join('\n') : '';
    
    const itemsLine = itemList ? `\nItems:\n${itemList}` : '';
    const locLine = opts.orderType === 'delivery' && opts.deliveryRoom ? `\nDeliver to: ${opts.deliveryRoom}` : '';
    return `📋 NEW ORDER\n⏰ ${formatTime(opts.time)}${itemsLine}\nTotal: GHS ${opts.total}\nType: ${orderTypeLabel(opts.orderType)}${locLine}\nCustomer: ${opts.customerName}\nPhone: ${opts.customerPhone || 'N/A'}\nPayment: ${opts.paymentMethod} (${opts.paymentStatus})\n— Metro Kitchen`;
  },

  /** Sent to customer when order is confirmed — context-aware */
  orderConfirmation: (opts: {
    customerName: string; orderNumber: string; total: string; estimatedTime: string;
    items: { quantity: number; name: string; selectedAddons?: { name: string }[] }[]; orderType: string; deliveryRoom?: string;
  }) => {
    const summary = summarizeItems(opts.items);
    let action = '';
    switch (opts.orderType) {
      case 'dine_in':
        action = `Your dine-in order (${summary}) is confirmed and being prepared. Est. time: ${opts.estimatedTime}.`;
        break;
      case 'takeaway':
        action = `Your pickup order (${summary}) is confirmed! We'll notify you when it's ready. Est. wait: ${opts.estimatedTime}.`;
        break;
      case 'delivery':
        action = `Your delivery order (${summary}) is confirmed and being prepared for delivery${opts.deliveryRoom ? ` to ${opts.deliveryRoom}` : ''}. Est. time: ${opts.estimatedTime}.`;
        break;
      default:
        action = `Your order (${summary}) is confirmed! Est. time: ${opts.estimatedTime}.`;
    }
    return `Hi ${opts.customerName}, ${action} Total: GHS ${opts.total}. Order #${opts.orderNumber}. — METRO Kitchen`;
  },

  /** Sent to customer when kitchen starts preparing — context-aware */
  orderPreparing: (opts: {
    customerName: string; orderNumber: string;
    items: { quantity: number; name: string; selectedAddons?: { name: string }[] }[]; orderType: string;
  }) => {
    const summary = summarizeItems(opts.items);
    const action = opts.orderType === 'delivery'
      ? `We're now preparing your delivery (${summary}).`
      : opts.orderType === 'takeaway'
        ? `We're now preparing your pickup order (${summary}). We'll text you when ready!`
        : `We're now preparing your order (${summary}).`;
    return `Hi ${opts.customerName}, ${action} Order #${opts.orderNumber}. — METRO Kitchen`;
  },

  /** Sent to customer when order is ready — context-aware */
  orderReady: (opts: {
    customerName: string; orderNumber: string; orderType: string; deliveryRoom?: string;
    items: { quantity: number; name: string; selectedAddons?: { name: string }[] }[];
  }) => {
    const summary = summarizeItems(opts.items);
    let action = '';
    switch (opts.orderType) { 
      case 'dine_in':
        action = `Your order (${summary}) is ready and being served to your table!`;
        break;
      case 'takeaway':
        action = `Your order (${summary}) is ready for pickup! Please come to the counter to collect it.`;
        break;
      case 'delivery':
        action = `Your order (${summary}) is ready and on its way${opts.deliveryRoom ? ` to ${opts.deliveryRoom}` : ''}!`;
        break;
      default:
        action = `Your order (${summary}) is ready!`;
    }
    return `Hi ${opts.customerName}, ${action} Order #${opts.orderNumber}. — METRO Kitchen`;
  },

  /** Sent to customer when order is delivered/completed — context-aware */
  orderDelivered: (opts: {
    customerName: string; orderNumber: string; orderType: string;
    items: { quantity: number; name: string; selectedAddons?: { name: string }[] }[];
  }) => {
    const summary = summarizeItems(opts.items);
    const action = opts.orderType === 'delivery'
      ? `Your delivery (${summary}) has been completed. Enjoy your meal!`
      : `Your order (${summary}) has been completed. Thank you for dining with us!`;
    return `Hi ${opts.customerName}, ${action} Order #${opts.orderNumber}. — METRO Kitchen`;
  },

  /** Sent to customer when order is cancelled */
  orderCancelled: (opts: {
    customerName: string; orderNumber: string;
    items: { quantity: number; name: string; selectedAddons?: { name: string }[] }[];
  }) => {
    const summary = summarizeItems(opts.items);
    return `Hi ${opts.customerName}, your order (${summary}) has been cancelled. If you paid, a refund will be processed. Order #${opts.orderNumber}. — METRO Kitchen`;
  },

  /** Sent to customer on payment success */
  orderPaymentSuccess: (opts: {
    customerName: string; orderNumber: string; amount: string; ref: string;
    items: { quantity: number; name: string; selectedAddons?: { name: string }[] }[]; orderType: string;
  }) => {
    const summary = summarizeItems(opts.items);
    const typeNote = opts.orderType === 'delivery' ? 'delivery' : opts.orderType === 'takeaway' ? 'pickup' : 'dine-in';
    return `Hi ${opts.customerName}, payment of GHS ${opts.amount} confirmed for your ${typeNote} order (${summary}). Ref: ${opts.ref}. Order #${opts.orderNumber}. — METRO Kitchen`;
  },

  /** Cash / unpaid — order recorded, context-aware payment instruction */
  guestOrderPlacedCash: (opts: {
    customerName: string; orderNumber: string; total: string;
    items: { quantity: number; name: string; selectedAddons?: { name: string }[] }[]; orderType: string; deliveryRoom?: string;
  }) => {
    const summary = summarizeItems(opts.items);
    let payNote = '';
    switch (opts.orderType) {
      case 'dine_in':
        payNote = 'Please pay at the counter.';
        break;
      case 'takeaway':
        payNote = 'Pay when you pick up your order.';
        break;
      case 'delivery':
        payNote = `Pay when your order arrives${opts.deliveryRoom ? ` at ${opts.deliveryRoom}` : ''}.`;
        break;
      default:
        payNote = 'Pay on pickup or delivery.';
    }
    return `Hi ${opts.customerName}, we received your order (${summary}), total GHS ${opts.total}. ${payNote} Order #${opts.orderNumber}. — METRO Kitchen`;
  },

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

  /** Sent to invite a customer to review their order */
  reviewInvitation: (guestName: string, orderNumber: string, reviewUrl: string) =>
    `Hi ${guestName}! 🍽️ Thanks for dining with METRO Kitchen. We hope you enjoyed your order #${orderNumber}! Take 1 minute to review your food and help us cook better: ${reviewUrl} Your feedback means the world to us. Thank you! 🙏`,
};
