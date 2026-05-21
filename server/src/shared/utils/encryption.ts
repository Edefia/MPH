import CryptoJS from 'crypto-js';
import { env } from '../config/environment.js';
import crypto from 'crypto';
import { logger } from './logger.js';

const ALGORITHM = 'aes-256-gcm';
const KEY = crypto.createHash('sha256').update(env.ENCRYPTION_KEY).digest();

/**
 * AES-256-GCM encryption for sensitive data at rest
 */
export const encrypt = (text: string): string => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
};

export const decrypt = (ciphertext: string): string => {
  try {
    const parts = ciphertext.split(':');
    if (parts.length === 3) {
      const iv = Buffer.from(parts[0], 'hex');
      const authTag = Buffer.from(parts[1], 'hex');
      const encryptedText = parts[2];
      
      const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
      decipher.setAuthTag(authTag);
      let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    }
    // Fallback for old CryptoJS encrypted strings
    const bytes = CryptoJS.AES.decrypt(ciphertext, env.ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (err) {
    logger.error('Decryption failed', err);
    return '';
  }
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
  const random = crypto.randomBytes(6).toString('hex').toUpperCase(); // 6 bytes = 12 hex chars (higher entropy)
  return `${prefix}-${random}`;
};

/**
 * Escape special characters in a string for use in a regular expression
 */
export const escapeRegex = (string: string): string => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
