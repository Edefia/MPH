import { z } from 'zod';

export const createRoomSchema = z.object({
  number: z.string().min(1).max(20).trim(),
  floor: z.coerce.number().int().min(0),
  type: z.enum(['single', 'double', 'dormitory', 'suite']),
  capacity: z.coerce.number().int().min(1).max(50),
  amenities: z.array(z.string()).optional().default([]),
  price: z.coerce.number().min(0),
  description: z.string().optional().default(''),
});

export const updateRoomSchema = createRoomSchema.partial();

export const allocateTenantSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  roomId: z.string().min(1, 'Room ID is required'),
  bedId: z.string().min(1, 'Bed ID is required'),
  expectedCheckOut: z.string().optional(),
  emergencyContact: z.object({
    name: z.string().optional().default(''),
    phone: z.string().optional().default(''),
    relationship: z.string().optional().default(''),
  }).optional(),
  notes: z.string().optional().default(''),
});

export const updateTenantStatusSchema = z.object({
  status: z.enum(['applied', 'approved', 'checked_in', 'active', 'checked_out', 'suspended']),
});

export const createMaintenanceSchema = z.object({
  roomId: z.string().min(1),
  issue: z.string().min(3).max(200).trim(),
  description: z.string().min(10).max(2000),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  images: z.array(z.string()).optional().default([]),
});

export const createComplaintSchema = z.object({
  category: z.enum(['noise', 'cleanliness', 'security', 'facilities', 'staff', 'other']),
  description: z.string().min(10).max(2000),
});

export const createBedSchema = z.object({
  roomId: z.string().min(1),
  label: z.string().min(1).max(20).trim(),
});

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
export type AllocateTenantInput = z.infer<typeof allocateTenantSchema>;
export type CreateMaintenanceInput = z.infer<typeof createMaintenanceSchema>;
export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;
