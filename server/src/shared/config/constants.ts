// ─── System Constants ────────────────────────────────────────────
export const SYSTEM_NAME = 'Metro Plus Hostel';
export const API_VERSION = 'v1';
export const API_PREFIX = `/api/${API_VERSION}`;

// ─── Auth Constants ──────────────────────────────────────────────
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCK_DURATION_MINUTES = 30;
export const ARGON2_OPTIONS = {
  memoryCost: 65536,    // 64 MB
  timeCost: 3,
  parallelism: 4,
};
export const REFRESH_TOKEN_BYTES = 40;

// ─── Rate Limiting ───────────────────────────────────────────────
export const RATE_LIMIT = {
  GENERAL: { windowMs: 15 * 60 * 1000, max: 100 },      // 100 req / 15 min
  AUTH: { windowMs: 15 * 60 * 1000, max: 10 },           // 10 req / 15 min
  PAYMENT: { windowMs: 1 * 60 * 1000, max: 5 },          // 5 req / 1 min
};

// ─── Pagination ──────────────────────────────────────────────────
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

// ─── Roles ───────────────────────────────────────────────────────
export enum UserRole {
  ADMIN = 'admin',
  STAFF_RECEPTION = 'staff_reception',
  STAFF_KITCHEN = 'staff_kitchen',
  STAFF_SECURITY = 'staff_security',
  TENANT = 'tenant',
}

// ─── Tenant Status ───────────────────────────────────────────────
export enum TenantStatus {
  APPLIED = 'applied',
  APPROVED = 'approved',
  CHECKED_IN = 'checked_in',
  ACTIVE = 'active',
  CHECKED_OUT = 'checked_out',
  SUSPENDED = 'suspended',
}

// ─── Room Status ─────────────────────────────────────────────────
export enum RoomStatus {
  AVAILABLE = 'available',
  OCCUPIED = 'occupied',
  MAINTENANCE = 'maintenance',
  RESERVED = 'reserved',
}

// ─── Bed Status ──────────────────────────────────────────────────
export enum BedStatus {
  AVAILABLE = 'available',
  OCCUPIED = 'occupied',
  RESERVED = 'reserved',
  MAINTENANCE = 'maintenance',
}

// ─── Payment Status ──────────────────────────────────────────────
export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

// ─── Order Status ────────────────────────────────────────────────
export enum OrderStatus {
  PENDING = 'pending',
  PREPARING = 'preparing',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

// ─── Maintenance Status ──────────────────────────────────────────
export enum MaintenanceStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}

// ─── Notification Channels ───────────────────────────────────────
export enum NotificationChannel {
  IN_APP = 'in_app',
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
}

// ─── Priority Levels ─────────────────────────────────────────────
export enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}
