import cron from 'node-cron';
import { logger } from '../shared/utils/logger.js';
import { reviewsService } from '../modules/reviews/reviews.service.js';

/** Recalculate MenuItem averageRating / reviewCount hourly for recently updated reviews */
export const startReviewRatingsJob = () => {
  cron.schedule('0 * * * *', async () => {
    try {
      await reviewsService.recalculateRecentMenuItemRatings(1);
    } catch (error) {
      logger.error('Error in reviewRatingsJob:', error);
    }
  });

  logger.info('Review ratings aggregation job scheduled (hourly)');
};
