import mongoose, { Schema, Document } from 'mongoose';

// ─── System Settings (Configurable via Admin Dashboard) ─────

export interface ISystemSettings extends Document {
  key: string;
  value: any;
  description: string;
  category: 'restaurant' | 'hostel' | 'wifi' | 'general' | 'notifications';
  updatedBy: mongoose.Types.ObjectId | null;
}

const systemSettingsSchema = new Schema<ISystemSettings>({
  key: { type: String, required: true, unique: true, index: true },
  value: { type: Schema.Types.Mixed, required: true },
  description: { type: String, default: '' },
  category: {
    type: String,
    enum: ['restaurant', 'hostel', 'wifi', 'general', 'notifications'],
    default: 'general',
  },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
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

export const SystemSettings = mongoose.model<ISystemSettings>('SystemSettings', systemSettingsSchema);

// ─── Helper Functions ───────────────────────────────────────

/**
 * Get a setting value by key with fallback
 */
export async function getSetting<T = any>(key: string, fallback: T): Promise<T> {
  const setting = await SystemSettings.findOne({ key });
  return setting ? (setting.value as T) : fallback;
}

/**
 * Set a setting value by key
 */
export async function setSetting(key: string, value: any, description?: string, category?: string, updatedBy?: string): Promise<void> {
  await SystemSettings.findOneAndUpdate(
    { key },
    {
      value,
      ...(description && { description }),
      ...(category && { category }),
      ...(updatedBy && { updatedBy }),
    },
    { upsert: true, new: true }
  );
}

/**
 * Get all settings for a category
 */
export async function getSettingsByCategory(category: string) {
  return SystemSettings.find({ category }).sort({ key: 1 });
}

// ─── Default Settings Keys ──────────────────────────────────

export const SETTING_KEYS = {
  // Restaurant notification phones
  KITCHEN_PHONES: 'restaurant.kitchen_phones',
  ADMIN_PHONES: 'restaurant.admin_phones',

  // Restaurant config
  RESTAURANT_TAX_RATE: 'restaurant.tax_rate',
  RESTAURANT_MIN_ORDER: 'restaurant.min_order_amount',
  RESTAURANT_DELIVERY_FEE: 'restaurant.delivery_fee',
  RESTAURANT_IS_OPEN: 'restaurant.is_open',
  RESTAURANT_OPENING_HOURS: 'restaurant.opening_hours',
} as const;
