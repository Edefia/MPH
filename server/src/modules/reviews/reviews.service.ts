import { Review, IReview } from './review.model.js';
import { Order, MenuItem } from '../restaurant/restaurant.model.js';
import { NotFoundError } from '../../shared/middleware/errorHandler.js';
import { detectSentiment } from '../../utils/sentimentDetector.js';
import { uploadImage } from '../../shared/utils/uploadService.js';
import { logger } from '../../shared/utils/logger.js';
import { v4 as uuidv4 } from 'uuid';
import { sendSMSWithRetry, smsTemplates } from '../../shared/utils/smsService.js';
import { env } from '../../shared/config/environment.js';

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

    // Get featured reviews first, then approved sorted by most recent
    let sortObj: any = { status: -1, createdAt: -1 }; // 'featured' > 'approved' alphabetically reversed
    if (query.sort === 'highest') sortObj = { rating: -1, createdAt: -1 };
    else if (query.sort === 'lowest') sortObj = { rating: 1, createdAt: -1 };

    if (query.featured) {
      filter.status = 'featured';
      sortObj = { featuredOrder: 1 };
    }

    const [reviews, totalCount] = await Promise.all([
      Review.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      Review.countDocuments(filter),
    ]);

    // Compute stats from all approved/featured reviews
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

    const statsData = statsAgg[0] || { averageRating: 0, totalReviews: 0, verifiedCount: 0, r1: 0, r2: 0, r3: 0, r4: 0, r5: 0 };

    // Apply privacy rules to reviews
    const publicReviews = reviews.map((r: any) => {
      const displayName = r.isAnonymous
        ? 'Anonymous Customer'
        : this.formatDisplayName(r.guestName);
      return {
        id: r._id,
        rating: r.rating,
        reviewText: r.reviewText,
        photoUrl: r.photoUrl,
        isVerifiedPurchase: r.isVerifiedPurchase,
        isAnonymous: r.isAnonymous,
        displayName,
        menuItemName: r.menuItemName,
        menuItemImage: r.menuItemImage,
        menuItemCategory: r.menuItemCategory,
        status: r.status,
        featuredOrder: r.featuredOrder,
        adminReply: r.adminReply?.text ? {
          text: r.adminReply.text,
          repliedAt: r.adminReply.repliedAt,
          replierName: r.adminReply.replierName,
        } : null,
        createdAt: r.createdAt,
      };
    });

    return {
      reviews: publicReviews,
      pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) },
      stats: {
        averageRating: Math.round((statsData.averageRating || 0) * 10) / 10,
        totalReviews: statsData.totalReviews,
        ratingBreakdown: {
          '1': statsData.r1, '2': statsData.r2, '3': statsData.r3,
          '4': statsData.r4, '5': statsData.r5,
        },
        verifiedCount: statsData.verifiedCount,
      },
    };
  }

  async verifyToken(token: string) {
    const reviews = await Review.find({ reviewToken: token }).lean();
    if (!reviews || reviews.length === 0) {
      return { valid: false, expired: false, alreadySubmitted: false, order: null };
    }

    const first = reviews[0];
    if (first.reviewTokenExpiresAt && new Date(first.reviewTokenExpiresAt) < new Date()) {
      return { valid: false, expired: true, alreadySubmitted: false, order: null };
    }

    if (first.reviewTokenUsed) {
      return { valid: false, expired: false, alreadySubmitted: true, order: null };
    }

    // Return order info with all items
    const items = reviews.map(r => ({
      menuItemId: r.menuItemId,
      name: r.menuItemName,
      image: r.menuItemImage,
      category: r.menuItemCategory,
    }));

    return {
      valid: true,
      expired: false,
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
    reviews: Array<{
      menuItemId: string;
      rating: number;
      reviewText?: string;
      photoUrl?: string;
    }>;
    isAnonymous: boolean;
  }) {
    // Validate token
    const tokenReviews = await Review.find({ reviewToken: data.token });
    if (!tokenReviews || tokenReviews.length === 0) {
      throw new Error('Invalid review token');
    }

    const first = tokenReviews[0];
    if (first.reviewTokenExpiresAt && new Date(first.reviewTokenExpiresAt) < new Date()) {
      throw new Error('Review token has expired');
    }
    if (first.reviewTokenUsed) {
      throw new Error('Review already submitted');
    }

    // Process each item review
    for (const itemReview of data.reviews) {
      if (!itemReview.rating || itemReview.rating < 1 || itemReview.rating > 5) continue;

      const reviewDoc = tokenReviews.find(
        r => r.menuItemId.toString() === itemReview.menuItemId
      );
      if (!reviewDoc) continue;

      const sentiment = detectSentiment(itemReview.reviewText || '');

      reviewDoc.rating = itemReview.rating;
      reviewDoc.reviewText = (itemReview.reviewText || '').slice(0, 500);
      reviewDoc.photoUrl = itemReview.photoUrl || '';
      reviewDoc.isAnonymous = data.isAnonymous;
      reviewDoc.sentimentScore = sentiment.score;
      reviewDoc.sentimentFlags = sentiment.flags;
      reviewDoc.status = 'pending';

      await reviewDoc.save();
    }

    // Mark all token reviews as used
    await Review.updateMany(
      { reviewToken: data.token },
      { $set: { reviewTokenUsed: true } }
    );

    return { success: true, message: 'Thank you for your review!' };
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
    status?: string; rating?: number; flagged?: boolean;
    menuItemId?: string; search?: string;
    dateFrom?: string; dateTo?: string;
    page?: number; limit?: number;
  }) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (query.status) filter.status = query.status;
    if (query.rating) filter.rating = query.rating;
    if (query.flagged) filter.sentimentScore = 'flagged';
    if (query.menuItemId) filter.menuItemId = query.menuItemId;
    if (query.search) {
      filter.$or = [
        { guestName: { $regex: query.search, $options: 'i' } },
        { menuItemName: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (query.dateFrom || query.dateTo) {
      filter.createdAt = {};
      if (query.dateFrom) filter.createdAt.$gte = new Date(query.dateFrom);
      if (query.dateTo) filter.createdAt.$lte = new Date(query.dateTo);
    }

    // Only include reviews that have actually been submitted (have a rating)
    filter.rating = filter.rating || { $exists: true, $gte: 1 };

    const [reviews, totalCount] = await Promise.all([
      Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Review.countDocuments(filter),
    ]);

    return {
      reviews,
      pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) },
    };
  }

  async getAnalytics() {
    const reviewFilter = { rating: { $exists: true, $gte: 1 } };

    const [totalReviews, pendingCount, flaggedCount, anonymousCount, photoReviewCount] = await Promise.all([
      Review.countDocuments(reviewFilter),
      Review.countDocuments({ ...reviewFilter, status: 'pending' }),
      Review.countDocuments({ ...reviewFilter, sentimentScore: 'flagged' }),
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

    // Recent trend (last 30 days)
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

    // Top & lowest rated items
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
      { $sort: { avgRating: -1 } },
    ]);

    const topRatedItems = itemRatingAgg.slice(0, 5).map(i => ({
      menuItemId: i._id, name: i.name,
      avgRating: Math.round((i.avgRating || 0) * 10) / 10,
      reviewCount: i.reviewCount,
    }));
    const lowestRatedItems = itemRatingAgg.slice(-5).reverse().map(i => ({
      menuItemId: i._id, name: i.name,
      avgRating: Math.round((i.avgRating || 0) * 10) / 10,
      reviewCount: i.reviewCount,
    }));

    // Reply rate
    const repliedCount = await Review.countDocuments({ ...reviewFilter, 'adminReply.text': { $exists: true, $ne: '' } });
    const replyRate = totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 0;

    // SMS delivery rate
    const smsTotal = await Review.countDocuments({ reviewToken: { $exists: true } });
    const smsDelivered = await Review.countDocuments({ smsDeliveredAt: { $ne: null } });
    const smsDeliveryRate = smsTotal > 0 ? Math.round((smsDelivered / smsTotal) * 100) : 0;

    return {
      totalReviews, pendingCount, flaggedCount, averageRating,
      ratingDistribution, sentimentBreakdown, recentTrend,
      topRatedItems, lowestRatedItems,
      anonymousCount, photoReviewCount, replyRate, smsDeliveryRate,
    };
  }

  async updateReviewStatus(id: string, status: 'approved' | 'rejected' | 'featured') {
    const review = await Review.findById(id);
    if (!review) throw NotFoundError('Review');

    review.status = status;
    if (status === 'featured') {
      const maxOrder = await Review.findOne({ status: 'featured' }).sort({ featuredOrder: -1 });
      review.featuredOrder = (maxOrder?.featuredOrder || 0) + 1;
    }

    await review.save();
    return review;
  }

  async addAdminReply(id: string, text: string, replierName: string) {
    const review = await Review.findById(id);
    if (!review) throw NotFoundError('Review');

    review.adminReply = { text, repliedAt: new Date(), replierName };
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
    const ops = orderedIds.map((id, index) =>
      Review.findByIdAndUpdate(id, { featuredOrder: index })
    );
    await Promise.all(ops);
    return { success: true };
  }

  async deleteReview(id: string) {
    const review = await Review.findByIdAndDelete(id);
    if (!review) throw NotFoundError('Review');
    return { success: true };
  }

  // ─── SMS Trigger ────────────────────────────────────────

  async triggerReviewInvitation(orderId: string) {
    try {
      const order = await Order.findById(orderId);
      if (!order) {
        logger.error(`Review invitation: Order ${orderId} not found`);
        return;
      }

      const phone = order.guestPhone;
      const name = order.guestName || 'there';
      if (!phone) {
        logger.warn(`Review invitation: No phone for order ${orderId}`);
        return;
      }

      // Generate a single shared token for all items
      const token = uuidv4();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      // Get unique menu items from order
      const seenItems = new Set<string>();
      const uniqueItems: typeof order.items = [];
      for (const item of order.items) {
        const itemId = item.menuItem.toString();
        if (!seenItems.has(itemId)) {
          seenItems.add(itemId);
          uniqueItems.push(item);
        }
      }

      // Look up category names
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
          menuItemImage: (menuItem?.image) || '',
          menuItemCategory: categoryName,
          isVerifiedPurchase: true,
          status: 'pending',
          reviewToken: token,
          reviewTokenUsed: false,
          reviewTokenExpiresAt: expiresAt,
        });
      }

      // Build the review URL
      const baseUrl = env.CLIENT_URL || 'http://localhost:5174';
      const reviewUrl = `${baseUrl}/review?token=${token}`;

      const smsMsg = `Hi ${name}! 🍽️ Thanks for dining with METRO Kitchen. We hope you enjoyed your order #${order.orderNumber}! Take 1 minute to review your food and help us cook better: ${reviewUrl} Your feedback means the world to us. Thank you! 🙏`;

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

  private formatDisplayName(fullName: string): string {
    if (!fullName) return 'Customer';
    const parts = fullName.trim().split(' ');
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[parts.length - 1][0]}.`;
  }
}

export const reviewsService = new ReviewsService();
