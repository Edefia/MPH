import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().min(1).max(100).trim(),
  description: z.string().optional().default(''),
  image: z.string().optional().default(''),
  icon: z.string().optional().default(''),
  sortOrder: z.coerce.number().int().optional().default(0),
});

export const createMenuItemSchema = z.object({
  name: z.string().min(1).max(200).trim(),
  categoryId: z.string().min(1),
  description: z.string().optional().default(''),
  price: z.coerce.number().positive(),
  image: z.string().optional().default(''),
  imagePublicId: z.string().optional().default(''),
  preparationTime: z.coerce.number().int().min(1).optional().default(15),
  spiceLevel: z.coerce.number().int().min(0).max(5).optional().default(0),
  discountPercent: z.coerce.number().min(0).max(100).optional().default(0),
  allergens: z.array(z.string()).optional().default([]),
  tags: z.array(z.string()).optional().default([]),
  addons: z.array(z.object({ name: z.string().trim(), price: z.coerce.number().min(0) })).optional().default([]),
  variants: z.array(z.object({ name: z.string().trim(), price: z.coerce.number().min(0) })).optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isPopular: z.boolean().optional().default(false),
});

export const updateMenuItemSchema = createMenuItemSchema.partial();

// ─── Guest Order (No Auth Required) ─────────────────────────

/** Reusable variant / addon sub-schemas (client sends name only; server looks up price from DB) */
const selectedVariantSchema = z.object({
  name: z.string().min(1).trim(),
  price: z.number().optional(), // accepted but never trusted — DB price wins
}).optional();

const selectedAddonSchema = z.object({
  name: z.string().min(1).trim(),
  price: z.number().optional(), // accepted but never trusted — DB price wins
});

export const guestOrderSchema = z.object({
  guestName: z.string().min(2).max(100).trim(),
  guestPhone: z.string().min(10).max(15).trim(),
  guestEmail: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().email().optional(),
  ).transform((val) => val ?? ''),
  items: z.array(z.object({
    menuItemId: z.string().min(1),
    quantity: z.coerce.number().int().min(1).max(50),
    notes: z.string().optional().default(''),
    selectedVariant: selectedVariantSchema,
    selectedAddons: z.array(selectedAddonSchema).optional().default([]),
  })).min(1, 'At least one item required').max(50, 'Cannot exceed 50 distinct items per order'),
  orderType: z.enum(['dine_in', 'takeaway', 'delivery']).optional().default('dine_in'),
  deliveryRoom: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  paymentMethod: z.enum(['cash', 'mobile_money', 'moolre']).optional().default('moolre'),
  promotionCode: z.string().optional(),
});

export type GuestOrderInput = z.infer<typeof guestOrderSchema>;

/** Mobile Money: payment is taken before the order document exists (kitchen notified only after money clears). */
export const moolreGuestCheckoutSchema = guestOrderSchema
  .omit({ paymentMethod: true })
  .extend({
    paymentMethod: z.literal('moolre'),
    phoneNumber: z.string().min(10).max(15).trim(),
    network: z.enum(['mtn', 'telecel', 'at']),
  });

export type MoolreGuestCheckoutInput = z.infer<typeof moolreGuestCheckoutSchema>;

// ─── Authenticated Order ────────────────────────────────────

export const createOrderSchema = z.object({
  items: z.array(z.object({
    menuItemId: z.string().min(1),
    quantity: z.coerce.number().int().min(1).max(50),
    notes: z.string().optional().default(''),
    selectedVariant: selectedVariantSchema,
    selectedAddons: z.array(selectedAddonSchema).optional().default([]),
  })).min(1, 'At least one item required').max(50, 'Cannot exceed 50 distinct items per order'),
  orderType: z.enum(['dine_in', 'takeaway', 'delivery']).optional().default('dine_in'),
  deliveryRoom: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  paymentMethod: z.enum(['cash', 'mobile_money', 'moolre']).optional().default('moolre'),
  promotionCode: z.string().optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

// ─── Payment Initiation ─────────────────────────────────────

export const initiatePaymentSchema = z.object({
  phoneNumber: z.string().min(10).max(15).trim(),
  network: z.enum(['mtn', 'telecel', 'at']),
});

export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;

export const submitPaymentOtpSchema = z.object({
  otp: z.string().min(4).max(12).trim(),
});

export type SubmitPaymentOtpInput = z.infer<typeof submitPaymentOtpSchema>;

// ─── Order Status Update ────────────────────────────────────

export const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled']),
});

// ─── Track Order ────────────────────────────────────────────

export const trackOrderSchema = z.object({
  orderNumber: z.string().min(1),
  phone: z.string().min(10).max(15),
});
