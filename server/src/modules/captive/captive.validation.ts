import { z } from 'zod';

// ─── Phone Validation ────────────────────────────────────────
const phoneRegex = /^(\+?233|0)[2-9]\d{8}$/;

const phoneSchema = z.string()
  .trim()
  .min(10, 'Phone number must be at least 10 digits')
  .max(15, 'Phone number too long')
  .regex(phoneRegex, 'Invalid Ghana phone number format');

// ─── MAC Address Validation ──────────────────────────────────
const macSchema = z.string()
  .trim()
  .toUpperCase()
  .regex(/^([0-9A-F]{2}[:\-]){5}[0-9A-F]{2}$/, 'Invalid MAC address format');

// ─── Captive Portal Login ────────────────────────────────────
export const portalLoginSchema = z.object({
  phone: phoneSchema,
  code: z.string().trim().min(4, 'Voucher code is required').max(20),
  clientMac: macSchema,
  apMac: z.string().trim().default(''),
  ssidName: z.string().trim().default(''),
  radioId: z.string().optional(),
  site: z.string().optional(),
});

// ─── Captive Portal Validate (from Omada controller) ─────────
export const portalValidateSchema = z.object({
  clientMac: macSchema,
});

// ─── Captive Portal Logout ───────────────────────────────────
export const portalLogoutSchema = z.object({
  phone: phoneSchema,
  clientMac: macSchema,
});

// ─── Purchase Plan ───────────────────────────────────────────
export const purchasePlanSchema = z.object({
  phone: phoneSchema,
  planId: z.string().trim().min(1, 'Plan ID is required'),
  network: z.enum(['mtn', 'telecel', 'at']),
});

// ─── Activate Voucher ────────────────────────────────────────
export const activateVoucherSchema = z.object({
  code: z.string().trim().min(4, 'Voucher code is required').max(20).toUpperCase(),
  phone: phoneSchema,
});

// ─── Admin: Create Plan ──────────────────────────────────────
export const createPlanSchema = z.object({
  name: z.string().trim().min(2, 'Plan name required').max(60),
  tier: z.enum(['basic', 'standard', 'premium']),
  duration: z.number().min(1, 'Duration must be at least 1 hour'),
  price: z.number().min(0, 'Price cannot be negative'),
  deviceLimit: z.number().min(1).max(20).default(2),
  description: z.string().trim().max(200).default(''),
  isActive: z.boolean().default(true),
  sortOrder: z.number().default(0),
});

// ─── Admin: Update Plan ──────────────────────────────────────
export const updatePlanSchema = createPlanSchema.partial();

// ─── Admin: Generate Vouchers ────────────────────────────────
export const generateVouchersSchema = z.object({
  count: z.number().min(1, 'At least 1 voucher').max(100, 'Max 100 vouchers at once'),
  planId: z.string().trim().min(1, 'Plan ID is required'),
});

// ─── Type Exports ────────────────────────────────────────────
export type PortalLoginInput = z.infer<typeof portalLoginSchema>;
export type PortalValidateInput = z.infer<typeof portalValidateSchema>;
export type PortalLogoutInput = z.infer<typeof portalLogoutSchema>;
export type PurchasePlanInput = z.infer<typeof purchasePlanSchema>;
export type ActivateVoucherInput = z.infer<typeof activateVoucherSchema>;
export type CreatePlanInput = z.infer<typeof createPlanSchema>;
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>;
export type GenerateVouchersInput = z.infer<typeof generateVouchersSchema>;
