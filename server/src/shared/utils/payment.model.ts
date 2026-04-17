import mongoose, { Schema, Document } from 'mongoose';

// ─── Payment Transaction Log ────────────────────────────────
export interface IPayment extends Document {
  reference: string;
  amount: number;
  currency: string;
  provider: 'moolre';
  providerRef: string;
  status: 'pending' | 'awaiting_otp' | 'processing' | 'completed' | 'failed' | 'refunded';
  module: 'restaurant' | 'hostel' | 'wifi' | 'other';
  moduleRef: string; // ObjectId of source (orderId, invoiceId, etc.)
  phoneNumber: string;
  network: string;
  paidBy: mongoose.Types.ObjectId | null;
  guestName: string;
  guestEmail: string;
  metadata: Record<string, any>;
  idempotencyKey: string;
  webhookData: Record<string, any>;
  completedAt: Date | null;
  failedAt: Date | null;
  failReason: string;
}

const paymentSchema = new Schema<IPayment>({
  reference: { type: String, required: true, unique: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'GHS' },
  provider: { type: String, enum: ['moolre'], default: 'moolre' },
  providerRef: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'awaiting_otp', 'processing', 'completed', 'failed', 'refunded'],
    default: 'pending',
    index: true,
  },
  module: {
    type: String,
    enum: ['restaurant', 'hostel', 'wifi', 'other'],
    required: true,
  },
  moduleRef: { type: String, default: '' },
  phoneNumber: { type: String, required: true },
  network: { type: String, default: '' },
  paidBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  guestName: { type: String, default: '' },
  guestEmail: { type: String, default: '' },
  metadata: { type: Schema.Types.Mixed, default: {} },
  idempotencyKey: { type: String, unique: true, sparse: true },
  webhookData: { type: Schema.Types.Mixed, default: {} },
  completedAt: { type: Date, default: null },
  failedAt: { type: Date, default: null },
  failReason: { type: String, default: '' },
}, {
  timestamps: true,
  toJSON: {
    transform: (_d, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      // Never expose webhook data or idempotency key to clients
      delete ret.webhookData;
      delete ret.idempotencyKey;
      return ret;
    },
  },
});


paymentSchema.index({ module: 1, moduleRef: 1 });
paymentSchema.index({ phoneNumber: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });

export const Payment = mongoose.models.PaymentLog || mongoose.model<IPayment>('PaymentLog', paymentSchema);
