import { z } from 'zod';

export const initiatePaymentSchema = z.object({
  amount: z.coerce.number().positive('Amount must be positive'),
  method: z.enum(['moolre', 'cash', 'bank_transfer', 'mobile_money']),
  purpose: z.enum(['rent', 'deposit', 'fine', 'restaurant', 'wifi', 'other']),
  description: z.string().optional().default(''),
  invoiceId: z.string().optional(),
  idempotencyKey: z.string().min(1, 'Idempotency key required'),
});

export const createInvoiceSchema = z.object({
  tenantId: z.string().min(1),
  items: z.array(z.object({
    description: z.string().min(1),
    quantity: z.coerce.number().int().min(1),
    unitPrice: z.coerce.number().min(0),
  })).min(1, 'At least one item required'),
  dueDate: z.string().min(1),
  tax: z.coerce.number().min(0).optional().default(0),
  notes: z.string().optional().default(''),
});

export const recordExpenseSchema = z.object({
  category: z.enum(['utilities', 'maintenance', 'supplies', 'salaries', 'food', 'equipment', 'other']),
  amount: z.coerce.number().positive(),
  description: z.string().min(3).max(500),
  receipt: z.string().optional().default(''),
  date: z.string().optional(),
});

export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type RecordExpenseInput = z.infer<typeof recordExpenseSchema>;
