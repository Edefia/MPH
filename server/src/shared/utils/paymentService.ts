import axios from 'axios';
import crypto from 'crypto';
import { env } from '../config/environment.js';
import { logger } from './logger.js';
import { Payment } from './payment.model.js';
import { generateRefCode, hashSHA256 } from './encryption.js';

/**
 * Moolre Payment Service
 * Server-side only — API keys never exposed to client.
 * 
 * Moolre API:
 *   POST /payment/collect — Initiate mobile money collection
 *   GET  /payment/status/:ref — Check payment status
 *
 * Auth Headers: X-API-USER, X-API-KEY, X-API-PUBKEY, X-API-VASKEY
 */

const getMoolreHeaders = () => ({
  'Content-Type': 'application/json',
  'X-API-USER': env.MOOLRE_API_USER,
  'X-API-KEY': env.MOOLRE_API_KEY,
  'X-API-PUBKEY': env.MOOLRE_API_PUBKEY,
  'X-API-VASKEY': env.MOOLRE_API_VASKEY,
});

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

export async function initiatePayment(options: PaymentInitOptions): Promise<PaymentResult> {
  const reference = generateRefCode('PAY');
  const idempotencyKey = generateIdempotencyKey(options);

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
      phoneNumber: options.phoneNumber,
      network: options.network,
      paidBy: options.paidBy || null,
      guestName: options.guestName || '',
      guestEmail: options.guestEmail || '',
      metadata: options.metadata || {},
      idempotencyKey,
    });
  }

  // If no real API keys, simulate success for development
  if (!env.MOOLRE_API_KEY || env.MOOLRE_API_KEY === 'your-moolre-api-key') {
    logger.info(`💳 Payment (mock): GHS ${options.amount} from ${options.phoneNumber}`, {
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
      `${env.MOOLRE_API_URL}/open/transact/payment`,
      {
        type: 1,
        channel: options.network === 'mtn' ? 13 : options.network === 'telecel' ? 6 : 7,
        currency: 'GHS',
        payer: options.phoneNumber,
        amount: options.amount.toString(),
        externalref: reference,
        reference: options.description,
        accountnumber: '420500413146',
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-USER': env.MOOLRE_API_USER,
          'X-API-KEY': env.MOOLRE_API_KEY,      // Added Primary Key
          'X-API-PUBKEY': env.MOOLRE_API_PUBKEY,
        },
        timeout: 30000,
      }
    );

    // Moolre success response is HTTP 200 with code / txstatus
    if (response.data?.status === 1 || response.data?.code === 'P01') {
      payment.status = 'processing';
      payment.providerRef = response.data?.data?.transactionid?.toString() || '';
      await payment.save();

      logger.info(`💳 Payment initiated: ${reference}`, {
        providerRef: payment.providerRef,
        amount: options.amount,
      });

      return {
        success: true,
        reference,
        providerRef: payment.providerRef,
        status: 'processing',
        message: 'Payment prompt sent to your phone. Please approve.',
      };
    }

    // API returned error
    payment.status = 'failed';
    payment.failReason = response.data?.message || 'Payment initiation failed';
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
    payment.failReason = error.response?.data?.message || error.message || 'Network error during payment';
    payment.failedAt = new Date();
    await payment.save();

    logger.error('Payment service error:', error.response?.data || error.message);

    return {
      success: false,
      reference,
      status: 'failed',
      message: 'Payment service is temporarily unavailable. Please try again.',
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

  // If mock mode, return current status
  if (!env.MOOLRE_API_KEY || env.MOOLRE_API_KEY === 'your-moolre-api-key') {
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
      `${env.MOOLRE_API_URL}/open/transact/status`,
      {
        type: 1,
        idtype: 1,
        id: reference,
        accountnumber: '420500413146',
      },
      { 
        headers: {
          'Content-Type': 'application/json',
          'X-API-USER': env.MOOLRE_API_USER,
          'X-API-KEY': env.MOOLRE_API_KEY,      // Added Primary Key
          'X-API-PUBKEY': env.MOOLRE_API_PUBKEY,
        },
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
