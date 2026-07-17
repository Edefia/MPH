import cron from 'node-cron';
import moment from 'moment-timezone';
import { OperatingHours } from '../modules/restaurant/operatingHours.model.js';
import { Venue } from '../modules/restaurant/venue.model.js';
import { logger } from '../shared/utils/logger.js';
import app from '../app.js';
import { Server } from 'socket.io';

export const startAutoCloseJob = () => {
  cron.schedule('* * * * *', async () => {
    try {
      const operatingHoursDocs = await OperatingHours.find({ autoCloseEnabled: true });

      for (const config of operatingHoursDocs) {
        const venue = await Venue.findById(config.restaurantId);
        if (!venue) continue;

        // Skip if manual override is active
        if (venue.manualOverride) continue;

        const now = moment().tz(config.timezone || 'Africa/Accra');
        const todayStr = now.format('YYYY-MM-DD');
        const dayOfWeek = now.format('dddd').toLowerCase() as 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

        let newStatus: 'open' | 'closed' | 'paused' | 'opening_soon' = 'closed';
        let nextChangeAt: Date | undefined;
        let isOpen = false;
        let reason = 'auto-schedule';
        let message = '';

        // Check temporary pause
        if (config.temporaryPause && config.temporaryPause.isActive) {
          if (config.temporaryPause.resumeAt && moment(config.temporaryPause.resumeAt).isSameOrBefore(now)) {
            // Pause expired
            config.temporaryPause.isActive = false;
            config.temporaryPause.resumeAt = null;
            config.temporaryPause.pausedAt = null;
            logger.info(`Auto-pause lifted for restaurant ${venue._id}`);
            await config.save();
          } else {
            // Still paused
            newStatus = 'paused';
            isOpen = false;
            reason = 'pause';
            message = config.temporaryPause.reason || "We're taking a short break 🍳";
            nextChangeAt = config.temporaryPause.resumeAt || undefined;
            
            await applyStatusChange(venue, config, isOpen, newStatus, nextChangeAt, reason, message);
            continue;
          }
        }

        // Determine today's config
        let todayConfig = config.specialDates.find(d => moment(d.date).tz(config.timezone).format('YYYY-MM-DD') === todayStr);
        if (todayConfig) {
          reason = 'special-date';
        } else {
          todayConfig = config.weeklySchedule.find(d => d.day === dayOfWeek) as any;
        }

        if (!todayConfig || !todayConfig.isOpen) {
          newStatus = 'closed';
          isOpen = false;
          // Calculate next open time by looking ahead 7 days max
          nextChangeAt = calculateNextOpenTime(config, now);
          message = `Restaurant closed automatically — reopens at ${moment(nextChangeAt).tz(config.timezone).format('HH:mm on dddd')}`;
        } else if ((todayConfig as any).is24Hours) {
          newStatus = 'open';
          isOpen = true;
          message = 'Restaurant is open 24 hours today.';
        } else {
          // Normal open/close logic
          const openTime = moment.tz(`${todayStr} ${todayConfig.openTime}`, 'YYYY-MM-DD HH:mm', config.timezone);
          const closeTime = moment.tz(`${todayStr} ${todayConfig.closeTime}`, 'YYYY-MM-DD HH:mm', config.timezone);
          
          if (closeTime.isSameOrBefore(openTime)) {
            closeTime.add(1, 'day'); // handles passing midnight
          }

          const cutoffMinutes = (todayConfig as any).lastOrderCutoffMinutes ?? 15;
          const lastOrderTime = closeTime.clone().subtract(cutoffMinutes, 'minutes');
          const openingSoonTime = openTime.clone().subtract(config.openingSoonThresholdMinutes, 'minutes');

          if (now.isSameOrAfter(openTime) && now.isBefore(lastOrderTime)) {
            newStatus = 'open';
            isOpen = true;
            nextChangeAt = lastOrderTime.toDate();
            message = `We are open until ${closeTime.format('HH:mm')}`;
          } else if (now.isSameOrAfter(openingSoonTime) && now.isBefore(openTime)) {
            newStatus = 'opening_soon';
            isOpen = false;
            nextChangeAt = openTime.toDate();
            message = `Opening soon at ${openTime.format('HH:mm')}`;
          } else if (now.isSameOrAfter(lastOrderTime) && now.isBefore(closeTime)) {
            // After last order, but before close -> closed
            newStatus = 'closed';
            isOpen = false;
            nextChangeAt = closeTime.toDate();
            message = 'Kitchen is closed for new orders today.';
          } else {
             // We are before openingSoonTime or after closeTime
             newStatus = 'closed';
             isOpen = false;
             if (now.isBefore(openingSoonTime)) {
               nextChangeAt = openTime.toDate();
             } else {
               nextChangeAt = calculateNextOpenTime(config, now);
             }
             if (nextChangeAt) {
               message = `Restaurant closed — reopens at ${moment(nextChangeAt).tz(config.timezone).format('HH:mm on dddd')}`;
             }
          }
        }

        await applyStatusChange(venue, config, isOpen, newStatus, nextChangeAt, reason, message);
      }
    } catch (error) {
      logger.error('Error in autoCloseJob:', error);
    }
  });
};

async function applyStatusChange(venue: any, config: any, isOpen: boolean, newStatus: string, nextChangeAt: Date | undefined, reason: string, message: string) {
  if (venue.isOpen !== isOpen || venue.operatingStatus !== newStatus || (venue.nextStatusChange?.getTime() !== nextChangeAt?.getTime())) {
    venue.isOpen = isOpen;
    venue.operatingStatus = newStatus;
    venue.nextStatusChange = nextChangeAt;
    
    await venue.save();
    
    config.lastAutoUpdate = new Date();
    await config.save();
    
    logger.info(`Status changed for restaurant ${venue._id}: ${newStatus} (${isOpen ? 'Open' : 'Closed'})`);
    
    const io: Server = app.get('io');
    if (io) {
      io.to(`restaurant:${venue._id}`).emit('restaurant:status-changed', {
        restaurantId: venue._id,
        isOpen,
        operatingStatus: newStatus,
        reason,
        nextChangeAt,
        message
      });
      // Fallback emit globally just in case frontend isn't using rooms yet
      io.emit('restaurant:status-changed', {
        restaurantId: venue._id,
        isOpen,
        operatingStatus: newStatus,
        reason,
        nextChangeAt,
        message
      });
    }
  }
}

function calculateNextOpenTime(config: any, now: moment.Moment): Date | undefined {
  const currentMoment = now.clone();
  
  for (let i = 0; i <= 7; i++) {
    const checkDate = currentMoment.clone().add(i, 'days');
    const checkDateStr = checkDate.format('YYYY-MM-DD');
    const dayOfWeek = checkDate.format('dddd').toLowerCase() as string;

    let dayConfig = config.specialDates.find((d: any) => moment(d.date).tz(config.timezone).format('YYYY-MM-DD') === checkDateStr);
    if (!dayConfig) {
      dayConfig = config.weeklySchedule.find((d: any) => d.day === dayOfWeek);
    }

    if (dayConfig && dayConfig.isOpen) {
      if ((dayConfig as any).is24Hours) {
        return checkDate.startOf('day').toDate();
      }
      
      const openTime = moment.tz(`${checkDateStr} ${dayConfig.openTime}`, 'YYYY-MM-DD HH:mm', config.timezone);
      
      // If we are looking at today, ensure the open time is in the future
      if (i === 0 && openTime.isSameOrBefore(now)) {
         continue; // skip today because it already opened and presumably closed
      }
      return openTime.toDate();
    }
  }
  
  return undefined;
}
