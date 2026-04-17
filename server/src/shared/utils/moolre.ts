import { env } from '../config/environment.js';

/**
 * Payment & payment-status endpoints only accept X-API-USER + X-API-PUBKEY.
 * Sending X-API-VASKEY (SMS) or a stale X-API-KEY often yields HTTP 401.
 */
export const getMoolrePaymentHeaders = (): Record<string, string> => ({
  'Content-Type': 'application/json',
  Accept: 'application/json',
  'X-API-USER': env.MOOLRE_API_USER.trim(),
  'X-API-PUBKEY': env.MOOLRE_API_PUBKEY.trim(),
});

/**
 * SMS endpoints use the VAS key from Moolre "Getting Started"; optional private key if your account requires it.
 */
export const getMoolreSmsHeaders = (): Record<string, string> => {
  const h: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-API-USER': env.MOOLRE_API_USER.trim(),
    'X-API-PUBKEY': env.MOOLRE_API_PUBKEY.trim(),
  };
  const vas = env.MOOLRE_API_VASKEY.trim();
  if (vas) h['X-API-VASKEY'] = vas;
  const priv = env.MOOLRE_API_KEY.trim();
  if (priv) h['X-API-KEY'] = priv;
  return h;
};

/** @deprecated Prefer getMoolrePaymentHeaders or getMoolreSmsHeaders */
export const getMoolreHeaders = getMoolrePaymentHeaders;

/** SMS / general: international 233… (digits only, no +) */
export function normalizeGhanaMomoPhone(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('233')) return d;
  if (d.startsWith('0') && d.length >= 10) return `233${d.slice(1)}`;
  if (d.length === 9) return `233${d}`;
  return d;
}

/**
 * Moolre payment `payer` field: local format only — start with 0, no country code
 * (API error: "Invalid Phone no., start phone no. with `0` and do not add country code")
 */
export function formatMoolrePayerPhone(raw: string): string {
  const d = raw.replace(/\D/g, '');
  if (d.startsWith('233') && d.length >= 12) return `0${d.slice(3, 12)}`;
  if (d.startsWith('0') && d.length === 10) return d;
  if (d.length === 9) return `0${d}`;
  if (d.startsWith('0')) return d;
  return d.length >= 10 ? d : `0${d}`;
}

/**
 * Common Moolre API Endpoints
 */
export const MOOLRE_ENDPOINTS = {
  PAYMENT_COLLECT: '/open/transact/payment',
  PAYMENT_STATUS: '/open/transact/status',
  /** Legacy hosted-style URL — not documented in Open API; prefer PAYMENT_COLLECT + body */
  PAYMENT_INITIATE_REDIRECT: '/payments/initiate',
  SMS_SEND: '/open/sms/send',
  SMS_QUERY: '/open/sms/query',
};
