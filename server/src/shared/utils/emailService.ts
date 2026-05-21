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
  welcome: (name: string) => {
    const baseUrl = env.PORTAL_URL || env.CLIENT_URL;
    return {
      subject: 'Welcome to Metro Plus Hostel',
      html: `
        <div style="font-family: 'Inter', 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F5; color: #2C2C2C; padding: 0; border: 1px solid #E8E3DC;">
          <div style="background: #1A2332; padding: 32px 40px;">
            <h1 style="color: #C5A47E; margin: 0; font-family: 'Georgia', serif; font-size: 22px; font-weight: 400; letter-spacing: 1px;">METRO PLUS HOSTEL</h1>
          </div>
          <div style="padding: 40px;">
            <h2 style="color: #1A2332; font-family: 'Georgia', serif; font-size: 24px; font-weight: 400; margin: 0 0 16px;">Welcome, ${name}</h2>
            <p style="color: #6B6B6B; font-size: 15px; line-height: 1.7; margin: 0 0 24px;">
              Your account has been created at Metro Plus Hostel. You can now access all our services including room management, payments, and more.
            </p>
            <a href="${baseUrl}/login" style="display: inline-block; background: #C5A47E; color: #FFFFFF; padding: 14px 36px; text-decoration: none; font-weight: 600; font-size: 14px; letter-spacing: 1px; text-transform: uppercase;">
              Log In Now
            </a>
          </div>
          <div style="padding: 20px 40px; border-top: 1px solid #E8E3DC;">
            <p style="color: #9A9A9A; font-size: 12px; margin: 0; letter-spacing: 0.5px;">Metro Plus Hostel — Your Home Away From Home</p>
          </div>
        </div>
      `,
    };
  },

  setupAccount: (name: string, setupUrl: string) => ({
    subject: 'Set Up Your Account — Metro Plus Hostel',
    html: `
      <div style="font-family: 'Inter', 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F5; color: #2C2C2C; padding: 0; border: 1px solid #E8E3DC;">
        <div style="background: #1A2332; padding: 32px 40px;">
          <h1 style="color: #C5A47E; margin: 0; font-family: 'Georgia', serif; font-size: 22px; font-weight: 400; letter-spacing: 1px;">METRO PLUS HOSTEL</h1>
        </div>
        <div style="padding: 40px;">
          <h2 style="color: #1A2332; font-family: 'Georgia', serif; font-size: 24px; font-weight: 400; margin: 0 0 16px;">Set Up Your Account</h2>
          <p style="color: #6B6B6B; font-size: 15px; line-height: 1.7; margin: 0 0 24px;">
            Hi ${name}, an administrator has created an account for you at Metro Plus Hostel. Click the button below to securely set your password and access your account.
          </p>
          <a href="${setupUrl}" style="display: inline-block; background: #C5A47E; color: #FFFFFF; padding: 14px 36px; text-decoration: none; font-weight: 600; font-size: 14px; letter-spacing: 1px; text-transform: uppercase;">
            Set Up Password
          </a>
          <p style="color: #9A9A9A; font-size: 13px; margin: 24px 0 0; line-height: 1.6;">
            This link expires in 7 days. For security reasons, please do not share this link with anyone.
          </p>
        </div>
        <div style="padding: 20px 40px; border-top: 1px solid #E8E3DC;">
          <p style="color: #9A9A9A; font-size: 12px; margin: 0;">Metro Plus Hostel</p>
        </div>
      </div>
    `,
  }),

  passwordReset: (name: string, resetUrl: string) => ({
    subject: 'Reset Your Password — Metro Plus Hostel',
    html: `
      <div style="font-family: 'Inter', 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F5; color: #2C2C2C; padding: 0; border: 1px solid #E8E3DC;">
        <div style="background: #1A2332; padding: 32px 40px;">
          <h1 style="color: #C5A47E; margin: 0; font-family: 'Georgia', serif; font-size: 22px; font-weight: 400; letter-spacing: 1px;">METRO PLUS HOSTEL</h1>
        </div>
        <div style="padding: 40px;">
          <h2 style="color: #1A2332; font-family: 'Georgia', serif; font-size: 24px; font-weight: 400; margin: 0 0 16px;">Password Reset</h2>
          <p style="color: #6B6B6B; font-size: 15px; line-height: 1.7; margin: 0 0 24px;">
            Hi ${name}, we received a request to reset your password. Click the button below to create a new password.
          </p>
          <a href="${resetUrl}" style="display: inline-block; background: #C5A47E; color: #FFFFFF; padding: 14px 36px; text-decoration: none; font-weight: 600; font-size: 14px; letter-spacing: 1px; text-transform: uppercase;">
            Reset Password
          </a>
          <p style="color: #9A9A9A; font-size: 13px; margin: 24px 0 0; line-height: 1.6;">
            This link expires in 1 hour. If you didn't request this, please ignore this email.
          </p>
        </div>
        <div style="padding: 20px 40px; border-top: 1px solid #E8E3DC;">
          <p style="color: #9A9A9A; font-size: 12px; margin: 0;">Metro Plus Hostel</p>
        </div>
      </div>
    `,
  }),

  paymentConfirmation: (name: string, amount: string, reference: string) => ({
    subject: `Payment Confirmed — ${reference}`,
    html: `
      <div style="font-family: 'Inter', 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F5; color: #2C2C2C; padding: 0; border: 1px solid #E8E3DC;">
        <div style="background: #1A2332; padding: 32px 40px;">
          <h1 style="color: #C5A47E; margin: 0; font-family: 'Georgia', serif; font-size: 22px; font-weight: 400; letter-spacing: 1px;">METRO PLUS HOSTEL</h1>
        </div>
        <div style="padding: 40px;">
          <h2 style="color: #1A2332; font-family: 'Georgia', serif; font-size: 24px; font-weight: 400; margin: 0 0 16px;">Payment Successful</h2>
          <p style="color: #6B6B6B; font-size: 15px; line-height: 1.7; margin: 0 0 24px;">
            Hi ${name}, your payment of <strong style="color: #1A2332;">${amount}</strong> has been confirmed.
          </p>
          <div style="background: #FFFFFF; padding: 20px 24px; border: 1px solid #E8E3DC;">
            <p style="color: #6B6B6B; margin: 0; font-size: 14px;">Reference: <strong style="color: #1A2332;">${reference}</strong></p>
          </div>
        </div>
        <div style="padding: 20px 40px; border-top: 1px solid #E8E3DC;">
          <p style="color: #9A9A9A; font-size: 12px; margin: 0;">Metro Plus Hostel</p>
        </div>
      </div>
    `,
  }),

  reservationRequest: (name: string, venue: string, date: string, time: string, guests: number) => ({
    subject: `Reservation Request Received — ${venue}`,
    html: `
      <div style="font-family: 'Inter', 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F5; color: #2C2C2C; padding: 0; border: 1px solid #E8E3DC;">
        <div style="background: #1A2332; padding: 32px 40px;">
          <h1 style="color: #C5A47E; margin: 0; font-family: 'Georgia', serif; font-size: 22px; font-weight: 400; letter-spacing: 1px;">METRO KITCHEN</h1>
        </div>
        <div style="padding: 40px;">
          <h2 style="color: #1A2332; font-family: 'Georgia', serif; font-size: 24px; font-weight: 400; margin: 0 0 16px;">Reservation Received</h2>
          <p style="color: #6B6B6B; font-size: 15px; line-height: 1.7; margin: 0 0 24px;">
            Hi ${name}, we've received your table request at <strong>${venue}</strong>. Our team is currently verifying availability.
          </p>
          <div style="background: #FFFFFF; padding: 24px; border: 1px solid #E8E3DC;">
            <p style="margin: 0 0 12px; color: #6B6B6B; font-size: 14px;">Date: <strong style="color: #1A2332;">${date}</strong></p>
            <p style="margin: 0 0 12px; color: #6B6B6B; font-size: 14px;">Time: <strong style="color: #1A2332;">${time}</strong></p>
            <p style="margin: 0; color: #6B6B6B; font-size: 14px;">Guests: <strong style="color: #1A2332;">${guests} people</strong></p>
          </div>
          <p style="color: #9A9A9A; font-size: 13px; margin-top: 24px;">We will send you another confirmation once your table is ready.</p>
        </div>
        <div style="padding: 20px 40px; border-top: 1px solid #E8E3DC;">
          <p style="color: #9A9A9A; font-size: 12px; margin: 0;">METRO Kitchen — Metro Plus Hostel</p>
        </div>
      </div>
    `,
  }),

  reservationConfirmed: (name: string, venue: string, date: string, time: string) => ({
    subject: `Reservation Confirmed — ${venue}`,
    html: `
      <div style="font-family: 'Inter', 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F5; color: #2C2C2C; padding: 0; border: 1px solid #E8E3DC;">
        <div style="background: #1A2332; padding: 32px 40px;">
          <h1 style="color: #C5A47E; margin: 0; font-family: 'Georgia', serif; font-size: 22px; font-weight: 400; letter-spacing: 1px;">METRO KITCHEN</h1>
        </div>
        <div style="padding: 40px;">
          <h2 style="color: #1A2332; font-family: 'Georgia', serif; font-size: 24px; font-weight: 400; margin: 0 0 16px;">Table Confirmed</h2>
          <p style="color: #6B6B6B; font-size: 15px; line-height: 1.7; margin: 0 0 24px;">
            Hi ${name}, your table at <strong>${venue}</strong> is confirmed. We look forward to serving you!
          </p>
          <div style="background: #FFFFFF; padding: 24px; border: 1px solid #E8E3DC;">
            <p style="margin: 0 0 12px; color: #6B6B6B; font-size: 14px;">When: <strong style="color: #1A2332;">${date} at ${time}</strong></p>
            <p style="margin: 0; color: #6B6B6B; font-size: 14px;">Location: <strong style="color: #1A2332;">${venue}</strong></p>
          </div>
          <p style="color: #9A9A9A; font-size: 13px; margin-top: 24px;">If you need to change or cancel, please contact us at +233 242 436 011.</p>
        </div>
        <div style="padding: 20px 40px; border-top: 1px solid #E8E3DC;">
          <p style="color: #9A9A9A; font-size: 12px; margin: 0;">METRO Kitchen — Metro Plus Hostel</p>
        </div>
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
    paymentLine: string,
    deliveryRoom?: string,
  ) => {
    const deliveryInfo = orderType === 'Delivery' && deliveryRoom
      ? `<p style="margin: 0 0 10px; color: #6B6B6B; font-size: 14px;">Deliver to: <strong style="color: #1A2332;">${deliveryRoom}</strong></p>`
      : '';
    const typeColor = orderType === 'Delivery' ? '#C5A47E' : orderType === 'Pickup' ? '#2D8B6F' : '#4A7FB5';
    return {
      subject: `Your ${orderType} order received — Metro Kitchen`,
      html: `
      <div style="font-family: 'Inter', 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F5; color: #2C2C2C; padding: 0; border: 1px solid #E8E3DC;">
        <div style="background: #1A2332; padding: 32px 40px;">
          <h1 style="color: #C5A47E; margin: 0; font-family: 'Georgia', serif; font-size: 22px; font-weight: 400; letter-spacing: 1px;">METRO KITCHEN</h1>
        </div>
        <div style="padding: 40px;">
          <h2 style="color: #1A2332; font-family: 'Georgia', serif; font-size: 24px; font-weight: 400; margin: 0 0 16px;">Thanks, ${name}!</h2>
          <p style="color: #6B6B6B; font-size: 15px; line-height: 1.7; margin: 0 0 24px;">We received your <span style="color: ${typeColor}; font-weight: 600;">${orderType}</span> order.</p>
          <div style="background: #FFFFFF; padding: 24px; border: 1px solid #E8E3DC;">
            <p style="margin: 0 0 10px; color: #6B6B6B; font-size: 14px;">Items: <span style="color: #2C2C2C;">${itemsSummary}</span></p>
            <p style="margin: 0 0 10px; color: #6B6B6B; font-size: 14px;">Total: <strong style="color: #1A2332;">GHS ${total}</strong></p>
            <p style="margin: 0 0 10px; color: #6B6B6B; font-size: 14px;">Type: <strong style="color: ${typeColor};">${orderType}</strong></p>
            ${deliveryInfo}
            <p style="margin: 0; color: #6B6B6B; font-size: 14px;">${paymentLine}</p>
          </div>
          <p style="color: #9A9A9A; font-size: 13px; margin-top: 20px;">Order #${orderNumber}</p>
        </div>
        <div style="padding: 20px 40px; border-top: 1px solid #E8E3DC;">
          <p style="color: #9A9A9A; font-size: 12px; margin: 0;">METRO Kitchen — Metro Plus Hostel</p>
        </div>
      </div>
    `,
    };
  },

  /** Staff — new restaurant order */
  restaurantStaffNewOrder: (
    orderNumber: string,
    customerName: string,
    itemsSummary: string,
    total: string,
    orderType: string,
    paymentMethod: string,
    paymentStatus: string,
    contactLine: string,
    deliveryRoom?: string,
    orderTime?: Date,
  ) => {
    const timeStr = orderTime
      ? orderTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
      : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    const deliveryInfo = orderType === 'Delivery' && deliveryRoom
      ? `<p style="margin: 0 0 10px; color: #C5A47E; font-size: 14px; font-weight: 600;">📍 Deliver to: ${deliveryRoom}</p>`
      : '';
    return {
      subject: `New ${orderType} order #${orderNumber} — Metro Kitchen`,
      html: `
      <div style="font-family: 'Inter', 'Helvetica Neue', sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F5; color: #2C2C2C; padding: 0; border: 1px solid #E8E3DC;">
        <div style="background: #1A2332; padding: 32px 40px;">
          <h1 style="color: #C5A47E; margin: 0; font-family: 'Georgia', serif; font-size: 22px; font-weight: 400; letter-spacing: 1px;">METRO KITCHEN — STAFF</h1>
        </div>
        <div style="padding: 40px;">
          <h2 style="color: #C5A47E; font-family: 'Georgia', serif; font-size: 24px; font-weight: 400; margin: 0 0 8px;">New ${orderType} order #${orderNumber}</h2>
          <p style="color: #9A9A9A; font-size: 13px; margin: 0 0 4px;">⏰ ${timeStr}</p>
          <p style="color: #6B6B6B; font-size: 15px; margin: 0 0 4px;">Customer: <strong style="color: #1A2332;">${customerName}</strong></p>
          <p style="color: #9A9A9A; font-size: 13px; margin: 0 0 24px;">${contactLine}</p>
          <div style="background: #FFFFFF; padding: 24px; border: 1px solid #E8E3DC;">
            ${deliveryInfo}
            <p style="margin: 0 0 10px; color: #6B6B6B; font-size: 14px;">Items: <span style="color: #2C2C2C;">${itemsSummary}</span></p>
            <p style="margin: 0 0 10px; color: #6B6B6B; font-size: 14px;">Total: <strong style="color: #1A2332;">GHS ${total}</strong> · ${orderType}</p>
            <p style="margin: 0; color: #6B6B6B; font-size: 14px;">Payment: <strong>${paymentMethod}</strong> (${paymentStatus})</p>
          </div>
        </div>
        <div style="padding: 20px 40px; border-top: 1px solid #E8E3DC;">
          <p style="color: #9A9A9A; font-size: 12px; margin: 0;">METRO Kitchen — Staff Notification</p>
        </div>
      </div>
    `,
    };
  },
};
