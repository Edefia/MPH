import { Request, Response, NextFunction } from 'express';
import { Venue } from './venue.model.js';
import { apiResponse } from '../../shared/utils/apiResponse.js';
import { AppError } from '../../shared/middleware/errorHandler.js';
import moment from 'moment-timezone';
import {
  emitStatusChange,
  ensureOperatingHours,
  getCurrentRestaurantStatus,
  recalculateAndApplyStatus,
  type CalculatedStatus,
} from './operatingHours.service.js';
import type { IWeeklyScheduleDay } from './operatingHours.model.js';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const VALID_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function validateSchedule(schedule: IWeeklyScheduleDay[]) {
  if (!Array.isArray(schedule) || schedule.length !== 7) {
    throw new AppError('Weekly schedule must contain all 7 days', 400);
  }

  const days = schedule.map((entry) => entry.day);
  if (new Set(days).size !== 7 || VALID_DAYS.some((day) => !days.includes(day as IWeeklyScheduleDay['day']))) {
    throw new AppError('Weekly schedule must contain each day exactly once', 400);
  }

  for (const entry of schedule) {
    if (!entry.isOpen || entry.is24Hours) continue;
    if (!TIME_PATTERN.test(entry.openTime) || !TIME_PATTERN.test(entry.closeTime)) {
      throw new AppError(`Invalid time for ${entry.day}. Use HH:MM format`, 400);
    }
    if (entry.closeTime <= entry.openTime) {
      throw new AppError(`Closing time must be after opening time on ${entry.day}`, 400);
    }
    if (entry.lastOrderCutoffMinutes < 0 || entry.lastOrderCutoffMinutes > 120) {
      throw new AppError(`Last-order cutoff for ${entry.day} must be between 0 and 120 minutes`, 400);
    }
  }
}

function validateSpecialDateInput(body: any, timezone: string) {
  const { date, label, isOpen, openTime, closeTime } = body;
  if (!date || !label?.trim()) throw new AppError('Date and label are required', 400);

  const parsedDate = moment.tz(date, 'YYYY-MM-DD', true, timezone);
  if (!parsedDate.isValid()) throw new AppError('Enter a valid date', 400);
  if (parsedDate.isBefore(moment().tz(timezone).startOf('day'))) {
    throw new AppError('Special dates cannot be in the past', 400);
  }

  if (isOpen) {
    if (!TIME_PATTERN.test(openTime) || !TIME_PATTERN.test(closeTime)) {
      throw new AppError('Open and close times must use HH:MM format', 400);
    }
    if (closeTime <= openTime) throw new AppError('Closing time must be after opening time', 400);
  }

  return {
    date: parsedDate.startOf('day').toDate(),
    label: label.trim(),
    isOpen: Boolean(isOpen),
    openTime: isOpen ? openTime : undefined,
    closeTime: isOpen ? closeTime : undefined,
  };
}

class OperatingHoursController {
  // Admin Endpoints
  async getOperatingHours(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);
      const config = await ensureOperatingHours(venue._id);

      apiResponse({ res, message: 'Operating hours retrieved', data: { operatingHours: config } });
    } catch (error) {
      next(error);
    }
  }

  async updateOperatingHours(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);

      const { autoCloseEnabled, timezone, weeklySchedule, openingSoonThresholdMinutes } = req.body;
      const config = await ensureOperatingHours(venue._id);

      if (timezone !== undefined && !moment.tz.zone(timezone)) {
        throw new AppError('Invalid IANA timezone', 400);
      }
      if (weeklySchedule !== undefined) validateSchedule(weeklySchedule);
      if (
        openingSoonThresholdMinutes !== undefined &&
        (Number(openingSoonThresholdMinutes) < 0 || Number(openingSoonThresholdMinutes) > 240)
      ) {
        throw new AppError('Opening-soon threshold must be between 0 and 240 minutes', 400);
      }

      if (autoCloseEnabled !== undefined) {
        config.autoCloseEnabled = Boolean(autoCloseEnabled);
        venue.manualOverride = !config.autoCloseEnabled;
        await venue.save();
      }
      if (timezone !== undefined) config.timezone = timezone;
      if (weeklySchedule !== undefined) config.weeklySchedule = weeklySchedule;
      if (openingSoonThresholdMinutes !== undefined) {
        config.openingSoonThresholdMinutes = Number(openingSoonThresholdMinutes);
      }
      await config.save();
      await recalculateAndApplyStatus(config, { forceEmit: true });

      apiResponse({ res, message: 'Operating hours updated', data: { operatingHours: config } });
    } catch (error) {
      next(error);
    }
  }

  async addSpecialDate(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);

      const config = await ensureOperatingHours(venue._id);
      const newSpecialDate = validateSpecialDateInput(req.body, config.timezone);
      const dateKey = moment(newSpecialDate.date).tz(config.timezone).format('YYYY-MM-DD');
      const duplicate = config.specialDates.some(
        (entry) => moment(entry.date).tz(config.timezone).format('YYYY-MM-DD') === dateKey
      );
      if (duplicate) throw new AppError('A special-date override already exists for this date', 409);

      config.specialDates.push(newSpecialDate);
      await config.save();
      await recalculateAndApplyStatus(config, { forceEmit: true });

      const created = config.specialDates[config.specialDates.length - 1];
      apiResponse({ res, message: 'Special date added', data: { specialDate: created } });
    } catch (error) {
      next(error);
    }
  }

  async updateSpecialDate(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);
      const config = await ensureOperatingHours(venue._id);
      const index = config.specialDates.findIndex((entry) => entry._id?.toString() === req.params.dateId);
      if (index < 0) throw new AppError('Special date not found', 404);

      const updated = validateSpecialDateInput(req.body, config.timezone);
      const dateKey = moment(updated.date).tz(config.timezone).format('YYYY-MM-DD');
      const duplicate = config.specialDates.some(
        (entry, entryIndex) =>
          entryIndex !== index &&
          moment(entry.date).tz(config.timezone).format('YYYY-MM-DD') === dateKey
      );
      if (duplicate) throw new AppError('A special-date override already exists for this date', 409);

      config.specialDates[index].date = updated.date;
      config.specialDates[index].label = updated.label;
      config.specialDates[index].isOpen = updated.isOpen;
      config.specialDates[index].openTime = updated.openTime;
      config.specialDates[index].closeTime = updated.closeTime;
      await config.save();
      await recalculateAndApplyStatus(config, { forceEmit: true });
      apiResponse({ res, message: 'Special date updated', data: { specialDate: config.specialDates[index] } });
    } catch (error) {
      next(error);
    }
  }

  async removeSpecialDate(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);

      const config = await ensureOperatingHours(venue._id);

      config.specialDates = config.specialDates.filter(d => d._id?.toString() !== req.params.dateId);
      await config.save();
      await recalculateAndApplyStatus(config, { forceEmit: true });

      apiResponse({ res, message: 'Special date removed' });
    } catch (error) {
      next(error);
    }
  }

  async pauseOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);

      const config = await ensureOperatingHours(venue._id);

      const { durationMinutes, reason } = req.body;
      const mins = Number(durationMinutes);
      if (!Number.isFinite(mins) || mins < 1 || mins > 480) {
        throw new AppError('Pause duration must be between 1 and 480 minutes', 400);
      }
      
      const now = new Date();
      const resumeAt = new Date(now.getTime() + mins * 60000);

      config.temporaryPause = {
        isActive: true,
        resumeAt,
        pausedAt: now,
        reason: reason || ''
      };
      await config.save();
      venue.manualOverride = false;
      await venue.save();
      await recalculateAndApplyStatus(config, { forceEmit: true });

      apiResponse({ res, message: 'Orders paused', data: { temporaryPause: config.temporaryPause } });
    } catch (error) {
      next(error);
    }
  }

  async cancelPause(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);

      const config = await ensureOperatingHours(venue._id);

      config.temporaryPause = { isActive: false, resumeAt: null, reason: '', pausedAt: null };
      await config.save();
      await recalculateAndApplyStatus(config, { forceEmit: true });
      
      apiResponse({ res, message: 'Pause cancelled' });
    } catch (error) {
      next(error);
    }
  }

  async setManualOverride(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);

      const { isOpen } = req.body;
      if (typeof isOpen !== 'boolean') throw new AppError('isOpen must be a boolean', 400);
      venue.manualOverride = true;
      venue.isOpen = isOpen;
      venue.operatingStatus = venue.isOpen ? 'open' : 'closed';
      venue.nextStatusChange = undefined;
      await venue.save();
      emitStatusChange(venue, {
        isOpen: venue.isOpen,
        operatingStatus: venue.operatingStatus,
        reason: 'manual-override',
        message: venue.isOpen ? 'Restaurant is open manually' : 'Restaurant is closed manually',
      } satisfies CalculatedStatus);

      apiResponse({ res, message: 'Manual override set', data: { isOpen: venue.isOpen } });
    } catch (error) {
      next(error);
    }
  }

  async clearManualOverride(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);

      venue.manualOverride = false;
      await venue.save();
      const config = await ensureOperatingHours(venue._id);
      await recalculateAndApplyStatus(config, { forceEmit: true });

      apiResponse({ res, message: 'Manual override cleared' });
    } catch (error) {
      next(error);
    }
  }

  // Public Endpoints
  async getStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const current = await getCurrentRestaurantStatus();
      if (!current) throw new AppError('Venue not found', 404);
      const { venue, config } = current;
      
      let openTime = null;
      let closeTime = null;
      let lastOrderTime = null;
      let todaySchedule = null;
      let openingMessage = '';
      let closingMessage = '';

      if (config) {
        const now = moment().tz(config.timezone);
        const todayStr = now.format('YYYY-MM-DD');
        const dayOfWeek = now.format('dddd').toLowerCase();

        let dayConfig = config.specialDates.find(d => moment(d.date).tz(config.timezone).format('YYYY-MM-DD') === todayStr);
        if (dayConfig) {
          todaySchedule = { isSpecialDate: true, label: dayConfig.label, isOpen: dayConfig.isOpen, openTime: dayConfig.openTime, closeTime: dayConfig.closeTime };
        } else {
          dayConfig = config.weeklySchedule.find(d => d.day === dayOfWeek) as any;
          todaySchedule = { isOpen: dayConfig?.isOpen, openTime: dayConfig?.openTime, closeTime: dayConfig?.closeTime, is24Hours: (dayConfig as any)?.is24Hours };
        }

        if (dayConfig && dayConfig.isOpen && !(dayConfig as any).is24Hours) {
          openTime = dayConfig.openTime;
          closeTime = dayConfig.closeTime;
          const cutoffMinutes = (dayConfig as any).lastOrderCutoffMinutes ?? 15;
          const ct = moment.tz(`${todayStr} ${closeTime}`, 'YYYY-MM-DD HH:mm', config.timezone);
          lastOrderTime = ct.subtract(cutoffMinutes, 'minutes').format('HH:mm');
          
          openingMessage = `We open at ${openTime} today`;
          closingMessage = `Last orders at ${lastOrderTime}`;
        }
      }

      apiResponse({ res, message: 'Status retrieved', data: {
        isOpen: venue.isOpen,
        operatingStatus: venue.operatingStatus,
        nextChangeAt: venue.nextStatusChange,
        openTime,
        closeTime,
        lastOrderTime,
        isTemporarilyPaused: config?.temporaryPause?.isActive || false,
        pauseResumesAt: config?.temporaryPause?.resumeAt || null,
        pauseReason: config?.temporaryPause?.reason || null,
        isManualOverride: venue.manualOverride,
        openingMessage,
        closingMessage,
        todaySchedule
      } });
    } catch (error) {
      next(error);
    }
  }

  async getWeek(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await Venue.findOne();
      if (!venue) throw new AppError('Venue not found', 404);

      const config = await ensureOperatingHours(venue._id);

      const weeklySchedule = config.weeklySchedule.map((day) => ({
        day: day.day,
        isOpen: day.isOpen,
        openTime: day.openTime,
        closeTime: day.closeTime,
        lastOrderCutoffMinutes: day.lastOrderCutoffMinutes,
        is24Hours: day.is24Hours,
        formattedHours: !day.isOpen
          ? 'Closed'
          : day.is24Hours
            ? 'Open 24 hours'
            : `${day.openTime} – ${day.closeTime}`,
      }));
      apiResponse({ res, message: 'Weekly schedule retrieved', data: { weeklySchedule } });
    } catch (error) {
      next(error);
    }
  }
}

export const operatingHoursController = new OperatingHoursController();
