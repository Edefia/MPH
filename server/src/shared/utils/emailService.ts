import { Resend } from 'resend';
import { env } from '../config/environment.js';
import { logger } from './logger.js';

let resend: Resend | null = null;

const getResendClient = (): Resend | null => {
  if (!env.RESEND_API_KEY) {
    logger.warn('Resend API key not configured — emails will be logged only');
    return null;
  }
  if (!resend) {
    resend = new Resend(env.RESEND_API_KEY);
  }
  return resend;
};

interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

/**
 * Send an email via Resend
 */
export const sendEmail = async (options: EmailOptions): Promise<boolean> => {
  const client = getResendClient();

  if (!client) {
    // In development without API key, just log the email
    logger.info(`📧 Email (mock):`, {
      to: options.to,
      subject: options.subject,
    });
    return true;
  }

  try {
    const { data, error } = await client.emails.send({
      from: env.EMAIL_FROM,
      to: Array.isArray(options.to) ? options.to : [options.to],
      subject: options.subject,
      html: options.html,
      ...(options.text && { text: options.text }),
    });

    if (error) {
      logger.error('Email send failed:', error);
      return false;
    }

    logger.info(`📧 Email sent: ${data?.id} → ${options.to}`);
    return true;
  } catch (error) {
    logger.error('Email service error:', error);
    return false;
  }
};

// ─── Email Templates ──────────────────────────────────────────

export const emailTemplates = {
  welcome: (name: string) => ({
    subject: 'Welcome to Metro Plus Hostel! 🏠',
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; background: #0F172A; color: #F8FAFC; padding: 40px; border-radius: 16px;">
        <h1 style="color: #818CF8; margin-bottom: 16px;">Welcome, ${name}! 👋</h1>
        <p style="color: #94A3B8; font-size: 16px; line-height: 1.6;">
          Your account has been created at Metro Plus Hostel. You can now access all our services including room management, payments, and more.
        </p>
        <a href="${env.CLIENT_URL}/login" style="display: inline-block; background: #6366F1; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; margin-top: 24px; font-weight: 600;">
          Log In Now
        </a>
        <p style="color: #475569; font-size: 12px; margin-top: 32px;">
          Metro Plus Hostel — Your Home Away From Home
        </p>
      </div>
    `,
  }),

  passwordReset: (name: string, resetUrl: string) => ({
    subject: 'Reset Your Password — Metro Plus Hostel',
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; background: #0F172A; color: #F8FAFC; padding: 40px; border-radius: 16px;">
        <h1 style="color: #818CF8; margin-bottom: 16px;">Password Reset 🔐</h1>
        <p style="color: #94A3B8; font-size: 16px; line-height: 1.6;">
          Hi ${name}, we received a request to reset your password. Click the button below to create a new password.
        </p>
        <a href="${resetUrl}" style="display: inline-block; background: #6366F1; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; margin-top: 24px; font-weight: 600;">
          Reset Password
        </a>
        <p style="color: #475569; font-size: 14px; margin-top: 24px;">
          This link expires in 1 hour. If you didn't request this, please ignore this email.
        </p>
      </div>
    `,
  }),

  paymentConfirmation: (name: string, amount: string, reference: string) => ({
    subject: `Payment Confirmed — ${reference}`,
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; background: #0F172A; color: #F8FAFC; padding: 40px; border-radius: 16px;">
        <h1 style="color: #10B981; margin-bottom: 16px;">Payment Successful ✅</h1>
        <p style="color: #94A3B8; font-size: 16px; line-height: 1.6;">
          Hi ${name}, your payment of <strong style="color: #F8FAFC;">${amount}</strong> has been confirmed.
        </p>
        <div style="background: #1E293B; padding: 16px; border-radius: 8px; margin: 24px 0;">
          <p style="color: #94A3B8; margin: 0;">Reference: <strong style="color: #F8FAFC;">${reference}</strong></p>
        </div>
      </div>
    `,
  }),

  reservationRequest: (name: string, venue: string, date: string, time: string, guests: number) => ({
    subject: `Reservation Request Received — ${venue}`,
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; background: #0F172A; color: #F8FAFC; padding: 40px; border-radius: 16px;">
        <h1 style="color: #818CF8; margin-bottom: 16px;">Reservation Received! 🍽️</h1>
        <p style="color: #94A3B8; font-size: 16px; line-height: 1.6;">
          Hi ${name}, we've received your table request at <strong>${venue}</strong>. Our team is currently verifying availability.
        </p>
        <div style="background: #1E293B; padding: 24px; border-radius: 12px; margin: 24px 0;">
          <p style="margin: 0 0 12px; color: #94A3B8;">Date: <strong style="color: #F8FAFC;">${date}</strong></p>
          <p style="margin: 0 0 12px; color: #94A3B8;">Time: <strong style="color: #F8FAFC;">${time}</strong></p>
          <p style="margin: 0; color: #94A3B8;">Guests: <strong style="color: #F8FAFC;">${guests} people</strong></p>
        </div>
        <p style="color: #475569; font-size: 14px;">We will send you another confirmation once your table is ready.</p>
      </div>
    `,
  }),

  reservationConfirmed: (name: string, venue: string, date: string, time: string) => ({
    subject: `Reservation Confirmed — ${venue} ✅`,
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; background: #0F172A; color: #F8FAFC; padding: 40px; border-radius: 16px;">
        <h1 style="color: #10B981; margin-bottom: 16px;">Table Confirmed! 🎉</h1>
        <p style="color: #94A3B8; font-size: 16px; line-height: 1.6;">
          Hi ${name}, your table at <strong>${venue}</strong> is confirmed. We look forward to serving you!
        </p>
        <div style="background: #064E3B; padding: 24px; border-radius: 12px; margin: 24px 0; border: 1px solid #059669;">
          <p style="margin: 0 0 12px; color: #D1FAE5;">When: <strong style="color: #F8FAFC;">${date} at ${time}</strong></p>
          <p style="margin: 0; color: #D1FAE5;">Location: <strong style="color: #F8FAFC;">${venue}</strong></p>
        </div>
        <p style="color: #475569; font-size: 14px;">If you need to change or cancel, please contact us at +233 242 436 011.</p>
      </div>
    `,
  }),

  /** Guest — order placed (restaurant) */
  restaurantGuestOrder: (
    name: string,
    orderNumber: string,
    itemsSummary: string,
    total: string,
    orderType: string,
    paymentLine: string
  ) => ({
    subject: `Order ${orderNumber} received — Metro Kitchen`,
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; background: #0F172A; color: #F8FAFC; padding: 40px; border-radius: 16px;">
        <h1 style="color: #818CF8; margin-bottom: 16px;">Thanks, ${name}! 🍽️</h1>
        <p style="color: #94A3B8; font-size: 16px; line-height: 1.6;">We received your order <strong style="color: #F8FAFC;">#${orderNumber}</strong>.</p>
        <div style="background: #1E293B; padding: 20px; border-radius: 12px; margin: 24px 0;">
          <p style="margin: 0 0 8px; color: #94A3B8;">Items: <span style="color: #E2E8F0;">${itemsSummary}</span></p>
          <p style="margin: 0 0 8px; color: #94A3B8;">Total: <strong style="color: #F8FAFC;">GHS ${total}</strong></p>
          <p style="margin: 0 0 8px; color: #94A3B8;">Type: <strong style="color: #F8FAFC;">${orderType}</strong></p>
          <p style="margin: 0; color: #94A3B8;">${paymentLine}</p>
        </div>
        <p style="color: #475569; font-size: 14px;">Metro Kitchen — Metro Plus Hostel</p>
      </div>
    `,
  }),

  /** Staff — new restaurant order */
  restaurantStaffNewOrder: (
    orderNumber: string,
    customerName: string,
    itemsSummary: string,
    total: string,
    orderType: string,
    paymentMethod: string,
    paymentStatus: string,
    contactLine: string
  ) => ({
    subject: `New order #${orderNumber} — Metro Kitchen`,
    html: `
      <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; background: #0F172A; color: #F8FAFC; padding: 40px; border-radius: 16px;">
        <h1 style="color: #FBBF24; margin-bottom: 16px;">New order #${orderNumber}</h1>
        <p style="color: #94A3B8; font-size: 16px;">Customer: <strong style="color: #F8FAFC;">${customerName}</strong></p>
        <p style="color: #94A3B8; font-size: 14px;">${contactLine}</p>
        <div style="background: #1E293B; padding: 20px; border-radius: 12px; margin: 24px 0;">
          <p style="margin: 0 0 8px; color: #94A3B8;">Items: <span style="color: #E2E8F0;">${itemsSummary}</span></p>
          <p style="margin: 0 0 8px; color: #94A3B8;">Total: <strong style="color: #F8FAFC;">GHS ${total}</strong> · ${orderType}</p>
          <p style="margin: 0; color: #94A3B8;">Payment: <strong>${paymentMethod}</strong> (${paymentStatus})</p>
        </div>
      </div>
    `,
  }),
};
