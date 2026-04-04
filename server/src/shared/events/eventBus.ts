import { EventEmitter } from 'events';
import { logger } from '../utils/logger.js';

/**
 * System-wide event types for inter-module communication
 */
export enum SystemEvents {
  // Auth Events
  USER_REGISTERED = 'user.registered',
  USER_LOGIN = 'user.login',
  USER_LOGOUT = 'user.logout',
  USER_UPDATED = 'user.updated',
  PASSWORD_RESET = 'password.reset',

  // Hostel Events
  TENANT_APPLIED = 'tenant.applied',
  TENANT_APPROVED = 'tenant.approved',
  TENANT_CHECKED_IN = 'tenant.checked_in',
  TENANT_CHECKED_OUT = 'tenant.checked_out',
  ROOM_ALLOCATED = 'room.allocated',
  ROOM_DEALLOCATED = 'room.deallocated',
  MAINTENANCE_CREATED = 'maintenance.created',
  MAINTENANCE_UPDATED = 'maintenance.updated',
  COMPLAINT_FILED = 'complaint.filed',

  // Finance Events
  PAYMENT_INITIATED = 'payment.initiated',
  PAYMENT_COMPLETED = 'payment.completed',
  PAYMENT_FAILED = 'payment.failed',
  INVOICE_GENERATED = 'invoice.generated',
  EXPENSE_RECORDED = 'expense.recorded',

  // Restaurant Events
  ORDER_PLACED = 'order.placed',
  ORDER_PREPARING = 'order.preparing',
  ORDER_READY = 'order.ready',
  ORDER_DELIVERED = 'order.delivered',
  ORDER_COMPLETED = 'order.completed',
  ORDER_CANCELLED = 'order.cancelled',
  STOCK_LOW = 'stock.low',
  STOCK_OUT = 'stock.out',

  // Portal Events
  NOTIFICATION_SENT = 'notification.sent',
  ANNOUNCEMENT_CREATED = 'announcement.created',
  ANNOUNCEMENT_POSTED = 'announcement.posted',
  EVENT_CREATED = 'event.created',
  REQUEST_CREATED = 'request.created',
  REQUEST_RESOLVED = 'request.resolved',

  // Admin Events
  SYSTEM_CONFIG_UPDATED = 'system.config.updated',
  USER_ROLE_CHANGED = 'user.role.changed',
  USER_SUSPENDED = 'user.suspended',

  // WiFi Events
  WIFI_ACCESS_GRANTED = 'wifi.access.granted',
  WIFI_ACCESS_REVOKED = 'wifi.access.revoked',
  WIFI_VOUCHER_ACTIVATED = 'wifi.voucher.activated',
  DEVICE_REGISTERED = 'device.registered',
}

/**
 * EventBus — Centralized event system for inter-module communication.
 * Built on Node.js EventEmitter with logging and error handling.
 */
class EventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50); // Allow many module listeners
  }

  /**
   * Emit an event with payload
   */
  publish<T = unknown>(event: SystemEvents, payload: T): void {
    logger.debug(`📡 Event: ${event}`, { payload });
    this.emit(event, payload);
  }

  /**
   * Subscribe to an event
   */
  subscribe<T = unknown>(
    event: SystemEvents,
    handler: (payload: T) => void | Promise<void>
  ): void {
    this.on(event, async (payload: T) => {
      try {
        await handler(payload);
      } catch (error) {
        logger.error(`Event handler error for ${event}:`, error);
      }
    });
    logger.debug(`📡 Subscribed to: ${event}`);
  }

  /**
   * Subscribe to an event once
   */
  subscribeOnce<T = unknown>(
    event: SystemEvents,
    handler: (payload: T) => void | Promise<void>
  ): void {
    this.once(event, async (payload: T) => {
      try {
        await handler(payload);
      } catch (error) {
        logger.error(`Event handler error for ${event}:`, error);
      }
    });
  }
}

// ─── Singleton ──────────────────────────────────────────────
export const eventBus = new EventBus();
