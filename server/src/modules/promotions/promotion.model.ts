import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IPromotion extends Document {
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxUses: number | null;
  currentUses: number;
  validFrom: Date;
  validUntil: Date;
  isActive: boolean;
  conditions: {
    minOrderValue?: number;
    specificItems?: mongoose.Types.ObjectId[];
  };
  createdAt: Date;
  updatedAt: Date;
}

const promotionSchema = new Schema<IPromotion>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    maxUses: {
      type: Number,
      default: null, // null means unlimited
    },
    currentUses: {
      type: Number,
      default: 0,
    },
    validFrom: {
      type: Date,
      required: true,
    },
    validUntil: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    conditions: {
      minOrderValue: {
        type: Number,
        min: 0,
      },
      specificItems: [
        {
          type: Schema.Types.ObjectId,
          ref: 'MenuItem',
        },
      ],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes (code is already indexed via unique: true)
promotionSchema.index({ isActive: 1, validFrom: 1, validUntil: 1 });

export const Promotion: Model<IPromotion> = mongoose.model<IPromotion>('Promotion', promotionSchema);
