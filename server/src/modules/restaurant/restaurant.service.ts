import { MenuCategory, MenuItem, Order } from './restaurant.model.js';
import { generateRefCode } from '../../shared/utils/encryption.js';
import { eventBus, SystemEvents } from '../../shared/events/eventBus.js';
import { logger } from '../../shared/utils/logger.js';
import { NotFoundError, BadRequestError } from '../../shared/middleware/errorHandler.js';
import { paginationMeta, type PaginationQuery } from '../../shared/utils/pagination.js';
import type { CreateOrderInput } from './restaurant.validation.js';

class RestaurantService {
  // ─── Categories ─────────────────────────────────────────
  async createCategory(data: any) {
    return MenuCategory.create(data);
  }
  async getCategories() {
    return MenuCategory.find({ isActive: true }).sort({ sortOrder: 1 });
  }
  async updateCategory(id: string, data: any) {
    const cat = await MenuCategory.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!cat) throw NotFoundError('Category');
    return cat;
  }

  // ─── Menu Items ─────────────────────────────────────────
  async createMenuItem(data: any) {
    return MenuItem.create({ ...data, category: data.categoryId });
  }
  async getMenuItems(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = { isDeleted: false };
    if (filters.categoryId) query.category = filters.categoryId;
    if (filters.available === 'true') query.isAvailable = true;
    if (filters.search) query.$text = { $search: filters.search as string };
    const [items, total] = await Promise.all([
      MenuItem.find(query).populate('category', 'name').sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      MenuItem.countDocuments(query),
    ]);
    return { items, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }
  async updateMenuItem(id: string, data: any) {
    if (data.categoryId) { data.category = data.categoryId; delete data.categoryId; }
    const item = await MenuItem.findOneAndUpdate({ _id: id, isDeleted: false }, data, { new: true, runValidators: true });
    if (!item) throw NotFoundError('Menu item');
    return item;
  }
  async toggleAvailability(id: string) {
    const item = await MenuItem.findOne({ _id: id, isDeleted: false });
    if (!item) throw NotFoundError('Menu item');
    item.isAvailable = !item.isAvailable;
    await item.save();
    return item;
  }
  async deleteMenuItem(id: string) {
    const item = await MenuItem.findOneAndUpdate({ _id: id }, { isDeleted: true }, { new: true });
    if (!item) throw NotFoundError('Menu item');
    return item;
  }

  // ─── Orders ─────────────────────────────────────────────
  async createOrder(input: CreateOrderInput, customerId: string) {
    // Resolve menu items
    const menuItemIds = input.items.map(i => i.menuItemId);
    const menuItems = await MenuItem.find({ _id: { $in: menuItemIds }, isAvailable: true, isDeleted: false });

    if (menuItems.length !== input.items.length) {
      throw BadRequestError('Some menu items are unavailable or do not exist');
    }

    const menuItemMap = new Map(menuItems.map(m => [m._id.toString(), m]));

    const orderItems = input.items.map(item => {
      const menuItem = menuItemMap.get(item.menuItemId)!;
      return {
        menuItem: menuItem._id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: item.quantity,
        total: menuItem.price * item.quantity,
        notes: item.notes || '',
      };
    });

    const subtotal = orderItems.reduce((sum, i) => sum + i.total, 0);
    const order = await Order.create({
      orderNumber: generateRefCode('ORD'),
      customer: customerId,
      items: orderItems,
      subtotal,
      total: subtotal, // No tax for now
      orderType: input.orderType,
      deliveryRoom: input.deliveryRoom,
      notes: input.notes,
      paymentMethod: input.paymentMethod,
    });

    eventBus.publish(SystemEvents.ORDER_PLACED, { orderId: order._id, customerId, total: subtotal, orderType: input.orderType });
    return order;
  }

  async getOrders(pagination: PaginationQuery, filters: Record<string, any> = {}, customerId?: string) {
    const query: any = {};
    if (customerId) query.customer = customerId;
    if (filters.status) query.status = filters.status;
    const [orders, total] = await Promise.all([
      Order.find(query).populate('customer', 'firstName lastName phone').sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
      Order.countDocuments(query),
    ]);
    return { orders, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async getOrderById(id: string) {
    const order = await Order.findById(id).populate('customer', 'firstName lastName phone').populate('items.menuItem');
    if (!order) throw NotFoundError('Order');
    return order;
  }

  async updateOrderStatus(id: string, status: string, staffId: string) {
    const update: any = { status };
    if (status === 'preparing') update.preparedBy = staffId;
    if (status === 'delivered') update.completedAt = new Date();
    if (status === 'cancelled') update.completedAt = new Date();

    const order = await Order.findByIdAndUpdate(id, update, { new: true });
    if (!order) throw NotFoundError('Order');

    const event = status === 'ready' ? SystemEvents.ORDER_READY : status === 'delivered' ? SystemEvents.ORDER_DELIVERED : null;
    if (event) eventBus.publish(event, { orderId: id, customerId: order.customer });
    return order;
  }

  // ─── Kitchen Dashboard ─────────────────────────────────
  async getKitchenQueue() {
    return Order.find({ status: { $in: ['confirmed', 'preparing'] } })
      .populate('customer', 'firstName lastName')
      .sort({ createdAt: 1 });
  }

  // ─── Stats ─────────────────────────────────────────────
  async getStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [todayOrders, todayRevenue, pendingOrders, activeItems] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: today } }),
      Order.aggregate([{ $match: { status: 'delivered', createdAt: { $gte: today } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      Order.countDocuments({ status: { $in: ['pending', 'confirmed', 'preparing'] } }),
      MenuItem.countDocuments({ isAvailable: true, isDeleted: false }),
    ]);
    return { todayOrders, todayRevenue: todayRevenue[0]?.total || 0, pendingOrders, activeItems };
  }
}

export const restaurantService = new RestaurantService();
