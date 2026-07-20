import { Review, IReview } from './review.model.js';
import { Order, MenuItem } from '../restaurant/restaurant.model.js';
import { NotFoundError, BadRequestError } from '../../shared/middleware/errorHandler.js';
import { detectSentiment } from '../../utils/sentimentDetector.js';
import { uploadImage } from '../../shared/utils/uploadService.js';
import { logger } from '../../shared/utils/logger.js';
import { v4 as uuidv4 } from 'uuid';
import { sendSMSWithRetry } from '../../shared/utils/smsService.js';
import { env } from '../../shared/config/environment.js';
import mongoose from 'mongoose';

class ReviewsService {

  // ─── Public ─────────────────────────────────────────────

  async getPublicReviews(query: {
    page?: number; limit?: number; rating?: number; featured?: boolean;
    menuItemId?: string; sort?: string;
  }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 12, 50);
    const skip = (page - 1) * limit;

    const filter: any = { status: { $in: ['approved', 'featured'] }, rating: { $exists: true, $gte: 1 } };
    if (query.rating) filter.rating = query.rating;
    if (query.menuItemId) filter.menuItemId = query.menuItemId;

    let sortObj: any = { createdAt: -1 };
    if (query.sort === 'highest') sortObj = { rating: -1, createdAt: -1 };
    else if (query.sort === 'lowest') sortObj = { rating: 1, createdAt: -1 };
    else if (query.sort === 'helpful') sortObj = { rating: -1, createdAt: -1 };

    if (query.featured) {
      filter.status = 'featured';
      sortObj = { featuredOrder: 1, createdAt: -1 };
    }

    const [reviews, totalCount] = await Promise.all([
      Review.find(filter).sort(sortObj).skip(skip).limit(limit).lean({ virtuals: true }),
      Review.countDocuments(filter),
    ]);

    const statsAgg = await Review.aggregate([
      { $match: { status: { $in: ['approved', 'featured'] }, rating: { $gte: 1 } } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
          verifiedCount: { $sum: { $cond: ['$isVerifiedPurchase', 1, 0] } },
          r1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
          r2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
          r3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
          r4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
          r5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
        },
      },
    ]);

    const statsData = statsAgg[0] || {
      averageRating: 0, totalReviews: 0, verifiedCount: 0, r1: 0, r2: 0, r3: 0, r4: 0, r5: 0,
    };

    // Distinct menu items that have public reviews (for filter dropdown)
    const menuItemsWithReviews = await Review.aggregate([
      { $match: { status: { $in: ['approved', 'featured'] }, rating: { $gte: 1 } } },
      {
        $group: {
          _id: '$menuItemId',
          name: { $first: '$menuItemName' },
          image: { $first: '$menuItemImage' },
          count: { $sum: 1 },
        },
      },
      { $sort: { name: 1 } },
    ]);

    const publicReviews = reviews.map((r: any) => this.toPublicReview(r));

    return {
      reviews: publicReviews,
      pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) || 1 },
      averageRating: Math.round((statsData.averageRating || 0) * 10) / 10,
      totalCount: statsData.totalReviews,
      ratingBreakdown: {
        1: statsData.r1, 2: statsData.r2, 3: statsData.r3,
        4: statsData.r4, 5: statsData.r5,
      },
      stats: {
        averageRating: Math.round((statsData.averageRating || 0) * 10) / 10,
        totalReviews: statsData.totalReviews,
        ratingBreakdown: {
          '1': statsData.r1, '2': statsData.r2, '3': statsData.r3,
          '4': statsData.r4, '5': statsData.r5,
        },
        verifiedCount: statsData.verifiedCount,
      },
      menuItems: menuItemsWithReviews.map((m: any) => ({
        id: m._id?.toString(),
        name: m.name,
        image: m.image,
        count: m.count,
      })),
    };
  }

  async getItemReviews(menuItemId: string, query: { page?: number; limit?: number } = {}) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 12, 50);
    const skip = (page - 1) * limit;

    if (!mongoose.Types.ObjectId.isValid(menuItemId)) {
      throw BadRequestError('Invalid menu item id');
    }

    const filter = {
      menuItemId,
      status: { $in: ['approved', 'featured'] as const },
      rating: { $exists: true, $gte: 1 },
    };

    const [reviews, totalCount, avgAgg, menuItem] = await Promise.all([
      Review.find(filter).sort({ status: -1, createdAt: -1 }).skip(skip).limit(limit).lean({ virtuals: true }),
      Review.countDocuments(filter),
      Review.aggregate([
        { $match: filter },
        { $group: { _id: null, averageRating: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]),
      MenuItem.findById(menuItemId).select('name averageRating reviewCount image').lean(),
    ]);

    const averageRating = Math.round(((avgAgg[0]?.averageRating) || menuItem?.averageRating || 0) * 10) / 10;

    return {
      menuItem: menuItem
        ? {
            id: (menuItem as any)._id?.toString(),
            name: (menuItem as any).name,
            image: (menuItem as any).image,
            averageRating: (menuItem as any).averageRating || averageRating,
            reviewCount: (menuItem as any).reviewCount || totalCount,
          }
        : null,
      reviews: reviews.map((r: any) => this.toPublicReview(r)),
      averageRating,
      totalCount,
      pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) || 1 },
    };
  }

  async verifyToken(token: string) {
    const reviews = await Review.find({ reviewToken: token }).lean();
    if (!reviews || reviews.length === 0) {
      return { valid: false, expired: false, alreadyReviewed: false, alreadySubmitted: false, order: null };
    }

    const first = reviews[0];
    if (first.reviewTokenExpiresAt && new Date(first.reviewTokenExpiresAt) < new Date()) {
      return { valid: false, expired: true, alreadyReviewed: false, alreadySubmitted: false, order: null };
    }

    const pendingItems = reviews.filter(r => !r.reviewTokenUsed && !(r.rating && r.rating >= 1));
    if (pendingItems.length === 0) {
      return { valid: false, expired: false, alreadyReviewed: true, alreadySubmitted: true, order: null };
    }

    const items = pendingItems.map(r => ({
      menuItemId: r.menuItemId,
      name: r.menuItemName,
      image: r.menuItemImage,
      category: r.menuItemCategory,
    }));

    return {
      valid: true,
      expired: false,
      alreadyReviewed: false,
      alreadySubmitted: false,
      order: {
        orderNumber: first.orderNumber,
        guestName: first.guestName,
        items,
      },
    };
  }

  async submitReview(data: {
    token: string;
    reviews?: Array<{
      menuItemId: string;
      rating: number;
      reviewText?: string;
      photoUrl?: string;
      photoPublicId?: string;
    }>;
    // Single-item body shape from the Feature 3 prompt
    menuItemId?: string;
    rating?: number;
    reviewText?: string;
    photoUrl?: string;
    photoPublicId?: string;
    isAnonymous?: boolean;
  }) {
    const tokenReviews = await Review.find({ reviewToken: data.token });
    if (!tokenReviews || tokenReviews.length === 0) {
      throw BadRequestError('Invalid review token');
    }

    const first = tokenReviews[0];
    if (first.reviewTokenExpiresAt && new Date(first.reviewTokenExpiresAt) < new Date()) {
      throw BadRequestError('Review token has expired');
    }

    const order = await Order.findById(first.orderId);
    if (!order || order.status !== 'delivered') {
      throw BadRequestError('Order is not eligible for review');
    }

    let itemReviews = data.reviews;
    if ((!itemReviews || itemReviews.length === 0) && data.menuItemId && data.rating) {
      itemReviews = [{
        menuItemId: data.menuItemId,
        rating: data.rating,
        reviewText: data.reviewText,
        photoUrl: data.photoUrl,
        photoPublicId: data.photoPublicId,
      }];
    }

    if (!itemReviews || itemReviews.length === 0) {
      throw BadRequestError('At least one item review with a rating is required');
    }

    let submitted = 0;

    for (const itemReview of itemReviews) {
      if (!itemReview.rating || itemReview.rating < 1 || itemReview.rating > 5) continue;

      const reviewDoc = tokenReviews.find(
        r => r.menuItemId.toString() === itemReview.menuItemId
      );
      if (!reviewDoc) continue;

      if (reviewDoc.reviewTokenUsed || (reviewDoc.rating && reviewDoc.rating >= 1)) {
        continue; // already reviewed this item for this token
      }

      const sentiment = detectSentiment(itemReview.reviewText || '');

      reviewDoc.rating = itemReview.rating;
      reviewDoc.reviewText = (itemReview.reviewText || '').slice(0, 500);
      reviewDoc.photoUrl = itemReview.photoUrl || '';
      reviewDoc.photoPublicId = itemReview.photoPublicId || '';
      reviewDoc.isAnonymous = !!data.isAnonymous;
      reviewDoc.isVerifiedPurchase = true;
      reviewDoc.sentimentScore = sentiment.score;
      reviewDoc.sentimentFlags = sentiment.flags;
      reviewDoc.status = 'pending';
      reviewDoc.reviewTokenUsed = true;

      await reviewDoc.save();
      submitted++;
    }

    if (submitted === 0) {
      throw BadRequestError('No valid items to review (already submitted or not in order)');
    }

    return { success: true, message: 'Thank you for your review!', submitted };
  }

  async uploadReviewPhoto(fileBuffer: Buffer) {
    const result = await uploadImage(fileBuffer, {
      folder: 'metro-plus/reviews',
      maxWidth: 800,
      maxHeight: 800,
      quality: 75,
    });
    if (!result.success) throw new Error(result.error || 'Upload failed');
    return { url: result.url, publicId: result.publicId };
  }

  // ─── Admin ──────────────────────────────────────────────

  async getAdminReviews(query: {
    status?: string; rating?: number; flagged?: boolean; hasFlags?: boolean;
    menuItemId?: string; search?: string;
    dateFrom?: string; dateTo?: string;
    page?: number; limit?: number;
  }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const skip = (page - 1) * limit;

    const filter: any = { rating: { $exists: true, $gte: 1 } };
    if (query.status) filter.status = query.status;
    if (query.rating) filter.rating = query.rating;
    if (query.flagged || query.hasFlags) {
      filter.$or = [
        { sentimentScore: { $in: ['flagged', 'negative'] } },
        { sentimentFlags: { $exists: true, $ne: [] } },
      ];
    }
    if (query.menuItemId) filter.menuItemId = query.menuItemId;
    if (query.search) {
      const searchOr = [
        { guestName: { $regex: query.search, $options: 'i' } },
        { menuItemName: { $regex: query.search, $options: 'i' } },
        { orderNumber: { $regex: query.search, $options: 'i' } },
      ];
      filter.$and = filter.$and || [];
      filter.$and.push({ $or: searchOr });
    }
    if (query.dateFrom || query.dateTo) {
      filter.createdAt = {};
      if (query.dateFrom) filter.createdAt.$gte = new Date(query.dateFrom);
      if (query.dateTo) {
        const end = new Date(query.dateTo);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [reviews, totalCount] = await Promise.all([
      Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean({ virtuals: true }),
      Review.countDocuments(filter),
    ]);

    return {
      reviews: reviews.map((r: any) => ({
        ...r,
        id: r._id?.toString() || r.id,
        customerName: r.guestName,
        displayOnPage: r.status === 'approved' || r.status === 'featured',
      })),
      pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) || 1 },
    };
  }

  async getAnalytics() {
    const reviewFilter = { rating: { $exists: true, $gte: 1 } };

    const [totalReviews, pendingCount, flaggedCount, anonymousCount, photoReviewCount] = await Promise.all([
      Review.countDocuments(reviewFilter),
      Review.countDocuments({ ...reviewFilter, status: 'pending' }),
      Review.countDocuments({
        ...reviewFilter,
        $or: [
          { sentimentScore: { $in: ['flagged', 'negative'] } },
          { sentimentFlags: { $exists: true, $ne: [] } },
        ],
      }),
      Review.countDocuments({ ...reviewFilter, isAnonymous: true }),
      Review.countDocuments({ ...reviewFilter, photoUrl: { $ne: '' } }),
    ]);

    const avgAgg = await Review.aggregate([
      { $match: { ...reviewFilter, status: { $in: ['approved', 'featured'] } } },
      { $group: { _id: null, avg: { $avg: '$rating' } } },
    ]);
    const averageRating = Math.round(((avgAgg[0]?.avg) || 0) * 10) / 10;

    const ratingDist = await Review.aggregate([
      { $match: reviewFilter },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);
    const ratingDistribution: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    ratingDist.forEach(r => { ratingDistribution[String(r._id)] = r.count; });

    const sentimentAgg = await Review.aggregate([
      { $match: reviewFilter },
      { $group: { _id: '$sentimentScore', count: { $sum: 1 } } },
    ]);
    const sentimentBreakdown: Record<string, number> = { positive: 0, neutral: 0, negative: 0, flagged: 0 };
    sentimentAgg.forEach(s => { sentimentBreakdown[s._id] = s.count; });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const trendAgg = await Review.aggregate([
      { $match: { ...reviewFilter, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          avgRating: { $avg: '$rating' },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    const recentTrend = trendAgg.map(t => ({
      date: t._id, count: t.count,
      avgRating: Math.round((t.avgRating || 0) * 10) / 10,
    }));

    const itemRatingAgg = await Review.aggregate([
      { $match: { ...reviewFilter, status: { $in: ['approved', 'featured'] } } },
      {
        $group: {
          _id: '$menuItemId',
          name: { $first: '$menuItemName' },
          avgRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
      { $match: { reviewCount: { $gte: 1 } } },
      { $sort: { avgRating: -1 } },
    ]);

    const topRatedItems = itemRatingAgg.slice(0, 5).map(i => ({
      menuItemId: i._id, name: i.name,
      avgRating: Math.round((i.avgRating || 0) * 10) / 10,
      reviewCount: i.reviewCount,
    }));
    const lowestRatedItems = [...itemRatingAgg].sort((a, b) => a.avgRating - b.avgRating).slice(0, 5).map(i => ({
      menuItemId: i._id, name: i.name,
      avgRating: Math.round((i.avgRating || 0) * 10) / 10,
      reviewCount: i.reviewCount,
    }));

    const flaggedReviews = await Review.find({
      ...reviewFilter,
      $or: [
        { sentimentScore: { $in: ['flagged', 'negative'] } },
        { sentimentFlags: { $exists: true, $ne: [] } },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const repliedCount = await Review.countDocuments({ ...reviewFilter, 'adminReply.text': { $exists: true, $ne: '' } });
    const replyRate = totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 0;

    const smsTotal = await Review.countDocuments({ reviewToken: { $exists: true, $ne: null } });
    const smsDelivered = await Review.countDocuments({ smsDeliveredAt: { $ne: null } });
    const smsDeliveryRate = smsTotal > 0 ? Math.round((smsDelivered / smsTotal) * 100) : 0;

    return {
      totalReviews, pendingCount, flaggedCount, averageRating,
      ratingDistribution, sentimentBreakdown, recentTrend,
      topRatedItems, lowestRatedItems,
      flaggedReviews: flaggedReviews.map((r: any) => ({
        id: r._id?.toString(),
        guestName: r.guestName,
        menuItemName: r.menuItemName,
        rating: r.rating,
        sentimentFlags: r.sentimentFlags,
        sentimentScore: r.sentimentScore,
        createdAt: r.createdAt,
      })),
      anonymousCount, photoReviewCount, replyRate, smsDeliveryRate,
    };
  }

  async updateReviewStatus(id: string, status: 'approved' | 'rejected' | 'featured') {
    const review = await Review.findById(id);
    if (!review) throw NotFoundError('Review');

    const previousStatus = review.status;
    review.status = status;
    if (status === 'featured') {
      const maxOrder = await Review.findOne({ status: 'featured' }).sort({ featuredOrder: -1 });
      review.featuredOrder = (maxOrder?.featuredOrder || 0) + 1;
    }

    await review.save();

    if (
      ['approved', 'featured'].includes(status) ||
      ['approved', 'featured'].includes(previousStatus)
    ) {
      await this.recalculateMenuItemRatings(review.menuItemId.toString());
    }

    return review;
  }

  async bulkUpdateStatus(ids: string[], status: 'approved' | 'rejected' | 'featured') {
    if (!ids?.length) throw BadRequestError('No review ids provided');

    const reviews = await Review.find({ _id: { $in: ids } });
    const menuItemIds = new Set<string>();

    for (const review of reviews) {
      review.status = status;
      if (status === 'featured') {
        const maxOrder = await Review.findOne({ status: 'featured' }).sort({ featuredOrder: -1 });
        review.featuredOrder = (maxOrder?.featuredOrder || 0) + 1;
      }
      await review.save();
      menuItemIds.add(review.menuItemId.toString());
    }

    await Promise.all([...menuItemIds].map(id => this.recalculateMenuItemRatings(id)));
    return { success: true, updated: reviews.length };
  }

  async addAdminReply(id: string, text: string, replierName: string) {
    const review = await Review.findById(id);
    if (!review) throw NotFoundError('Review');

    review.adminReply = { text, repliedAt: new Date(), replierName: replierName || 'METRO Kitchen' };
    await review.save();
    return review;
  }

  async deleteAdminReply(id: string) {
    const review = await Review.findById(id);
    if (!review) throw NotFoundError('Review');

    review.adminReply = undefined;
    await review.save();
    return review;
  }

  async reorderFeatured(orderedIds: string[]) {
    if (!Array.isArray(orderedIds)) throw BadRequestError('orderedIds must be an array');
    const ops = orderedIds.map((id, index) =>
      Review.findByIdAndUpdate(id, { featuredOrder: index, status: 'featured' })
    );
    await Promise.all(ops);
    return { success: true };
  }

  async deleteReview(id: string) {
    const review = await Review.findByIdAndDelete(id);
    if (!review) throw NotFoundError('Review');
    if (review.menuItemId) {
      await this.recalculateMenuItemRatings(review.menuItemId.toString());
    }
    return { success: true };
  }

  // ─── MenuItem rating aggregation ────────────────────────

  async recalculateMenuItemRatings(menuItemId: string) {
    const agg = await Review.aggregate([
      {
        $match: {
          menuItemId: new mongoose.Types.ObjectId(menuItemId),
          status: { $in: ['approved', 'featured'] },
          rating: { $gte: 1 },
        },
      },
      {
        $group: {
          _id: '$menuItemId',
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]);

    const averageRating = Math.round(((agg[0]?.averageRating) || 0) * 10) / 10;
    const reviewCount = agg[0]?.reviewCount || 0;

    await MenuItem.findByIdAndUpdate(menuItemId, { averageRating, reviewCount });
    return { averageRating, reviewCount };
  }

  /** Hourly job: refresh ratings for items with recent approved/featured reviews */
  async recalculateRecentMenuItemRatings(hoursBack = 1) {
    const since = new Date(Date.now() - hoursBack * 60 * 60 * 1000);
    const recent = await Review.distinct('menuItemId', {
      status: { $in: ['approved', 'featured'] },
      rating: { $gte: 1 },
      updatedAt: { $gte: since },
    });

    let updated = 0;
    for (const menuItemId of recent) {
      await this.recalculateMenuItemRatings(menuItemId.toString());
      updated++;
    }

    logger.info(`Review ratings job: recalculated ${updated} menu item(s)`);
    return { updated };
  }

  // ─── SMS Trigger ────────────────────────────────────────

  async triggerReviewInvitation(orderId: string) {
    try {
      const order = await Order.findById(orderId);
      if (!order) {
        logger.error(`Review invitation: Order ${orderId} not found`);
        return;
      }

      if (order.status !== 'delivered') {
        logger.warn(`Review invitation: Order ${orderId} status is ${order.status}, skipping`);
        return;
      }

      const phone = order.guestPhone;
      const name = order.guestName || 'there';
      if (!phone) {
        logger.warn(`Review invitation: No phone for order ${orderId}`);
        return;
      }

      // Avoid duplicate invites for the same order
      const existing = await Review.exists({ orderId: order._id, reviewToken: { $exists: true, $ne: null } });
      if (existing) {
        logger.info(`Review invitation already exists for order ${order.orderNumber}`);
        return;
      }

      const token = uuidv4();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      const seenItems = new Set<string>();
      const uniqueItems: typeof order.items = [];
      for (const item of order.items) {
        const itemId = item.menuItem.toString();
        if (!seenItems.has(itemId)) {
          seenItems.add(itemId);
          uniqueItems.push(item);
        }
      }

      for (const item of uniqueItems) {
        const menuItem = await MenuItem.findById(item.menuItem).populate('category', 'name');
        const categoryName = (menuItem?.category as any)?.name || '';

        await Review.create({
          orderId: order._id,
          orderNumber: order.orderNumber,
          guestPhone: phone,
          guestName: order.guestName || '',
          menuItemId: item.menuItem,
          menuItemName: item.name,
          menuItemImage: menuItem?.image || '',
          menuItemCategory: categoryName,
          isVerifiedPurchase: true,
          status: 'pending',
          reviewToken: token,
          reviewTokenUsed: false,
          reviewTokenExpiresAt: expiresAt,
        });
      }

      const baseUrl = env.RESTAURANT_URL || env.PORTAL_URL || env.CLIENT_URL || 'http://localhost:5175';
      const reviewUrl = `${baseUrl.replace(/\/$/, '')}/review?token=${token}`;

      const smsMsg =
        `Hi ${name}! Thanks for ordering from METRO Kitchen 🍽️ ` +
        `We hope you enjoyed your meal! Help us improve by leaving a quick review: ${reviewUrl} ` +
        `It takes less than 1 minute. We appreciate you! 🙏`;

      const sent = await sendSMSWithRetry({ to: phone, message: smsMsg });
      if (sent) {
        await Review.updateMany({ reviewToken: token }, { $set: { smsDeliveredAt: new Date() } });
        logger.info(`Review SMS sent to ${phone} for order ${order.orderNumber}`);
      } else {
        await Review.updateMany({ reviewToken: token }, { $set: { smsFailed: true } });
        logger.error(`Review SMS failed for order ${order.orderNumber}`);
      }
    } catch (error) {
      logger.error('Review invitation trigger error:', error);
    }
  }

  // ─── Helpers ────────────────────────────────────────────

  private toPublicReview(r: any) {
    const displayName = r.isAnonymous
      ? 'Anonymous Customer'
      : this.formatDisplayName(r.guestName);
    return {
      id: r._id?.toString() || r.id,
      rating: r.rating,
      reviewText: r.reviewText,
      photoUrl: r.photoUrl,
      isVerifiedPurchase: r.isVerifiedPurchase,
      isAnonymous: r.isAnonymous,
      displayName,
      menuItemId: r.menuItemId?.toString?.() || r.menuItemId,
      menuItemName: r.menuItemName,
      menuItemImage: r.menuItemImage,
      menuItemCategory: r.menuItemCategory,
      status: r.status,
      featuredOrder: r.featuredOrder,
      displayOnPage: r.status === 'approved' || r.status === 'featured',
      adminReply: r.adminReply?.text ? {
        text: r.adminReply.text,
        repliedAt: r.adminReply.repliedAt,
        replierName: r.adminReply.replierName,
      } : null,
      createdAt: r.createdAt,
    };
  }

  private formatDisplayName(fullName: string): string {
    if (!fullName) return 'Customer';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[parts.length - 1][0]}.`;
  }
}

export const reviewsService = new ReviewsService();
