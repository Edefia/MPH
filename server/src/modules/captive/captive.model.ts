import mongoose, { Schema, Document } from 'mongoose';

// ─── Captive User (Lightweight — Phone Only) ─────────────────
export interface ICaptiveUser extends Document {
  phone: string;
  createdAt: Date;
  updatedAt: Date;
}

const captiveUserSchema = new Schema<ICaptiveUser>({
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    unique: true,
    trim: true,
    index: true,
  },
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

export const CaptiveUser = mongoose.model<ICaptiveUser>('CaptiveUser', captiveUserSchema);

// ─── WiFi Plan ───────────────────────────────────────────────
export interface IWifiPlan extends Document {
  name: string;
  tier: 'basic' | 'standard' | 'premium';
  duration: number; // hours
  price: number;
  deviceLimit: number;
  description: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const wifiPlanSchema = new Schema<IWifiPlan>({
  name: { type: String, required: true, trim: true },
  tier: { type: String, enum: ['basic', 'standard', 'premium'], required: true },
  duration: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
  deviceLimit: { type: Number, default: 2, min: 1 },
  description: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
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

wifiPlanSchema.index({ isActive: 1, sortOrder: 1 });

export const WifiPlan = mongoose.model<IWifiPlan>('WifiPlan', wifiPlanSchema);

// ─── WiFi Voucher ────────────────────────────────────────────
export interface IWifiVoucher extends Document {
  code: string;
  phone: string;
  planId: mongoose.Types.ObjectId;
  duration: number; // hours (copied from plan at generation)
  tier: 'basic' | 'standard' | 'premium';
  price: number;
  status: 'unused' | 'active' | 'expired' | 'revoked';
  activatedAt: Date | null;
  expiresAt: Date | null;
  generatedBy: string; // admin userId or 'system'
  createdAt: Date;
  updatedAt: Date;
}

const voucherSchema = new Schema<IWifiVoucher>({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true },
  phone: { type: String, default: '', trim: true },
  planId: { type: Schema.Types.ObjectId, ref: 'WifiPlan', required: true },
  duration: { type: Number, required: true, min: 1 },
  tier: { type: String, enum: ['basic', 'standard', 'premium'], default: 'basic' },
  price: { type: Number, default: 0 },
  status: { type: String, enum: ['unused', 'active', 'expired', 'revoked'], default: 'unused' },
  activatedAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  generatedBy: { type: String, required: true },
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

voucherSchema.index({ code: 1 }, { unique: true });
voucherSchema.index({ status: 1 });
voucherSchema.index({ phone: 1 });
voucherSchema.index({ planId: 1 });

export const WifiVoucher = mongoose.model<IWifiVoucher>('WifiVoucher', voucherSchema);

// ─── WiFi Subscription ──────────────────────────────────────
export interface IWifiSubscription extends Document {
  phone: string;
  planId: mongoose.Types.ObjectId;
  voucherId: mongoose.Types.ObjectId;
  startTime: Date;
  endTime: Date;
  status: 'active' | 'expired' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<IWifiSubscription>({
  phone: { type: String, required: true, trim: true },
  planId: { type: Schema.Types.ObjectId, ref: 'WifiPlan', required: true },
  voucherId: { type: Schema.Types.ObjectId, ref: 'WifiVoucher', required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  status: { type: String, enum: ['active', 'expired', 'cancelled'], default: 'active' },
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

subscriptionSchema.index({ phone: 1, status: 1 });
subscriptionSchema.index({ endTime: 1 });
subscriptionSchema.index({ voucherId: 1 });

export const WifiSubscription = mongoose.model<IWifiSubscription>('WifiSubscription', subscriptionSchema);

// ─── WiFi Device ─────────────────────────────────────────────
export interface IWifiDevice extends Document {
  macAddress: string;
  phone: string;
  deviceName: string;
  isActive: boolean;
  isBlocked: boolean;
  lastSeen: Date;
  createdAt: Date;
  updatedAt: Date;
}

const wifiDeviceSchema = new Schema<IWifiDevice>({
  macAddress: { type: String, required: true, uppercase: true, trim: true },
  phone: { type: String, default: '', trim: true },
  deviceName: { type: String, default: 'Unknown Device' },
  isActive: { type: Boolean, default: true },
  isBlocked: { type: Boolean, default: false },
  lastSeen: { type: Date, default: Date.now },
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

wifiDeviceSchema.index({ macAddress: 1 }, { unique: true });
wifiDeviceSchema.index({ phone: 1 });
wifiDeviceSchema.index({ isActive: 1 });

export const WifiDevice = mongoose.model<IWifiDevice>('WifiDevice', wifiDeviceSchema);

// ─── WiFi Session ────────────────────────────────────────────
export interface IWifiSession extends Document {
  phone: string;
  macAddress: string;
  apMac: string;
  ssidName: string;
  subscriptionId: mongoose.Types.ObjectId;
  loginTime: Date;
  expiresAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const wifiSessionSchema = new Schema<IWifiSession>({
  phone: { type: String, required: true, trim: true },
  macAddress: { type: String, required: true, uppercase: true, trim: true },
  apMac: { type: String, default: '', trim: true },
  ssidName: { type: String, default: '', trim: true },
  subscriptionId: { type: Schema.Types.ObjectId, ref: 'WifiSubscription', required: true },
  loginTime: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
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

wifiSessionSchema.index({ phone: 1, isActive: 1 });
wifiSessionSchema.index({ macAddress: 1, isActive: 1 });
wifiSessionSchema.index({ expiresAt: 1 });
wifiSessionSchema.index({ subscriptionId: 1 });

export const WifiSession = mongoose.model<IWifiSession>('WifiSession', wifiSessionSchema);
