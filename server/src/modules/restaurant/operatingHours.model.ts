import mongoose, { Schema, Document } from 'mongoose';

export interface ISpecialDate {
  _id?: mongoose.Types.ObjectId;
  date: Date;
  label: string;
  isOpen: boolean;
  openTime?: string;
  closeTime?: string;
}

export interface IWeeklyScheduleDay {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  lastOrderCutoffMinutes: number;
  is24Hours: boolean;
}

export interface ITemporaryPause {
  isActive: boolean;
  resumeAt: Date | null;
  reason: string;
  pausedAt: Date | null;
}

export interface IOperatingHours extends Document {
  restaurantId: mongoose.Types.ObjectId;
  autoCloseEnabled: boolean;
  timezone: string;
  weeklySchedule: IWeeklyScheduleDay[];
  specialDates: ISpecialDate[];
  temporaryPause: ITemporaryPause;
  openingSoonThresholdMinutes: number;
  lastAutoUpdate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const DEFAULT_WEEKLY_SCHEDULE: IWeeklyScheduleDay[] = [
  { day: 'monday', isOpen: true, openTime: '08:00', closeTime: '22:00', lastOrderCutoffMinutes: 15, is24Hours: false },
  { day: 'tuesday', isOpen: true, openTime: '08:00', closeTime: '22:00', lastOrderCutoffMinutes: 15, is24Hours: false },
  { day: 'wednesday', isOpen: true, openTime: '08:00', closeTime: '22:00', lastOrderCutoffMinutes: 15, is24Hours: false },
  { day: 'thursday', isOpen: true, openTime: '08:00', closeTime: '22:00', lastOrderCutoffMinutes: 15, is24Hours: false },
  { day: 'friday', isOpen: true, openTime: '08:00', closeTime: '23:00', lastOrderCutoffMinutes: 15, is24Hours: false },
  { day: 'saturday', isOpen: true, openTime: '08:00', closeTime: '23:00', lastOrderCutoffMinutes: 15, is24Hours: false },
  { day: 'sunday', isOpen: true, openTime: '10:00', closeTime: '21:00', lastOrderCutoffMinutes: 15, is24Hours: false },
];

const specialDateSchema = new Schema<ISpecialDate>({
  date: { type: Date, required: true },
  label: { type: String, required: true },
  isOpen: { type: Boolean, required: true },
  openTime: { type: String },
  closeTime: { type: String },
});

const temporaryPauseSchema = new Schema<ITemporaryPause>({
  isActive: { type: Boolean, default: false },
  resumeAt: { type: Date, default: null },
  reason: { type: String, default: '' },
  pausedAt: { type: Date, default: null },
}, { _id: false });

const weeklyScheduleDaySchema = new Schema<IWeeklyScheduleDay>({
  day: { type: String, enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'], required: true },
  isOpen: { type: Boolean, required: true },
  openTime: { type: String, default: '00:00' },
  closeTime: { type: String, default: '23:59' },
  lastOrderCutoffMinutes: { type: Number, default: 15 },
  is24Hours: { type: Boolean, default: false },
}, { _id: false });

const operatingHoursSchema = new Schema<IOperatingHours>({
  restaurantId: { type: Schema.Types.ObjectId, ref: 'Venue', required: true, unique: true },
  autoCloseEnabled: { type: Boolean, default: true },
  timezone: { type: String, default: 'Africa/Accra' },
  weeklySchedule: {
    type: [weeklyScheduleDaySchema],
    default: () => DEFAULT_WEEKLY_SCHEDULE.map((day) => ({ ...day })),
  },
  specialDates: [specialDateSchema],
  temporaryPause: {
    type: temporaryPauseSchema,
    default: () => ({ isActive: false, resumeAt: null, reason: '', pausedAt: null }),
  },
  openingSoonThresholdMinutes: { type: Number, default: 30 },
  lastAutoUpdate: { type: Date },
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

export const OperatingHours = mongoose.model<IOperatingHours>('OperatingHours', operatingHoursSchema);
