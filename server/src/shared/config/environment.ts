import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  /** Public restaurant site (SMS review links). Falls back to CLIENT_URL. */
  RESTAURANT_URL: z.string().url().optional(),
  PORTAL_URL: z.string().url().optional(),

  // MongoDB
  MONGODB_URI: z.string().min(1, 'MongoDB URI is required'),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT access secret must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT refresh secret must be at least 16 characters'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // Encryption
  ENCRYPTION_KEY: z.string().min(32, 'Encryption key must be at least 32 characters'),

  // Resend
  RESEND_API_KEY: z.string().default(''),
  EMAIL_FROM: z.string().default('Metro Plus <noreply@metroplushostel.com>'),

  // Moolre
  MOOLRE_API_URL: z.string().default('https://api.moolre.com'),
  MOOLRE_API_USER: z.string().default(''),
  MOOLRE_API_KEY: z.string().default(''),
  MOOLRE_API_PUBKEY: z.string().default(''),
  MOOLRE_API_VASKEY: z.string().default(''),
  MOOLRE_WEBHOOK_SECRET: z.string().default(''),
  MOOLRE_ACCOUNT_NUMBER: z.string().default(''),
  SMS_SENDER_ID: z.string().default('MetroPlus'),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),

  // Default notification phones (overridable via admin settings)
  KITCHEN_PHONE: z.string().default(''),
  ADMIN_PHONE: z.string().default(''),
  /** Comma-separated emails for new restaurant order alerts (kitchen/admin) */
  STAFF_ORDER_EMAILS: z.string().default(''),

  // CORS — comma-separated production origins (e.g., https://restaurant.yourdomain.com,https://yourdomain.com)
  ALLOWED_ORIGINS: z.string().default(''),

  // Omada
  OMADA_CONTROLLER_URL: z.string().default('https://192.168.1.1'),
  OMADA_CONTROLLER_PORT: z.coerce.number().default(8043),
  OMADA_OPERATOR_USER: z.string().default(''),
  OMADA_OPERATOR_PASS: z.string().default(''),
  OMADA_SITE_ID: z.string().default('Default'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = z.infer<typeof envSchema>;
