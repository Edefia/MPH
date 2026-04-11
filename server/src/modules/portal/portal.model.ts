import mongoose, { Schema, Document } from 'mongoose';

// ─── Notification ────────────────────────────────────────────
export interface INotification extends Document {
  recipient: mongoose.Types.ObjectId;
  type: 'system' | 'payment' | 'maintenance' | 'order' | 'announcement' | 'event';
  title: string;
  message: string;
  isRead: boolean;
  link: string;
  metadata: Record<string, any>;
}

const notificationSchema = new Schema<INotification>({
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['system', 'payment', 'maintenance', 'order', 'announcement', 'event'], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  link: { type: String, default: '' },
  metadata: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);

// ─── Announcement ────────────────────────────────────────────
export interface IAnnouncement extends Document {
  title: string;
  content: string;
  author: mongoose.Types.ObjectId;
  targetRoles: string[];
  isPinned: boolean;
  isActive: boolean;
  expiresAt: Date | null;
}

const announcementSchema = new Schema<IAnnouncement>({
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true },
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  targetRoles: [{ type: String }],
  isPinned: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  expiresAt: { type: Date, default: null },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

announcementSchema.index({ isActive: 1, createdAt: -1 });
announcementSchema.index({ isPinned: -1, createdAt: -1 });

export const Announcement = mongoose.model<IAnnouncement>('Announcement', announcementSchema);

// ─── Event ───────────────────────────────────────────────────
export interface IEvent extends Document {
  title: string;
  description: string;
  date: Date;
  endDate: Date | null;
  location: string;
  organizer: mongoose.Types.ObjectId;
  isPublic: boolean;
  maxAttendees: number;
  attendees: mongoose.Types.ObjectId[];
  image: string;
}

const eventSchema = new Schema<IEvent>({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  date: { type: Date, required: true },
  endDate: { type: Date, default: null },
  location: { type: String, required: true },
  organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  isPublic: { type: Boolean, default: true },
  maxAttendees: { type: Number, default: 0 }, // 0 = unlimited
  attendees: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  image: { type: String, default: '' },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

eventSchema.index({ date: 1 });

export const Event = mongoose.model<IEvent>('Event', eventSchema);
