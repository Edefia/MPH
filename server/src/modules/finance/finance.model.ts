import mongoose, { Schema, Document } from 'mongoose';
import { PaymentStatus } from '../../shared/config/constants.js';

// ─── Transaction (Immutable Ledger) ──────────────────────────
export interface ITransaction extends Document {
  type: 'payment' | 'refund' | 'expense' | 'deposit' | 'withdrawal';
  amount: number;
  currency: string;
  reference: string;
  idempotencyKey: string;
  description: string;
  metadata: Record<string, any>;
  userId: mongoose.Types.ObjectId | null;
  createdAt: Date;
}

const transactionSchema = new Schema<ITransaction>({
  type: { type: String, enum: ['payment', 'refund', 'expense', 'deposit', 'withdrawal'], required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'GHS' },
  reference: { type: String, required: true, unique: true },
  idempotencyKey: { type: String, required: true, unique: true },
  description: { type: String, default: '' },
  metadata: { type: Schema.Types.Mixed, default: {} },
  userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
}, {
  timestamps: true,
  // IMMUTABLE — no updates allowed on transactions
  strict: true,
  toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } },
});

transactionSchema.index({ reference: 1 }, { unique: true });
transactionSchema.index({ idempotencyKey: 1 }, { unique: true });
transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ type: 1, createdAt: -1 });
transactionSchema.index({ createdAt: -1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);

// ─── Payment ─────────────────────────────────────────────────
export interface IPayment extends Document {
  tenant: mongoose.Types.ObjectId;
  invoice: mongoose.Types.ObjectId | null;
  amount: number;
  currency: string;
  method: 'moolre' | 'cash' | 'bank_transfer' | 'mobile_money';
  gatewayRef: string;
  internalRef: string;
  status: PaymentStatus;
  purpose: 'rent' | 'deposit' | 'fine' | 'restaurant' | 'wifi' | 'other';
  description: string;
  verifiedAt: Date | null;
  metadata: Record<string, any>;
}

const paymentSchema = new Schema<IPayment>({
  tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  invoice: { type: Schema.Types.ObjectId, ref: 'Invoice', default: null },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'GHS' },
  method: { type: String, enum: ['moolre', 'cash', 'bank_transfer', 'mobile_money'], required: true },
  gatewayRef: { type: String, default: '' },
  internalRef: { type: String, required: true, unique: true },
  status: { type: String, enum: Object.values(PaymentStatus), default: PaymentStatus.PENDING },
  purpose: { type: String, enum: ['rent', 'deposit', 'fine', 'restaurant', 'wifi', 'other'], required: true },
  description: { type: String, default: '' },
  verifiedAt: { type: Date, default: null },
  metadata: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ internalRef: 1 }, { unique: true });

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);

// ─── Invoice ─────────────────────────────────────────────────
export interface IInvoice extends Document {
  tenant: mongoose.Types.ObjectId;
  invoiceNumber: string;
  items: { description: string; quantity: number; unitPrice: number; total: number }[];
  subtotal: number;
  tax: number;
  total: number;
  dueDate: Date;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  paidAt: Date | null;
  notes: string;
}

const invoiceSchema = new Schema<IInvoice>({
  tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  invoiceNumber: { type: String, required: true, unique: true },
  items: [{
    description: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true },
  }],
  subtotal: { type: Number, required: true },
  tax: { type: Number, default: 0 },
  total: { type: Number, required: true },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ['draft', 'sent', 'paid', 'overdue', 'cancelled'], default: 'draft' },
  paidAt: { type: Date, default: null },
  notes: { type: String, default: '' },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

invoiceSchema.index({ invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ status: 1, dueDate: 1 });

export const Invoice = mongoose.model<IInvoice>('Invoice', invoiceSchema);

// ─── Expense ─────────────────────────────────────────────────
export interface IExpense extends Document {
  category: 'utilities' | 'maintenance' | 'supplies' | 'salaries' | 'food' | 'equipment' | 'other';
  amount: number;
  description: string;
  receipt: string;
  approvedBy: mongoose.Types.ObjectId | null;
  recordedBy: mongoose.Types.ObjectId;
  date: Date;
}

const expenseSchema = new Schema<IExpense>({
  category: { type: String, enum: ['utilities', 'maintenance', 'supplies', 'salaries', 'food', 'equipment', 'other'], required: true },
  amount: { type: Number, required: true, min: 0 },
  description: { type: String, required: true },
  receipt: { type: String, default: '' },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, default: Date.now },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

expenseSchema.index({ category: 1, date: -1 });
expenseSchema.index({ date: -1 });

export const Expense = mongoose.model<IExpense>('Expense', expenseSchema);

// ─── Wallet ──────────────────────────────────────────────────
export interface IWallet extends Document {
  tenant: mongoose.Types.ObjectId;
  balance: number;
  currency: string;
  lastTransactionAt: Date | null;
}

const walletSchema = new Schema<IWallet>({
  tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  balance: { type: Number, default: 0 },
  currency: { type: String, default: 'GHS' },
  lastTransactionAt: { type: Date, default: null },
}, { timestamps: true });

walletSchema.index({ tenant: 1 }, { unique: true });

export const Wallet = mongoose.model<IWallet>('Wallet', walletSchema);
