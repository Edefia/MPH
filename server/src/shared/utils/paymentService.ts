import axios from 'axios';
import crypto from 'crypto';
import { env } from '../config/environment.js';
import { logger } from './logger.js';
import { Payment } from './payment.model.js';
import { generateRefCode, hashSHA256 } from './encryption.js';
import { getMoolrePaymentHeaders, MOOLRE_ENDPOINTS, normalizeGhanaMomoPhone } from './moolre.js';

/**
 * Moolre Payment Service
 * Server-side only — API keys never exposed to client.
 * 
 * Moolre API:
 *   POST /payment/collect — Initiate mobile money collection
 *   GET  /payment/status/:ref — Check payment status
 *
 * Auth headers (payment): X-API-USER, X-API-PUBKEY only — do not send VAS/SMS keys.
 */

// Moolre headers moved to shared/utils/moolre.ts

// ─── Types ──────────────────────────────────────────────────

export interface PaymentInitOptions {
  amount: number;
  phoneNumber: string;
  network: 'mtn' | 'telecel' | 'at';
  module: 'restaurant' | 'hostel' | 'wifi' | 'other';
  moduleRef: string;
  description: string;
  paidBy?: string; // userId if authenticated
  guestName?: string;
  guestEmail?: string;
  metadata?: Record<string, any>;
}

export interface PaymentResult {
  success: boolean;
  reference: string;
  providerRef?: string;
  status: string;
  message: string;
}

// ─── Idempotency ────────────────────────────────────────────

function generateIdempotencyKey(options: PaymentInitOptions): string {
  const raw = `${options.module}:${options.moduleRef}:${options.amount}:${options.phoneNumber}`;
  return hashSHA256(raw);
}

// ─── Initiate Payment ───────────────────────────────────────

function isMoolrePaymentConfigured(): boolean {
  const u = env.MOOLRE_API_USER.trim();
  const pub = env.MOOLRE_API_PUBKEY.trim();
  const acc = env.MOOLRE_ACCOUNT_NUMBER.trim();
  if (!u || !pub || !acc) return false;
  if (pub === 'your-moolre-pubkey' || u === 'your-moolre-user') return false;
  return true;
}

/** Moolre initiate: status 1, or OTP step (TP14), or payment-request codes */
function isMoolreInitiateSuccess(data: any): boolean {
  if (!data) return false;
  if (data.status === 1) return true;
  const code = String(data.code ?? '');
  if (code === 'P01' || code === 'TP14') return true;
  if (code.includes('OTP_REQ') || code.includes('PAYMENT_REQ') || code.includes('OTP_SUCCESS')) return true;
  return false;
}

export async function initiatePayment(options: PaymentInitOptions): Promise<PaymentResult> {
  const payerPhone = normalizeGhanaMomoPhone(options.phoneNumber);
  const reference = generateRefCode('PAY');
  const idempotencyKey = generateIdempotencyKey({ ...options, phoneNumber: payerPhone });

  // Check for duplicate payment attempts
  const existing = await Payment.findOne({
    idempotencyKey,
    status: { $in: ['pending', 'processing', 'completed'] },
  });

  if (existing) {
    if (existing.status === 'completed') {
      return {
        success: true,
        reference: existing.reference,
        providerRef: existing.providerRef,
        status: 'completed',
        message: 'Payment already completed',
      };
    }
    if (['pending', 'processing'].includes(existing.status)) {
      return {
        success: true,
        reference: existing.reference,
        status: existing.status,
        message: 'Payment already initiated — awaiting confirmation',
      };
    }
    // If failed, we fall through to update/reuse or create a new reference if needed
    // In this case, we'll keep the record and just retry the API call.
  }

  // Create or update payment record
  let payment;
  if (existing) {
    payment = existing;
    payment.status = 'pending';
    payment.reference = reference; // New reference for new attempt
    payment.phoneNumber = payerPhone;
    payment.failReason = '';
    await payment.save();
  } else {
    payment = await Payment.create({
      reference,
      amount: options.amount,
      currency: 'GHS',
      provider: 'moolre',
      status: 'pending',
      module: options.module,
      moduleRef: options.moduleRef,
      phoneNumber: payerPhone,
      network: options.network,
      paidBy: options.paidBy || null,
      guestName: options.guestName || '',
      guestEmail: options.guestEmail || '',
      metadata: options.metadata || {},
      idempotencyKey,
    });
  }

  if (!isMoolrePaymentConfigured()) {
    logger.info(`💳 Payment (mock): GHS ${options.amount} from ${payerPhone}`, {
      reference,
      module: options.module,
    });

    // Simulate successful payment in dev
    payment.status = 'completed';
    payment.providerRef = `MOCK-${Date.now()}`;
    payment.completedAt = new Date();
    await payment.save();

    return {
      success: true,
      reference,
      providerRef: payment.providerRef,
      status: 'completed',
      message: 'Payment completed (development mode)',
    };
  }

  // Production: Call Moolre API
  try {
    const response = await axios.post(
      `${env.MOOLRE_API_URL}${MOOLRE_ENDPOINTS.PAYMENT_COLLECT}`,
      {
        type: 1,
        channel: options.network === 'mtn' ? 13 : options.network === 'telecel' ? 6 : 7,
        currency: 'GHS',
        payer: payerPhone,
        amount: options.amount.toFixed(2),
        externalref: reference,
        reference: options.description,
        accountnumber: env.MOOLRE_ACCOUNT_NUMBER,
      },
      {
        headers: getMoolrePaymentHeaders(),
        timeout: 30000,
      }
    );

    if (isMoolreInitiateSuccess(response.data)) {
      payment.status = 'processing';
      payment.providerRef = response.data?.data?.transactionid?.toString() || '';
      await payment.save();

      logger.info(`💳 Payment initiated: ${reference}`, {
        providerRef: payment.providerRef,
        amount: options.amount,
      });

      const otpStep = response.data?.code === 'TP14';
      return {
        success: true,
        reference,
        providerRef: payment.providerRef,
        status: 'processing',
        message: otpStep
          ? 'An OTP was sent to your phone. Approve on your phone when prompted after entering the code.'
          : 'Payment prompt sent to your phone. Please approve.',
      };
    }

    payment.status = 'failed';
    payment.failReason =
      response.data?.message || response.data?.error || 'Payment initiation failed';
    payment.failedAt = new Date();
    await payment.save();

    logger.error('Payment initiation failed:', response.data);

    return {
      success: false,
      reference,
      status: 'failed',
      message: payment.failReason,
    };
  } catch (error: any) {
    payment.status = 'failed';
    const errBody = error.response?.data;
    payment.failReason =
      errBody?.message ||
      errBody?.error ||
      (typeof errBody === 'string' ? errBody : null) ||
      error.message ||
      'Network error during payment';
    payment.failedAt = new Date();
    await payment.save();

    logger.error('Payment service error:', error.response?.data || error.message);

    const userMsg = payment.failReason?.toLowerCase().includes('authentication')
      ? 'Payment gateway authentication failed. Check MOOLRE_API_USER and MOOLRE_API_PUBKEY in server config.'
      : payment.failReason || 'Payment service is temporarily unavailable. Please try again.';

    return {
      success: false,
      reference,
      status: 'failed',
      message: userMsg,
    };
  }
}

// ─── Verify Payment Status ─────────────────────────────────

export async function verifyPaymentStatus(reference: string): Promise<PaymentResult> {
  const payment = await Payment.findOne({ reference });
  if (!payment) {
    return { success: false, reference, status: 'not_found', message: 'Payment not found' };
  }

  // If already completed/failed, return stored status
  if (['completed', 'failed', 'refunded'].includes(payment.status)) {
    return {
      success: payment.status === 'completed',
      reference,
      providerRef: payment.providerRef,
      status: payment.status,
      message: payment.status === 'completed' ? 'Payment confirmed' : payment.failReason || 'Payment failed',
    };
  }

  if (!isMoolrePaymentConfigured()) {
    return {
      success: payment.status === 'completed',
      reference,
      status: payment.status,
      message: 'Payment status (development mode)',
    };
  }

  // Check with Moolre API
  try {
    const response = await axios.post(
      `${env.MOOLRE_API_URL}${MOOLRE_ENDPOINTS.PAYMENT_STATUS}`,
      {
        type: 1,
        idtype: 1,
        id: reference,
        accountnumber: env.MOOLRE_ACCOUNT_NUMBER,
      },
      { 
        headers: getMoolrePaymentHeaders(),
        timeout: 15000 
      }
    );

    const txStatus = response.data?.data?.txstatus;

    if (txStatus === 1) {
      payment.status = 'completed';
      payment.completedAt = new Date();
      await payment.save();
      return { success: true, reference, status: 'completed', message: 'Payment confirmed' };
    }

    if (txStatus === 2) {
      payment.status = 'failed';
      payment.failReason = response.data?.message || 'Payment failed';
      payment.failedAt = new Date();
      await payment.save();
      return { success: false, reference, status: 'failed', message: payment.failReason };
    }

    return {
      success: false,
      reference,
      status: 'processing',
      message: 'Payment is still being processed',
    };
  } catch (error: any) {
    logger.error('Payment status check error:', error.response?.data || error.message);
    return {
      success: false,
      reference,
      status: payment.status,
      message: 'Unable to verify payment status. Please try again.',
    };
  }
}

// ─── Webhook Validation ─────────────────────────────────────

export function validateWebhookSignature(payload: string, signature: string): boolean {
  if (!env.MOOLRE_WEBHOOK_SECRET) {
    logger.warn('Webhook secret not configured — skipping validation');
    return true; // Allow in development
  }

  const expected = crypto
    .createHmac('sha256', env.MOOLRE_WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

// ─── Process Webhook ────────────────────────────────────────

export async function processPaymentWebhook(data: any): Promise<boolean> {
  // Moolre payload structure
  const txData = data.data || {};
  const reference = txData.externalref;
  const status = data.status; // 1=Success, 2=Failed
  const txStatus = txData.txstatus;
  const transaction_id = txData.transactionid;

  if (!reference) {
    logger.warn('Webhook received without reference');
    return false;
  }

  const payment = await Payment.findOne({ reference });
  if (!payment) {
    logger.warn(`Webhook for unknown payment: ${reference}`);
    return false;
  }

  // Prevent re-processing
  if (['completed', 'refunded'].includes(payment.status)) {
    logger.info(`Webhook for already-processed payment: ${reference}`);
    return true;
  }

  payment.webhookData = data;

  // 1 = Success
  if (status === 1 || txStatus === 1) {
    payment.status = 'completed';
    payment.providerRef = transaction_id?.toString() || payment.providerRef;
    payment.completedAt = new Date();
    await payment.save();

    logger.info(`💳 Payment confirmed via webhook: ${reference}`);
    return true;
  }

  // 2 = Failed
  if (status === 2 || txStatus === 2) {
    payment.status = 'failed';
    payment.failReason = data.message || 'Payment declined';
    payment.failedAt = new Date();
    await payment.save();

    logger.info(`💳 Payment failed via webhook: ${reference}`);
    return true;
  }

  // Unknown status — log and keep processing
  logger.warn(`Webhook unknown status "${status}" for payment ${reference}`);
  await payment.save();
  return true;
}

// ─── Get Payment by Reference ───────────────────────────────

export async function getPaymentByReference(reference: string) {
  return Payment.findOne({ reference });
}

// ─── Get Payments for Module ────────────────────────────────

export async function getPaymentsForModule(module: string, moduleRef: string) {
  return Payment.find({ module, moduleRef }).sort({ createdAt: -1 });
}
