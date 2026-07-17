import { Promotion, IPromotion } from './promotion.model.js';
import { BadRequestError, NotFoundError } from '../../shared/middleware/errorHandler.js';
import { paginationMeta, type PaginationQuery } from '../../shared/utils/pagination.js';

interface ValidatePromotionQuery {
  code: string;
  cartTotal: number;
  itemIds: string[];
}

export const promotionsService = {
  // ─── Public ─────────────────────────────────────────────

  validatePromotion: async ({ code, cartTotal, itemIds }: ValidatePromotionQuery) => {
    const promotion = await Promotion.findOne({ code: code.toUpperCase() });
    
    if (!promotion) {
      throw NotFoundError('Invalid promotion code');
    }

    if (!promotion.isActive) {
      throw BadRequestError('Promotion is no longer active');
    }

    const now = new Date();
    if (now < promotion.validFrom) {
      throw BadRequestError('Promotion is not yet valid');
    }
    if (now > promotion.validUntil) {
      throw BadRequestError('Promotion has expired');
    }

    if (promotion.maxUses !== null && promotion.currentUses >= promotion.maxUses) {
      throw BadRequestError('Promotion usage limit reached');
    }

    if (promotion.conditions?.minOrderValue && cartTotal < promotion.conditions.minOrderValue) {
      throw BadRequestError(`Minimum order value of GHS ${promotion.conditions.minOrderValue} required`);
    }

    if (promotion.conditions?.specificItems?.length) {
      const specificItemIds = promotion.conditions.specificItems.map((id) => id.toString());
      const hasEligibleItem = itemIds.some((id) => specificItemIds.includes(id));
      if (!hasEligibleItem) {
        throw BadRequestError('Promotion does not apply to the items in your cart');
      }
    }

    // Calculate discount amount
    let discountAmount = 0;
    if (promotion.discountType === 'fixed') {
      discountAmount = Math.min(promotion.discountValue, cartTotal);
    } else if (promotion.discountType === 'percentage') {
      discountAmount = (cartTotal * promotion.discountValue) / 100;
    }

    return {
      promotionId: promotion._id,
      code: promotion.code,
      discountType: promotion.discountType,
      discountValue: promotion.discountValue,
      discountAmount,
    };
  },

  // Internal: Record usage
  recordUsage: async (promotionId: string) => {
    const promotion = await Promotion.findById(promotionId);
    if (!promotion) return;
    
    promotion.currentUses += 1;
    await promotion.save();
  },

  // ─── Admin ──────────────────────────────────────────────

  createPromotion: async (data: Partial<IPromotion>) => {
    // Ensure code is uppercase
    if (data.code) {
      data.code = data.code.toUpperCase();
      
      const existing = await Promotion.findOne({ code: data.code });
      if (existing) {
        throw BadRequestError('Promotion code already exists');
      }
    }
    
    const promotion = new Promotion(data);
    await promotion.save();
    return promotion;
  },

  getPromotions: async (query: PaginationQuery & { status?: string, search?: string }) => {
    const { page = 1, limit = 20, status, search } = query;
    
    const filter: any = {};
    const now = new Date();
    
    if (status === 'active') {
      filter.isActive = true;
      filter.validFrom = { $lte: now };
      filter.validUntil = { $gte: now };
    } else if (status === 'inactive') {
      filter.isActive = false;
    } else if (status === 'expired') {
      filter.validUntil = { $lt: now };
    }
    
    if (search) {
      filter.code = { $regex: search, $options: 'i' };
    }
    
    const skip = (page - 1) * limit;
    
    const [promotions, total] = await Promise.all([
      Promotion.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Promotion.countDocuments(filter),
    ]);
    
    return {
      promotions,
      pagination: paginationMeta(total, page, limit),
    };
  },

  getPromotionById: async (id: string) => {
    const promotion = await Promotion.findById(id).lean();
    if (!promotion) {
      throw NotFoundError('Promotion not found');
    }
    return promotion;
  },

  updatePromotion: async (id: string, data: Partial<IPromotion>) => {
    if (data.code) {
      data.code = data.code.toUpperCase();
      const existing = await Promotion.findOne({ code: data.code, _id: { $ne: id } });
      if (existing) {
        throw BadRequestError('Promotion code already exists');
      }
    }
    
    const promotion = await Promotion.findByIdAndUpdate(id, data, { new: true });
    if (!promotion) {
      throw NotFoundError('Promotion not found');
    }
    return promotion;
  },

  deletePromotion: async (id: string) => {
    const promotion = await Promotion.findByIdAndDelete(id);
    if (!promotion) {
      throw NotFoundError('Promotion not found');
    }
    return { id };
  },
};
