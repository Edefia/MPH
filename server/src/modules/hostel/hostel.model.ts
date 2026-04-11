import mongoose, { Schema, Document } from 'mongoose';
import { RoomStatus, BedStatus, TenantStatus, MaintenanceStatus, Priority } from '../../shared/config/constants.js';

// ─── Room ────────────────────────────────────────────────────
export interface IRoom extends Document {
  number: string;
  floor: number;
  type: 'single' | 'double' | 'dormitory' | 'suite';
  capacity: number;
  amenities: string[];
  price: number;
  status: RoomStatus;
  description: string;
  images: string[];
  isDeleted: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const roomSchema = new Schema<IRoom>({
  number: { type: String, required: true, unique: true, trim: true },
  floor: { type: Number, required: true, min: 0 },
  type: { type: String, enum: ['single', 'double', 'dormitory', 'suite'], required: true },
  capacity: { type: Number, required: true, min: 1 },
  amenities: [{ type: String }],
  price: { type: Number, required: true, min: 0 },
  status: { type: String, enum: Object.values(RoomStatus), default: RoomStatus.AVAILABLE },
  description: { type: String, default: '' },
  images: [{ type: String }],
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

roomSchema.index({ number: 1 }, { unique: true });
roomSchema.index({ status: 1 });
roomSchema.index({ floor: 1 });
roomSchema.index({ isDeleted: 1 });

export const Room = mongoose.model<IRoom>('Room', roomSchema);

// ─── Bed ─────────────────────────────────────────────────────
export interface IBed extends Document {
  room: mongoose.Types.ObjectId;
  label: string;
  status: BedStatus;
  tenant: mongoose.Types.ObjectId | null;
  isDeleted: boolean;
}

const bedSchema = new Schema<IBed>({
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
  label: { type: String, required: true, trim: true },
  status: { type: String, enum: Object.values(BedStatus), default: BedStatus.AVAILABLE },
  tenant: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

bedSchema.index({ room: 1, label: 1 }, { unique: true });
bedSchema.index({ status: 1 });

export const Bed = mongoose.model<IBed>('Bed', bedSchema);

// ─── Tenant Record ───────────────────────────────────────────
export interface ITenantRecord extends Document {
  user: mongoose.Types.ObjectId;
  room: mongoose.Types.ObjectId;
  bed: mongoose.Types.ObjectId;
  status: TenantStatus;
  checkInDate: Date | null;
  checkOutDate: Date | null;
  expectedCheckOut: Date | null;
  emergencyContact: { name: string; phone: string; relationship: string };
  notes: string;
  isDeleted: boolean;
  deletedAt: Date | null;
}

const tenantRecordSchema = new Schema<ITenantRecord>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  bed: { type: Schema.Types.ObjectId, ref: 'Bed', required: true },
  status: { type: String, enum: Object.values(TenantStatus), default: TenantStatus.APPLIED },
  checkInDate: { type: Date, default: null },
  checkOutDate: { type: Date, default: null },
  expectedCheckOut: { type: Date, default: null },
  emergencyContact: {
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    relationship: { type: String, default: '' },
  },
  notes: { type: String, default: '' },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

tenantRecordSchema.index({ user: 1, status: 1 });
tenantRecordSchema.index({ room: 1, bed: 1, status: 1 });

export const TenantRecord = mongoose.model<ITenantRecord>('TenantRecord', tenantRecordSchema);

// ─── Allocation ──────────────────────────────────────────────
export interface IAllocation extends Document {
  tenant: mongoose.Types.ObjectId;
  room: mongoose.Types.ObjectId;
  bed: mongoose.Types.ObjectId;
  startDate: Date;
  endDate: Date | null;
  status: 'active' | 'ended' | 'cancelled';
  allocatedBy: mongoose.Types.ObjectId;
}

const allocationSchema = new Schema<IAllocation>({
  tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  bed: { type: Schema.Types.ObjectId, ref: 'Bed', required: true },
  startDate: { type: Date, required: true, default: Date.now },
  endDate: { type: Date, default: null },
  status: { type: String, enum: ['active', 'ended', 'cancelled'], default: 'active' },
  allocatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

allocationSchema.index({ room: 1, bed: 1, status: 1 });
allocationSchema.index({ tenant: 1, status: 1 });

export const Allocation = mongoose.model<IAllocation>('Allocation', allocationSchema);

// ─── Maintenance Request ─────────────────────────────────────
export interface IMaintenanceRequest extends Document {
  room: mongoose.Types.ObjectId;
  tenant: mongoose.Types.ObjectId;
  issue: string;
  description: string;
  priority: Priority;
  status: MaintenanceStatus;
  assignedTo: mongoose.Types.ObjectId | null;
  resolution: string;
  images: string[];
}

const maintenanceSchema = new Schema<IMaintenanceRequest>({
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  issue: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  priority: { type: String, enum: Object.values(Priority), default: Priority.MEDIUM },
  status: { type: String, enum: Object.values(MaintenanceStatus), default: MaintenanceStatus.OPEN },
  assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  resolution: { type: String, default: '' },
  images: [{ type: String }],
}, { timestamps: true });

maintenanceSchema.index({ room: 1, status: 1 });
maintenanceSchema.index({ tenant: 1 });
maintenanceSchema.index({ status: 1, priority: 1 });

export const MaintenanceRequest = mongoose.model<IMaintenanceRequest>('MaintenanceRequest', maintenanceSchema);

// ─── Complaint ───────────────────────────────────────────────
export interface IComplaint extends Document {
  tenant: mongoose.Types.ObjectId;
  category: 'noise' | 'cleanliness' | 'security' | 'facilities' | 'staff' | 'other';
  description: string;
  status: 'open' | 'investigating' | 'resolved' | 'dismissed';
  resolution: string;
  resolvedBy: mongoose.Types.ObjectId | null;
}

const complaintSchema = new Schema<IComplaint>({
  tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  category: { type: String, enum: ['noise', 'cleanliness', 'security', 'facilities', 'staff', 'other'], required: true },
  description: { type: String, required: true },
  status: { type: String, enum: ['open', 'investigating', 'resolved', 'dismissed'], default: 'open' },
  resolution: { type: String, default: '' },
  resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

complaintSchema.index({ status: 1 });

export const Complaint = mongoose.model<IComplaint>('Complaint', complaintSchema);
