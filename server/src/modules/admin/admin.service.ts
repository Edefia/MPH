import { User } from '../auth/auth.model.js';
import { Room, Bed, TenantRecord } from '../hostel/hostel.model.js';
import { Payment, Invoice, Expense } from '../finance/finance.model.js';
import { Order, MenuItem } from '../restaurant/restaurant.model.js';
import { Notification, Announcement } from '../portal/portal.model.js';
import { AuditLog } from '../../shared/middleware/audit.js';
import { UserRole, PaymentStatus, RoomStatus, BedStatus, TenantStatus } from '../../shared/config/constants.js';
import { createAuditLog } from '../../shared/middleware/audit.js';
import { NotFoundError, BadRequestError } from '../../shared/middleware/errorHandler.js';
import { paginationMeta, type PaginationQuery } from '../../shared/utils/pagination.js';
import { logger } from '../../shared/utils/logger.js';

class AdminService {
  // ─── System Dashboard ───────────────────────────────────
  async getSystemDashboard() {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const [
      totalUsers, activeUsers, totalRooms, occupiedRooms,
      monthlyRevenue, lastMonthRevenue, pendingPayments,
      todayOrders, totalMenuItems, totalExpenses,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Room.countDocuments({ isDeleted: false }),
      Room.countDocuments({ status: RoomStatus.OCCUPIED, isDeleted: false }),
      Payment.aggregate([{ $match: { status: PaymentStatus.COMPLETED, createdAt: { $gte: thisMonth } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Payment.aggregate([{ $match: { status: PaymentStatus.COMPLETED, createdAt: { $gte: lastMonth, $lt: thisMonth } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Payment.countDocuments({ status: PaymentStatus.PENDING }),
      Order.countDocuments({ createdAt: { $gte: new Date(now.setHours(0, 0, 0, 0)) } }),
      MenuItem.countDocuments({ isDeleted: false }),
      Expense.aggregate([{ $match: { date: { $gte: thisMonth } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    ]);

    const currentRevenue = monthlyRevenue[0]?.total || 0;
    const prevRevenue = lastMonthRevenue[0]?.total || 0;
    const revenueChange = prevRevenue > 0 ? (((currentRevenue - prevRevenue) / prevRevenue) * 100).toFixed(1) : '0';

    return {
      users: { total: totalUsers, active: activeUsers },
      hostel: { rooms: totalRooms, occupied: occupiedRooms, occupancyRate: totalRooms > 0 ? ((occupiedRooms / totalRooms) * 100).toFixed(1) : '0' },
      finance: {
        monthlyRevenue: currentRevenue,
        revenueChange: `${parseFloat(revenueChange) >= 0 ? '+' : ''}${revenueChange}%`,
        pendingPayments,
        expenses: totalExpenses[0]?.total || 0,
        profit: currentRevenue - (totalExpenses[0]?.total || 0),
      },
      restaurant: { todayOrders, menuItems: totalMenuItems },
    };
  }

  // ─── User Management ────────────────────────────────────
  async getUsers(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.role) query.role = filters.role;
    if (filters.isActive !== undefined) query.isActive = filters.isActive === 'true';
    if (filters.search) {
      query.$or = [
        { firstName: { $regex: filters.search, $options: 'i' } },
        { lastName: { $regex: filters.search, $options: 'i' } },
        { email: { $regex: filters.search, $options: 'i' } },
      ];
    }
    const [users, total] = await Promise.all([
      User.find(query).sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      User.countDocuments(query),
    ]);
    return { users, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async getUserById(id: string) {
    const user = await User.findById(id);
    if (!user) throw NotFoundError('User');
    return user;
  }

  async updateUserRole(userId: string, role: UserRole, adminId: string) {
    const user = await User.findByIdAndUpdate(userId, { role }, { new: true, runValidators: true });
    if (!user) throw NotFoundError('User');
    await createAuditLog({ userId: adminId, action: 'admin.change_role', resource: 'users', resourceId: userId, details: { newRole: role } });
    return user;
  }

  async toggleUserActive(userId: string, adminId: string) {
    const user = await User.findById(userId);
    if (!user) throw NotFoundError('User');
    user.isActive = !user.isActive;
    await user.save();
    await createAuditLog({ userId: adminId, action: user.isActive ? 'admin.activate_user' : 'admin.deactivate_user', resource: 'users', resourceId: userId });
    return user;
  }

  // ─── Audit Logs ─────────────────────────────────────────
  async getAuditLogs(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.userId) query.userId = filters.userId;
    if (filters.action) query.action = filters.action;
    if (filters.resource) query.resource = filters.resource;
    const [logs, total] = await Promise.all([
      AuditLog.find(query).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
      AuditLog.countDocuments(query),
    ]);
    return { logs, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  // ─── Settings ───────────────────────────────────────────
  async getSystemHealth() {
    const mongoStatus = await User.db.db?.admin().ping();
    return {
      status: 'healthy',
      mongodb: mongoStatus ? 'connected' : 'disconnected',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
    };
  }
}

export const adminService = new AdminService();
