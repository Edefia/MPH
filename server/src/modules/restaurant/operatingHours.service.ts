import moment from 'moment-timezone';
import type { Server } from 'socket.io';
import app from '../../app.js';
import { logger } from '../../shared/utils/logger.js';
import {
  DEFAULT_WEEKLY_SCHEDULE,
  OperatingHours,
  type IOperatingHours,
  type IWeeklyScheduleDay,
} from './operatingHours.model.js';
import { Venue, type IVenue } from './venue.model.js';

export type OperatingStatus = 'open' | 'closed' | 'paused' | 'opening_soon';

export interface CalculatedStatus {
  isOpen: boolean;
  operatingStatus: OperatingStatus;
  nextChangeAt?: Date;
  reason: 'auto-schedule' | 'special-date' | 'pause' | 'manual-override';
  message: string;
}

const sameDateInTimezone = (date: Date, target: moment.Moment, timezone: string) =>
  moment(date).tz(timezone).format('YYYY-MM-DD') === target.format('YYYY-MM-DD');

export async function ensureOperatingHours(restaurantId: IVenue['_id']): Promise<IOperatingHours> {
  let config = await OperatingHours.findOne({ restaurantId });

  if (!config) {
    config = await OperatingHours.create({ restaurantId });
    return config;
  }

  const existingByDay = new Map(
    (config.weeklySchedule || []).map((day) => [day.day, {
      day: day.day,
      isOpen: day.isOpen,
      openTime: day.openTime,
      closeTime: day.closeTime,
      lastOrderCutoffMinutes: day.lastOrderCutoffMinutes,
      is24Hours: day.is24Hours,
    }])
  );
  const normalized = DEFAULT_WEEKLY_SCHEDULE.map((defaultDay) => ({
    ...defaultDay,
    ...(existingByDay.get(defaultDay.day) || {}),
    day: defaultDay.day,
  }));

  const currentDays = (config.weeklySchedule || []).map((day) => day.day).join(',');
  const normalizedDays = normalized.map((day) => day.day).join(',');
  if (config.weeklySchedule?.length !== 7 || currentDays !== normalizedDays) {
    config.weeklySchedule = normalized as IWeeklyScheduleDay[];
    await config.save();
  }

  return config;
}

function getDayConfig(config: IOperatingHours, date: moment.Moment) {
  const timezone = config.timezone || 'Africa/Accra';
  const specialDate = config.specialDates.find((entry) =>
    sameDateInTimezone(entry.date, date, timezone)
  );

  if (specialDate) {
    return { dayConfig: specialDate, reason: 'special-date' as const };
  }

  const day = date.format('dddd').toLowerCase();
  return {
    dayConfig: config.weeklySchedule.find((entry) => entry.day === day),
    reason: 'auto-schedule' as const,
  };
}

function calculateNextOpenTime(config: IOperatingHours, now: moment.Moment): Date | undefined {
  const timezone = config.timezone || 'Africa/Accra';

  for (let offset = 0; offset <= 7; offset += 1) {
    const candidateDate = now.clone().add(offset, 'days');
    const { dayConfig } = getDayConfig(config, candidateDate);
    if (!dayConfig?.isOpen) continue;

    if ('is24Hours' in dayConfig && dayConfig.is24Hours) {
      const start = candidateDate.clone().startOf('day');
      if (start.isAfter(now)) return start.toDate();
      continue;
    }

    const openTime = moment.tz(
      `${candidateDate.format('YYYY-MM-DD')} ${dayConfig.openTime || '00:00'}`,
      'YYYY-MM-DD HH:mm',
      timezone
    );
    if (openTime.isAfter(now)) return openTime.toDate();
  }

  return undefined;
}

export async function calculateStatus(
  config: IOperatingHours,
  venue: IVenue,
  now = moment().tz(config.timezone || 'Africa/Accra')
): Promise<CalculatedStatus> {
  const timezone = config.timezone || 'Africa/Accra';

  if (config.temporaryPause?.isActive) {
    const resumeAt = config.temporaryPause.resumeAt;
    if (resumeAt && moment(resumeAt).isSameOrBefore(now)) {
      config.temporaryPause = {
        isActive: false,
        resumeAt: null,
        pausedAt: null,
        reason: '',
      };
      await config.save();
      logger.info(`Auto-pause lifted for restaurant ${venue._id}`);
    } else {
      return {
        isOpen: false,
        operatingStatus: 'paused',
        nextChangeAt: resumeAt || undefined,
        reason: 'pause',
        message: config.temporaryPause.reason || "We're taking a short break 🍳",
      };
    }
  }

  if (venue.manualOverride || !config.autoCloseEnabled) {
    return {
      isOpen: venue.isOpen,
      operatingStatus: venue.isOpen ? 'open' : 'closed',
      nextChangeAt: undefined,
      reason: 'manual-override',
      message: venue.isOpen ? 'Restaurant is open manually' : 'Restaurant is closed manually',
    };
  }

  const { dayConfig, reason } = getDayConfig(config, now);
  if (!dayConfig?.isOpen) {
    const nextOpen = calculateNextOpenTime(config, now);
    return {
      isOpen: false,
      operatingStatus: 'closed',
      nextChangeAt: nextOpen,
      reason,
      message: nextOpen
        ? `Restaurant closed — reopens at ${moment(nextOpen).tz(timezone).format('HH:mm on dddd')}`
        : 'Restaurant is currently closed.',
    };
  }

  if ('is24Hours' in dayConfig && dayConfig.is24Hours) {
    return {
      isOpen: true,
      operatingStatus: 'open',
      nextChangeAt: now.clone().add(1, 'day').startOf('day').toDate(),
      reason,
      message: 'Restaurant is open 24 hours today.',
    };
  }

  const date = now.format('YYYY-MM-DD');
  const openTime = moment.tz(`${date} ${dayConfig.openTime}`, 'YYYY-MM-DD HH:mm', timezone);
  const closeTime = moment.tz(`${date} ${dayConfig.closeTime}`, 'YYYY-MM-DD HH:mm', timezone);
  const cutoffMinutes = 'lastOrderCutoffMinutes' in dayConfig
    ? dayConfig.lastOrderCutoffMinutes ?? 15
    : 15;
  const lastOrderTime = closeTime.clone().subtract(cutoffMinutes, 'minutes');
  const openingSoonTime = openTime.clone().subtract(config.openingSoonThresholdMinutes, 'minutes');

  if (now.isSameOrAfter(openTime) && now.isBefore(lastOrderTime)) {
    return {
      isOpen: true,
      operatingStatus: 'open',
      nextChangeAt: lastOrderTime.toDate(),
      reason,
      message: `We are open until ${closeTime.format('HH:mm')}`,
    };
  }

  if (now.isSameOrAfter(openingSoonTime) && now.isBefore(openTime)) {
    return {
      isOpen: false,
      operatingStatus: 'opening_soon',
      nextChangeAt: openTime.toDate(),
      reason,
      message: `Opening soon at ${openTime.format('HH:mm')}`,
    };
  }

  const nextOpen = calculateNextOpenTime(config, now.clone().add(1, 'minute'));
  return {
    isOpen: false,
    operatingStatus: 'closed',
    nextChangeAt: nextOpen,
    reason,
    message: nextOpen
      ? `Restaurant closed — reopens at ${moment(nextOpen).tz(timezone).format('HH:mm on dddd')}`
      : 'Kitchen is closed for new orders.',
  };
}

export function emitStatusChange(venue: IVenue, status: CalculatedStatus) {
  const io: Server | undefined = app.get('io');
  if (!io) return;

  io.emit('restaurant:status-changed', {
    restaurantId: venue._id,
    isOpen: status.isOpen,
    operatingStatus: status.operatingStatus,
    reason: status.reason,
    nextChangeAt: status.nextChangeAt || null,
    message: status.message,
  });
}

export async function recalculateAndApplyStatus(
  config: IOperatingHours,
  options: { forceEmit?: boolean } = {}
) {
  const venue = await Venue.findById(config.restaurantId);
  if (!venue) return null;

  const status = await calculateStatus(config, venue);
  const previousNextChange = venue.nextStatusChange?.getTime();
  const nextChange = status.nextChangeAt?.getTime();
  const changed =
    venue.isOpen !== status.isOpen ||
    venue.operatingStatus !== status.operatingStatus ||
    previousNextChange !== nextChange;

  if (changed) {
    venue.isOpen = status.isOpen;
    venue.operatingStatus = status.operatingStatus;
    venue.nextStatusChange = status.nextChangeAt;
    await venue.save();

    config.lastAutoUpdate = new Date();
    await config.save();

    logger.info(
      `Status changed for restaurant ${venue._id}: ${status.operatingStatus} (${status.isOpen ? 'Open' : 'Closed'})`
    );
  }

  if (changed || options.forceEmit) emitStatusChange(venue, status);
  return { venue, status, changed };
}

export async function getCurrentRestaurantStatus() {
  const venue = await Venue.findOne();
  if (!venue) return null;

  const config = await ensureOperatingHours(venue._id);
  const applied = await recalculateAndApplyStatus(config);

  return { venue: applied?.venue || venue, config };
}

export async function runAutoCloseTick() {
  const configs = await OperatingHours.find({
    $or: [
      { autoCloseEnabled: true },
      { 'temporaryPause.isActive': true },
    ],
  });
  for (const config of configs) {
    await recalculateAndApplyStatus(config);
  }
}
