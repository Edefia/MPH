import mongoose, { Schema, Document } from 'mongoose';

// ─── Menu Category ───────────────────────────────────────────
export interface IMenuCategory extends Document {
  name: string;
  description: string;
  image: string;
  icon: string;
  isActive: boolean;
  sortOrder: number;
}

const menuCategorySchema = new Schema<IMenuCategory>({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
  icon: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true, toJSON: { transform: (_d, ret: any) => { ret.id = ret._id; delete ret._id; delete ret.__v; return ret; } } });

export const MenuCategory = mongoose.model<IMenuCategory>('MenuCategory', menuCategorySchema);

// ─── Menu Item ───────────────────────────────────────────────
export interface IMenuItem extends Document {
  name: string;
  category: mongoose.Types.ObjectId;
  description: string;
  price: number;
  image: string;
  imagePublicId: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isPopular: boolean;
  preparationTime: number; // minutes
  spiceLevel: number; // 0-5
  discountPercent: number;
  allergens: string[];
  tags: string[];
  addons?: { name: string; price: number }[];
  variants?: { name: string; price: number }[];
  averageRating: number;
  reviewCount: number;
  isDeleted: boolean;
}

const menuItemSchema = new Schema<IMenuItem>({
  name: { type: String, required: true, trim: true },
  category: { type: Schema.Types.ObjectId, ref: 'MenuCategory', required: true, index: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  image: { type: String, default: '' },
  imagePublicId: { type: String, default: '' },
  isAvailable: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  isPopular: { type: Boolean, default: false },
  preparationTime: { type: Number, default: 15 },
  spiceLevel: { type: Number, default: 0, min: 0, max: 5 },
  discountPercent: { type: Number, default: 0, min: 0, max: 100 },
  allergens: [{ type: String }],
  tags: [{ type: String }],
  addons: [{ name: { type: String }, price: { type: Number, min: 0 } }],
  variants: [{ name: { type: String }, price: { type: Number, min: 0 } }],
  averageRating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0, min: 0 },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true, toJSON: { transform: (_d, ret: any) => { ret.id = ret._id; delete ret._id; delete ret.__v; return ret; } } });

menuItemSchema.index({ category: 1, isAvailable: 1 });
menuItemSchema.index({ isDeleted: 1 });
menuItemSchema.index({ isFeatured: 1, isPopular: 1 });
menuItemSchema.index({ name: 'text', description: 'text' });

export const MenuItem = mongoose.model<IMenuItem>('MenuItem', menuItemSchema);

// ─── Order ───────────────────────────────────────────────────
export interface IOrderItem {
  menuItem: mongoose.Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
  total: number;
  notes: string;
  selectedVariant?: { name: string; price: number };
  selectedAddons: { name: string; price: number }[];
}

export interface IOrder extends Document {
  orderNumber: string;
  // Authenticated user reference (optional for guest orders)
  customer: mongoose.Types.ObjectId | null;
  // Guest checkout fields
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  // Order details
  items: IOrderItem[];
  subtotal: number;
  discountAmount: number;
  tax: number;
  total: number;
  promotion: mongoose.Types.ObjectId | null;
  promotionCode: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
  paymentStatus: 'unpaid' | 'pending' | 'awaiting_otp' | 'paid' | 'refunded';
  paymentMethod: 'cash' | 'mobile_money' | 'moolre';
  paymentReference: string;
  orderType: 'dine_in' | 'takeaway' | 'delivery';
  deliveryRoom: string;
  notes: string;
  preparedBy: mongoose.Types.ObjectId | null;
  completedAt: Date | null;
  estimatedReadyTime: Date | null;
  recoveryAttempts: number;
  recoveryLastSentAt: Date | null;
}

const orderSchema = new Schema<IOrder>({
  orderNumber: { type: String, required: true, unique: true },
  customer: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  guestName: { type: String, default: '' },
  guestPhone: { type: String, default: '' },
  guestEmail: { type: String, default: '' },
  items: [{
    menuItem: { type: Schema.Types.ObjectId, ref: 'MenuItem' },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    total: { type: Number, required: true },
    notes: { type: String, default: '' },
    selectedVariant: {
      name: { type: String },
      price: { type: Number }
    },
    selectedAddons: [{
      name: { type: String },
      price: { type: Number }
    }]
  }],
  subtotal: { type: Number, required: true },
  discountAmount: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  total: { type: Number, required: true },
  promotion: { type: Schema.Types.ObjectId, ref: 'Promotion', default: null },
  promotionCode: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'], default: 'pending' },
  paymentStatus: { type: String, enum: ['unpaid', 'pending', 'awaiting_otp', 'paid', 'refunded'], default: 'unpaid' },
  paymentMethod: { type: String, enum: ['cash', 'mobile_money', 'moolre'], default: 'moolre' },
  paymentReference: { type: String, default: '' },
  orderType: { type: String, enum: ['dine_in', 'takeaway', 'delivery'], default: 'dine_in' },
  deliveryRoom: { type: String, default: '' },
  notes: { type: String, default: '' },
  preparedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  completedAt: { type: Date, default: null },
  estimatedReadyTime: { type: Date, default: null },
  recoveryAttempts: { type: Number, default: 0 },
  recoveryLastSentAt: { type: Date, default: null },
}, { timestamps: true, toJSON: { transform: (_d, ret: any) => { ret.id = ret._id; delete ret._id; delete ret.__v; return ret; } } });


orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ guestPhone: 1, createdAt: -1 });
orderSchema.index(
  { paymentReference: 1 },
  {
    unique: true,
    partialFilterExpression: { paymentReference: { $type: 'string', $gt: '' } },
  }
);

export const Order = mongoose.model<IOrder>('Order', orderSchema);
