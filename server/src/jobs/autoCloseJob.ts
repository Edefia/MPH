import cron from 'node-cron';
import { logger } from '../shared/utils/logger.js';
import { runAutoCloseTick } from '../modules/restaurant/operatingHours.service.js';

export const startAutoCloseJob = () => {
  cron.schedule('* * * * *', async () => {
    try {
      await runAutoCloseTick();
    } catch (error) {
      logger.error('Error in autoCloseJob:', error);
    }
  });
};
