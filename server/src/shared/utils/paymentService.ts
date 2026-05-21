import axios from 'axios';
import crypto from 'crypto';
import { env } from '../config/environment.js';
import { logger } from './logger.js';
import { Payment } from './payment.model.js';
import { generateRefCode, hashSHA256 } from './encryption.js';
import { getMoolrePaymentHeaders, MOOLRE_ENDPOINTS, formatMoolrePayerPhone } from './moolre.js';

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
  /** Moolre step 1 returned IP14 / OTP required — user must submit OTP before MoMo PIN */
  requiresOtp?: boolean;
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

/** Moolre JSON uses status: 1 for success responses (incl. IP14 OTP step) */
function isGatewaySuccess(data: any): boolean {
  return data && typeof data.status === 'number' && data.status === 1;
}

function isOtpRequiredResponse(data: any): boolean {
  if (!isGatewaySuccess(data)) return false;
  const c = String(data.code ?? '');
  return c === 'IP14' || c === 'TP14' || c.includes('OTP_REQ');
}

function isPaymentPromptResponse(data: any): boolean {
  if (!isGatewaySuccess(data)) return false;
  const c = String(data.code ?? '');
  if (isOtpRequiredResponse(data)) return false;
  return c.includes('PAYMENT_REQ') || c.includes('PAYMENT') || c === 'P01';
}

function channelForNetwork(network: string): number {
  const n = (network || 'mtn').toLowerCase();
  if (n === 'telecel') return 6;
  if (n === 'at') return 7;
  return 13;
}

function buildMoolreCollectBody(
  payment: { reference: string; phoneNumber: string; amount: number; network: string },
  description: string,
  otpcode?: string
) {
  const body: Record<string, unknown> = {
    type: 1,
    channel: channelForNetwork(payment.network),
    currency: 'GHS',
    payer: payment.phoneNumber,
    amount: payment.amount.toFixed(2),
    externalref: payment.reference,
    reference: description,
    accountnumber: env.MOOLRE_ACCOUNT_NUMBER,
  };
  if (otpcode !== undefined && otpcode.length > 0) body.otpcode = otpcode;
  return body;
}

export async function initiatePayment(options: PaymentInitOptions): Promise<PaymentResult> {
  const payerPhone = formatMoolrePayerPhone(options.phoneNumber);
  const reference = generateRefCode('PAY');
  const idempotencyKey = generateIdempotencyKey({ ...options, phoneNumber: payerPhone });

  // Check for duplicate payment attempts
  const existing = await Payment.findOne({
    idempotencyKey,
    status: { $in: ['pending', 'awaiting_otp', 'processing', 'completed'] },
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
    if (existing.status === 'awaiting_otp') {
      return {
        success: true,
        reference: existing.reference,
        providerRef: existing.providerRef,
        status: 'awaiting_otp',
        requiresOtp: true,
        message: 'Enter the OTP sent to your phone.',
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
  }

  // Create or update payment record
  let payment;
  if (existing) {
    payment = existing;
    payment.status = 'pending';
    payment.reference = reference; // New reference for new attempt
    payment.phoneNumber = payerPhone;
    payment.metadata = { ...payment.metadata, moolreDescription: options.description };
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
      metadata: {
        ...(options.metadata || {}),
        moolreDescription: options.description,
      },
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
      requiresOtp: false,
      message: 'Payment completed (development mode)',
    };
  }

  // Production: Call Moolre API (step 1 — may return IP14 → awaiting OTP)
  try {
    const description =
      typeof payment.metadata?.moolreDescription === 'string'
        ? payment.metadata.moolreDescription
        : options.description;

    const response = await axios.post(
      `${env.MOOLRE_API_URL}${MOOLRE_ENDPOINTS.PAYMENT_COLLECT}`,
      buildMoolreCollectBody(payment, description),
      {
        headers: getMoolrePaymentHeaders(),
        timeout: 30000,
      }
    );

    if (!isGatewaySuccess(response.data)) {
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
    }

    payment.providerRef = response.data?.data?.transactionid?.toString() || payment.providerRef;

    if (isOtpRequiredResponse(response.data)) {
      payment.status = 'awaiting_otp';
      await payment.save();

      logger.info(`💳 Payment awaiting OTP: ${reference}`, { amount: options.amount });

      return {
        success: true,
        reference,
        providerRef: payment.providerRef,
        status: 'awaiting_otp',
        requiresOtp: true,
        message:
          'We sent a verification code to your phone by SMS. Enter that code on the next step to continue.',
      };
    }

    payment.status = 'processing';
    await payment.save();

    logger.info(`💳 Payment initiated (MoMo prompt): ${reference}`, {
      providerRef: payment.providerRef,
      amount: options.amount,
    });

    return {
      success: true,
      reference,
      providerRef: payment.providerRef,
      status: 'processing',
      requiresOtp: false,
      message: 'Check your phone and approve the payment with your Mobile Money PIN.',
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

/**
 * Steps 3–5: verify OTP with Moolre, then trigger Mobile Money prompt (same endpoint, no otpcode).
 */
export async function submitMoolreOtp(reference: string, otpcode: string): Promise<PaymentResult> {
  const otp = otpcode.replace(/\s/g, '');
  if (!otp) {
    return { success: false, reference, status: 'invalid', message: 'Please enter the verification code.' };
  }

  const payment = await Payment.findOne({ reference });
  if (!payment) {
    return { success: false, reference, status: 'not_found', message: 'Payment not found' };
  }

  if (payment.status === 'completed') {
    return {
      success: true,
      reference,
      providerRef: payment.providerRef,
      status: 'completed',
      message: 'Payment already completed',
    };
  }
  if (payment.status === 'processing') {
    return {
      success: true,
      reference,
      providerRef: payment.providerRef,
      status: 'processing',
      message: 'Already waiting for you to approve on your phone.',
    };
  }
  if (payment.status !== 'awaiting_otp') {
    return {
      success: false,
      reference,
      status: payment.status,
      message: 'Verification is not required for this payment.',
    };
  }

  if (!isMoolrePaymentConfigured()) {
    payment.status = 'processing';
    await payment.save();
    return {
      success: true,
      reference,
      status: 'processing',
      message: 'Check your phone and approve with your PIN.',
    };
  }

  const meta = (payment.metadata as Record<string, unknown> | undefined) || {};
  const description =
    typeof meta.moolreDescription === 'string' ? meta.moolreDescription : `Payment ${reference}`;

  const url = `${env.MOOLRE_API_URL}${MOOLRE_ENDPOINTS.PAYMENT_COLLECT}`;
  const headers = getMoolrePaymentHeaders();

  try {
    const verifyRes = await axios.post(
      url,
      buildMoolreCollectBody(payment, description, otp),
      { headers, timeout: 30000 }
    );

    const v = verifyRes.data;
    if (!isGatewaySuccess(v)) {
      const msg = v?.message || 'OTP verification failed';
      return { success: false, reference, status: 'awaiting_otp', requiresOtp: true, message: msg };
    }

    if (isOtpRequiredResponse(v)) {
      return {
        success: false,
        reference,
        status: 'awaiting_otp',
        requiresOtp: true,
        message: 'Invalid or expired code. Please try again.',
      };
    }

    if (isPaymentPromptResponse(v)) {
      payment.status = 'processing';
      payment.providerRef = (v as any)?.data?.transactionid?.toString() || payment.providerRef;
      payment.metadata = {
        ...(meta || {}),
        moolreOtpVerifiedAt: new Date().toISOString(),
      };
      await payment.save();

      logger.info(`💳 OTP verified; MoMo prompt sent: ${reference}`);

      return {
        success: true,
        reference,
        providerRef: payment.providerRef,
        status: 'processing',
        requiresOtp: false,
        message: 'Check your phone and enter your Mobile Money PIN to approve the payment.',
      };
    }

    const promptRes = await axios.post(url, buildMoolreCollectBody(payment, description), {
      headers,
      timeout: 30000,
    });

    const p = promptRes.data;
    if (!isGatewaySuccess(p)) {
      payment.failReason = p?.message || 'Could not send payment prompt to your phone';
      payment.status = 'failed';
      payment.failedAt = new Date();
      await payment.save();
      return { success: false, reference, status: 'failed', message: payment.failReason };
    }

    payment.status = 'processing';
    payment.providerRef = (p as any)?.data?.transactionid?.toString() || payment.providerRef;
    payment.metadata = { ...(meta || {}), moolreOtpVerifiedAt: new Date().toISOString() };
    await payment.save();

    logger.info(`💳 MoMo prompt sent after OTP: ${reference}`);

    return {
      success: true,
      reference,
      providerRef: payment.providerRef,
      status: 'processing',
      requiresOtp: false,
      message: 'Check your phone and enter your Mobile Money PIN to approve the payment.',
    };
  } catch (error: any) {
    const errBody = error.response?.data;
    const msg =
      errBody?.message ||
      errBody?.error ||
      (typeof errBody === 'string' ? errBody : null) ||
      error.message ||
      'Request failed';
    const low = String(msg).toLowerCase();
    if (low.includes('otp') || low.includes('invalid') || error.response?.status === 400) {
      return { success: false, reference, status: 'awaiting_otp', requiresOtp: true, message: msg };
    }

    payment.status = 'failed';
    payment.failReason = msg;
    payment.failedAt = new Date();
    await payment.save();
    return { success: false, reference, status: 'failed', message: msg };
  }
}

// ─── Verify Payment Status ─────────────────────────────────

export async function verifyPaymentStatus(reference: string): Promise<PaymentResult> {
  const payment = await Payment.findOne({ reference });
  if (!payment) {
    return { success: false, reference, status: 'not_found', message: 'Payment not found' };
  }

  if (payment.status === 'awaiting_otp') {
    return {
      success: false,
      reference,
      status: 'awaiting_otp',
      requiresOtp: true,
      message: 'Enter the verification code sent to your phone.',
    };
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
    logger.warn('Payment status check error (Moolre 404/Network):', error.message);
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
    logger.error('CRITICAL: Webhook secret not configured — rejecting webhook validation');
    return false; // MUST be false to prevent forged webhooks
  }

  const expected = crypto
    .createHmac('sha256', env.MOOLRE_WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  
  return crypto.timingSafeEqual(sigBuf, expBuf);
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
