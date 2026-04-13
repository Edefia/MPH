import axios from 'axios';
import { env } from '../config/environment.js';
import { logger } from './logger.js';

/**
 * Moolre SMS Service
 * API Base: https://api.moolre.com
 * Auth: X-API-USER, X-API-KEY, X-API-PUBKEY, X-API-VASKEY headers
 */

const getMoolreHeaders = () => ({
  'Content-Type': 'application/json',
  'X-API-USER': env.MOOLRE_API_USER,
  'X-API-KEY': env.MOOLRE_API_KEY,
  'X-API-PUBKEY': env.MOOLRE_API_PUBKEY,
  'X-API-VASKEY': env.MOOLRE_API_VASKEY,
});

interface SMSOptions {
  to: string | string[];
  message: string;
  senderId?: string;
}

/**
 * Send SMS via Moolre
 */
export const sendSMS = async (options: SMSOptions): Promise<boolean> => {
  if (!env.MOOLRE_API_KEY) {
    logger.info(`📱 SMS (mock):`, {
      to: options.to,
      message: options.message.substring(0, 50) + '...',
    });
    return true;
  }

  try {
    const recipients = Array.isArray(options.to) ? options.to : [options.to];

    const response = await axios.post(
      `${env.MOOLRE_API_URL}/sms/send`,
      {
        sender_id: options.senderId || env.SMS_SENDER_ID,
        recipients,
        message: options.message,
      },
      { headers: getMoolreHeaders() }
    );

    if (response.data?.success) {
      logger.info(`📱 SMS sent to ${recipients.length} recipient(s)`);
      return true;
    }

    logger.error('SMS send failed:', response.data);
    return false;
  } catch (error) {
    logger.error('SMS service error:', error);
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
};
