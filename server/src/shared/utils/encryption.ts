import CryptoJS from 'crypto-js';
import { env } from '../config/environment.js';
import crypto from 'crypto';

/**
 * AES-256 encryption for sensitive data at rest
 */
export const encrypt = (text: string): string => {
  return CryptoJS.AES.encrypt(text, env.ENCRYPTION_KEY).toString();
};

export const decrypt = (ciphertext: string): string => {
  const bytes = CryptoJS.AES.decrypt(ciphertext, env.ENCRYPTION_KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
};

/**
 * Generate a cryptographically secure random token
 */
export const generateToken = (bytes: number = 40): string => {
  return crypto.randomBytes(bytes).toString('hex');
};

/**
 * Generate a short reference code (for invoices, transactions, etc.)
 */
export const generateRefCode = (prefix: string = 'MPH'): string => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

/**
 * Hash a value using SHA-256 (for idempotency keys, etc.)
 */
export const hashSHA256 = (input: string): string => {
  return crypto.createHash('sha256').update(input).digest('hex');
};

/**
 * Mask sensitive data for logging (e.g., email: j***@gmail.com)
 */
export const maskEmail = (email: string): string => {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const masked = local.charAt(0) + '***';
  return `${masked}@${domain}`;
};

export const maskPhone = (phone: string): string => {
  if (phone.length < 4) return '***';
  return '***' + phone.slice(-4);
};
