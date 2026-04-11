import mongoose, { Schema, Document } from 'mongoose';

// ─── Menu Category ───────────────────────────────────────────
export interface IMenuCategory extends Document {
  name: string;
  description: string;
  image: string;
  isActive: boolean;
  sortOrder: number;
}

const menuCategorySchema = new Schema<IMenuCategory>({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

export const MenuCategory = mongoose.model<IMenuCategory>('MenuCategory', menuCategorySchema);

// ─── Menu Item ───────────────────────────────────────────────
export interface IMenuItem extends Document {
  name: string;
  category: mongoose.Types.ObjectId;
  description: string;
  price: number;
  image: string;
  isAvailable: boolean;
  preparationTime: number; // minutes
  tags: string[];
  isDeleted: boolean;
}

const menuItemSchema = new Schema<IMenuItem>({
  name: { type: String, required: true, trim: true },
  category: { type: Schema.Types.ObjectId, ref: 'MenuCategory', required: true, index: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  image: { type: String, default: '' },
  isAvailable: { type: Boolean, default: true },
  preparationTime: { type: Number, default: 15 },
  tags: [{ type: String }],
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

menuItemSchema.index({ category: 1, isAvailable: 1 });
menuItemSchema.index({ isDeleted: 1 });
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
}

export interface IOrder extends Document {
  orderNumber: string;
  customer: mongoose.Types.ObjectId;
  items: IOrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
  paymentStatus: 'unpaid' | 'paid' | 'refunded';
  paymentMethod: 'cash' | 'mobile_money' | 'wallet' | 'moolre';
  orderType: 'dine_in' | 'takeaway' | 'room_delivery';
  deliveryRoom: string;
  notes: string;
  preparedBy: mongoose.Types.ObjectId | null;
  completedAt: Date | null;
}

const orderSchema = new Schema<IOrder>({
  orderNumber: { type: String, required: true, unique: true },
  customer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: [{
    menuItem: { type: Schema.Types.ObjectId, ref: 'MenuItem' },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    total: { type: Number, required: true },
    notes: { type: String, default: '' },
  }],
  subtotal: { type: Number, required: true },
  tax: { type: Number, default: 0 },
  total: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'], default: 'pending' },
  paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
  paymentMethod: { type: String, enum: ['cash', 'mobile_money', 'wallet', 'moolre'], default: 'cash' },
  orderType: { type: String, enum: ['dine_in', 'takeaway', 'room_delivery'], default: 'dine_in' },
  deliveryRoom: { type: String, default: '' },
  notes: { type: String, default: '' },
  preparedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  completedAt: { type: Date, default: null },
}, { timestamps: true, toJSON: { transform: (_d, ret) => { ret.id = ret._id; delete (ret as any)._id; delete (ret as any).__v; return ret; } } });

orderSchema.index({ orderNumber: 1 }, { unique: true });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });

export const Order = mongoose.model<IOrder>('Order', orderSchema);
