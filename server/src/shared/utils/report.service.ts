import cron from 'node-cron';
import { Order } from '../../modules/restaurant/restaurant.model.js';
import { env } from '../config/environment.js';
import { logger } from './logger.js';
import { sendEmail } from './emailService.js';

class ReportService {
  /**
   * Generates and sends the daily revenue report for the previous day.
   */
  async sendDailyRevenueReport() {
    try {
      const now = new Date();
      // Start of yesterday
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      // End of yesterday
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      const orders = await Order.find({
        createdAt: { $gte: start, $lt: end },
        $or: [
          { paymentStatus: 'paid' },
          { paymentMethod: 'cash', status: 'delivered' }
        ],
        status: { $ne: 'cancelled' }, // Exclude cancelled orders
      });

      let totalRevenue = 0;
      let momoRevenue = 0;
      let cashRevenue = 0;

      orders.forEach(order => {
        totalRevenue += order.total;
        if (order.paymentMethod === 'moolre') momoRevenue += order.total;
        if (order.paymentMethod === 'cash') cashRevenue += order.total;
      });

      const reportDate = start.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

      const emailHtml = `
        <h2>Metro Plus Kitchen - Daily Revenue Report</h2>
        <p><strong>Date:</strong> ${reportDate}</p>
        <hr />
        <h3>Summary</h3>
        <ul>
          <li><strong>Total Orders:</strong> ${orders.length}</li>
          <li><strong>Total Revenue:</strong> GHS ${totalRevenue.toFixed(2)}</li>
        </ul>
        <h3>Breakdown</h3>
        <ul>
          <li><strong>Mobile Money (Moolre):</strong> GHS ${momoRevenue.toFixed(2)}</li>
          <li><strong>Cash:</strong> GHS ${cashRevenue.toFixed(2)}</li>
        </ul>
        <p><em>Generated automatically by Metro Plus System.</em></p>
      `;

      const recipients = env.STAFF_ORDER_EMAILS ? env.STAFF_ORDER_EMAILS.split(',').map(e => e.trim()) : [];
      if (recipients.length === 0) {
        logger.warn('No STAFF_ORDER_EMAILS configured for daily revenue report.');
        return;
      }

      await sendEmail({
        to: recipients,
        subject: `Daily Revenue Report - ${reportDate}`,
        html: emailHtml,
      });

      logger.info(`Daily revenue report sent successfully to ${recipients.join(', ')}`);
    } catch (error) {
      logger.error('Failed to send daily revenue report:', error);
    }
  }

  /**
   * Initializes cron jobs for the application.
   */
  initCronJobs() {
    // Run at 01:00 AM every day
    cron.schedule('0 1 * * *', () => {
      logger.info('Running scheduled task: Daily Revenue Report');
      this.sendDailyRevenueReport();
    });
    
    logger.info('Cron jobs initialized: Daily Revenue Report scheduled for 01:00 AM.');
  }
}

export const reportService = new ReportService();
