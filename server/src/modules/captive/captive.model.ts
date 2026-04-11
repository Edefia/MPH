import mongoose, { Schema, Document } from 'mongoose';

// ─── WiFi Voucher ────────────────────────────────────────────
export interface IWifiVoucher extends Document {
  code: string;
  tenant: mongoose.Types.ObjectId | null;
  duration: number; // hours
  bandwidth: string; // e.g., '10Mbps', '50Mbps'
  plan: 'basic' | 'standard' | 'premium';
  price: number;
  status: 'unused' | 'active' | 'expired' | 'revoked';
  activatedAt: Date | null;
  expiresAt: Date | null;
  macAddress: string;
  generatedBy: mongoose.Types.ObjectId;
}

const voucherSchema = new Schema<IWifiVoucher>({
  code: { type: String, required: true, unique: true, trim: true },
  tenant: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  duration: { type: Number, required: true, min: 1 },
  bandwidth: { type: String, default: '10Mbps' },
  plan: { type: String, enum: ['basic', 'standard', 'premium'], default: 'basic' },
  price: { type: Number, default: 0 },
  status: { type: String, enum: ['unused', 'active', 'expired', 'revoked'], default: 'unused' },
  activatedAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  macAddress: { type: String, default: '' },
  generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

voucherSchema.index({ code: 1 }, { unique: true });
voucherSchema.index({ status: 1 });
voucherSchema.index({ tenant: 1 });

export const WifiVoucher = mongoose.model<IWifiVoucher>('WifiVoucher', voucherSchema);

// ─── WiFi Device ─────────────────────────────────────────────
export interface IWifiDevice extends Document {
  macAddress: string;
  tenant: mongoose.Types.ObjectId | null;
  deviceName: string;
  isBlocked: boolean;
  lastSeen: Date;
  dataUsage: number; // MB
}

const wifiDeviceSchema = new Schema<IWifiDevice>({
  macAddress: { type: String, required: true, unique: true },
  tenant: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  deviceName: { type: String, default: 'Unknown Device' },
  isBlocked: { type: Boolean, default: false },
  lastSeen: { type: Date, default: Date.now },
  dataUsage: { type: Number, default: 0 },
}, { timestamps: true });

wifiDeviceSchema.index({ macAddress: 1 }, { unique: true });
wifiDeviceSchema.index({ tenant: 1 });

export const WifiDevice = mongoose.model<IWifiDevice>('WifiDevice', wifiDeviceSchema);

// ─── WiFi Plan ───────────────────────────────────────────────
export interface IWifiPlan extends Document {
  name: string;
  plan: 'basic' | 'standard' | 'premium';
  duration: number;
  bandwidth: string;
  price: number;
  description: string;
  isActive: boolean;
}

const wifiPlanSchema = new Schema<IWifiPlan>({
  name: { type: String, required: true },
  plan: { type: String, enum: ['basic', 'standard', 'premium'], required: true },
  duration: { type: Number, required: true },
  bandwidth: { type: String, required: true },
  price: { type: Number, required: true },
  description: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

export const WifiPlan = mongoose.model<IWifiPlan>('WifiPlan', wifiPlanSchema);
