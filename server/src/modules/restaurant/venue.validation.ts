import { z } from 'zod';

export const createVenueSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
  tagline: z.string().max(300).optional(),
  description: z.string().max(3000).optional(),
  cuisine: z.string().max(100).optional(),
  style: z.string().max(100).optional(),
  dressCode: z.string().max(100).optional(),
  hours: z.string().max(200).optional(),
  contact: z.object({
    phone: z.string().max(30).optional(),
    email: z.string().email().optional(),
  }).optional(),
  images: z.object({
    hero: z.string().url().optional(),
    gallery: z.array(z.string().url()).optional(),
    featured: z.array(z.string().url()).optional(),
  }).optional(),
  menuUrl: z.string().optional(),
  reservationLink: z.string().optional(),
  highlights: z.array(z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    image: z.string().optional(),
  })).optional(),
  isActive: z.boolean().optional(),
});

export type CreateVenueInput = z.infer<typeof createVenueSchema>;

export const createReservationSchema = z.object({
  venue: z.string().min(1),
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(5).max(30),
  date: z.string().min(1),
  time: z.string().min(1),
  guests: z.number().int().min(1).max(20),
  specialRequests: z.string().max(500).optional(),
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>;
