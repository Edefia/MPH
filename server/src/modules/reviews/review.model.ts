import mongoose, { Schema, Document } from 'mongoose';

// ─── Review Schema ──────────────────────────────────────────

export interface IAdminReply {
  text: string;
  repliedAt: Date;
  replierName: string;
}

export interface IReview extends Document {
  orderId: mongoose.Types.ObjectId;
  orderNumber: string;
  guestPhone: string;
  guestName: string;
  isAnonymous: boolean;
  menuItemId: mongoose.Types.ObjectId;
  menuItemName: string;
  menuItemImage: string;
  menuItemCategory: string;
  rating: number;
  reviewText: string;
  photoUrl: string;
  photoPublicId: string;
  isVerifiedPurchase: boolean;
  status: 'pending' | 'approved' | 'rejected' | 'featured';
  featuredOrder: number;
  adminReply?: IAdminReply;
  sentimentScore: 'positive' | 'neutral' | 'negative' | 'flagged';
  sentimentFlags: string[];
  reviewToken: string;
  reviewTokenUsed: boolean;
  reviewTokenExpiresAt: Date;
  smsDeliveredAt: Date | null;
  smsFailed: boolean;
  displayOnPage: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>({
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  orderNumber: { type: String, required: true },
  guestPhone: { type: String, required: true },
  guestName: { type: String, default: '' },
  isAnonymous: { type: Boolean, default: false },
  menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  menuItemName: { type: String, required: true },
  menuItemImage: { type: String, default: '' },
  menuItemCategory: { type: String, default: '' },
  rating: { type: Number, min: 1, max: 5 },
  reviewText: { type: String, default: '', maxlength: 500 },
  photoUrl: { type: String, default: '' },
  photoPublicId: { type: String, default: '' },
  isVerifiedPurchase: { type: Boolean, default: true },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'featured'],
    default: 'pending',
  },
  featuredOrder: { type: Number, default: 0 },
  adminReply: {
    text: { type: String },
    repliedAt: { type: Date },
    replierName: { type: String },
  },
  sentimentScore: {
    type: String,
    enum: ['positive', 'neutral', 'negative', 'flagged'],
    default: 'neutral',
  },
  sentimentFlags: [{ type: String }],
  reviewToken: { type: String },
  reviewTokenUsed: { type: Boolean, default: false },
  reviewTokenExpiresAt: { type: Date },
  smsDeliveredAt: { type: Date, default: null },
  smsFailed: { type: Boolean, default: false },
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc, ret: any) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
  toObject: { virtuals: true },
});

reviewSchema.virtual('displayOnPage').get(function (this: IReview) {
  return this.status === 'approved' || this.status === 'featured';
});

// Indexes for efficient querying
reviewSchema.index({ status: 1, menuItemId: 1 });
// Shared SMS token across items in one order — uniqueness is per token+item
reviewSchema.index({ reviewToken: 1, menuItemId: 1 }, { unique: true, sparse: true });
reviewSchema.index({ reviewToken: 1 });
reviewSchema.index({ guestPhone: 1 });
reviewSchema.index({ orderId: 1 });
reviewSchema.index({ featuredOrder: 1 });
reviewSchema.index({ createdAt: -1 });
reviewSchema.index({ rating: 1 });
reviewSchema.index({ sentimentScore: 1 });

export const Review = mongoose.models.Review || mongoose.model<IReview>('Review', reviewSchema);

/** Drop legacy unique-only index on reviewToken (breaks multi-item SMS tokens). */
export async function ensureReviewIndexes() {
  try {
    const indexes = await Review.collection.indexes();
    const legacy = indexes.find(
      (idx: any) =>
        idx.key &&
        Object.keys(idx.key).length === 1 &&
        idx.key.reviewToken === 1 &&
        idx.unique
    );
    if (legacy?.name) {
      await Review.collection.dropIndex(legacy.name);
    }
  } catch {
    // Index may not exist yet — safe to ignore
  }
}
