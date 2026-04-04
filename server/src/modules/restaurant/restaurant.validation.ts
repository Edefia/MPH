import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().min(1).max(100).trim(),
  description: z.string().optional().default(''),
  image: z.string().optional().default(''),
  sortOrder: z.coerce.number().int().optional().default(0),
});

export const createMenuItemSchema = z.object({
  name: z.string().min(1).max(200).trim(),
  categoryId: z.string().min(1),
  description: z.string().optional().default(''),
  price: z.coerce.number().positive(),
  image: z.string().optional().default(''),
  preparationTime: z.coerce.number().int().min(1).optional().default(15),
  tags: z.array(z.string()).optional().default([]),
});

export const updateMenuItemSchema = createMenuItemSchema.partial();

export const createOrderSchema = z.object({
  items: z.array(z.object({
    menuItemId: z.string().min(1),
    quantity: z.coerce.number().int().min(1).max(50),
    notes: z.string().optional().default(''),
  })).min(1, 'At least one item required'),
  orderType: z.enum(['dine_in', 'takeaway', 'room_delivery']).optional().default('dine_in'),
  deliveryRoom: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  paymentMethod: z.enum(['cash', 'mobile_money', 'wallet', 'moolre']).optional().default('cash'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['confirmed', 'preparing', 'ready', 'delivered', 'cancelled']),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
