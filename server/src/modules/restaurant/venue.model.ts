import mongoose, { Schema, Document } from 'mongoose';

// ─── Venue (CMS Content for Website) ────────────────────────
export interface IVenueHighlight {
  title: string;
  description: string;
  image: string;
}

export interface IVenue extends Document {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  cuisine: string;
  style: string;
  dressCode: string;
  hours: string;
  contact: {
    phone: string;
    email: string;
  };
  images: {
    hero: string;
    gallery: string[];
    featured: string[];
  };
  menuUrl: string;
  reservationLink: string;
  highlights: IVenueHighlight[];
  isActive: boolean;
}

const venueSchema = new Schema<IVenue>({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  tagline: { type: String, default: '' },
  description: { type: String, default: '' },
  cuisine: { type: String, default: '' },
  style: { type: String, default: '' },
  dressCode: { type: String, default: '' },
  hours: { type: String, default: '' },
  contact: {
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
  },
  images: {
    hero: { type: String, default: '' },
    gallery: [{ type: String }],
    featured: [{ type: String }],
  },
  menuUrl: { type: String, default: '' },
  reservationLink: { type: String, default: '' },
  highlights: [{
    title: { type: String, required: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
  }],
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
  toJSON: {
    transform: (_d, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
});

venueSchema.index({ slug: 1 }, { unique: true });
venueSchema.index({ isActive: 1 });

export const Venue = mongoose.model<IVenue>('Venue', venueSchema);

// ─── Reservation ────────────────────────────────────────────
export interface IReservation extends Document {
  venue: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  date: Date;
  time: string;
  guests: number;
  specialRequests: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

const reservationSchema = new Schema<IReservation>({
  venue: { type: Schema.Types.ObjectId, ref: 'Venue', required: true, index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  time: { type: String, required: true },
  guests: { type: Number, required: true, min: 1, max: 20 },
  specialRequests: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
}, {
  timestamps: true,
  toJSON: {
    transform: (_d, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
});

reservationSchema.index({ venue: 1, date: 1 });
reservationSchema.index({ status: 1 });

export const Reservation = mongoose.model<IReservation>('Reservation', reservationSchema);
