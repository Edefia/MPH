import { MenuCategory, MenuItem, Order } from './restaurant.model.js';
import { generateRefCode } from '../../shared/utils/encryption.js';
import { eventBus, SystemEvents } from '../../shared/events/eventBus.js';
import { logger } from '../../shared/utils/logger.js';
import { NotFoundError, BadRequestError } from '../../shared/middleware/errorHandler.js';
import { paginationMeta, type PaginationQuery } from '../../shared/utils/pagination.js';
import { sendSMS, smsTemplates } from '../../shared/utils/smsService.js';
import { initiatePayment, verifyPaymentStatus, processPaymentWebhook, validateWebhookSignature } from '../../shared/utils/paymentService.js';
import { getSetting, SETTING_KEYS } from '../../shared/config/settings.model.js';
import { env } from '../../shared/config/environment.js';
import type { CreateOrderInput, GuestOrderInput, InitiatePaymentInput } from './restaurant.validation.js';

class RestaurantService {
  // ─── Categories ─────────────────────────────────────────
  async createCategory(data: any) {
    return MenuCategory.create(data);
  }
  async getCategories(activeOnly = true) {
    const query: any = {};
    if (activeOnly) query.isActive = true;
    return MenuCategory.find(query).sort({ sortOrder: 1 });
  }
  async updateCategory(id: string, data: any) {
    const cat = await MenuCategory.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!cat) throw NotFoundError('Category');
    return cat;
  }
  async deleteCategory(id: string) {
    const cat = await MenuCategory.findByIdAndUpdate(id, { isActive: false }, { new: true });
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
    if (filters.featured === 'true') query.isFeatured = true;
    if (filters.popular === 'true') query.isPopular = true;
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
  async toggleFeatured(id: string) {
    const item = await MenuItem.findOne({ _id: id, isDeleted: false });
    if (!item) throw NotFoundError('Menu item');
    item.isFeatured = !item.isFeatured;
    await item.save();
    return item;
  }
  async togglePopular(id: string) {
    const item = await MenuItem.findOne({ _id: id, isDeleted: false });
    if (!item) throw NotFoundError('Menu item');
    item.isPopular = !item.isPopular;
    await item.save();
    return item;
  }
  async deleteMenuItem(id: string) {
    const item = await MenuItem.findOneAndUpdate({ _id: id }, { isDeleted: true }, { new: true });
    if (!item) throw NotFoundError('Menu item');
    return item;
  }

  // ─── Public Menu API ────────────────────────────────────
  async getPublicMenu() {
    const categories = await MenuCategory.find({ isActive: true }).sort({ sortOrder: 1 });
    const items = await MenuItem.find({ isDeleted: false, isAvailable: true })
      .populate('category', 'name')
      .sort({ category: 1, name: 1 });

    // Group items by category
    const menu = categories.map(cat => ({
      category: {
        id: cat._id,
        name: cat.name,
        description: cat.description,
        image: cat.image,
        icon: cat.icon,
      },
      items: items
        .filter((item: any) => item.category?._id?.toString() === cat._id.toString())
        .map((item: any) => ({
          id: item._id,
          name: item.name,
          description: item.description,
          price: item.price,
          image: item.image,
          isFeatured: item.isFeatured,
          isPopular: item.isPopular,
          preparationTime: item.preparationTime,
          spiceLevel: item.spiceLevel,
          discountPercent: item.discountPercent,
          allergens: item.allergens,
          tags: item.tags,
          effectivePrice: item.discountPercent > 0
            ? +(item.price * (1 - item.discountPercent / 100)).toFixed(2)
            : item.price,
        })),
    })).filter(cat => cat.items.length > 0); // Only categories with items

    return menu;
  }

  async getFeaturedItems(limit = 6) {
    return MenuItem.find({
      isDeleted: false,
      isAvailable: true,
      $or: [{ isFeatured: true }, { isPopular: true }],
    })
      .populate('category', 'name')
      .sort({ isFeatured: -1, isPopular: -1 })
      .limit(limit);
  }

  // ─── Guest Order (No Auth) ─────────────────────────────
  async createGuestOrder(input: GuestOrderInput) {
    // Resolve menu items
    const menuItemIds = input.items.map(i => i.menuItemId);
    const menuItems = await MenuItem.find({ _id: { $in: menuItemIds }, isAvailable: true, isDeleted: false });

    if (menuItems.length !== input.items.length) {
      throw BadRequestError('Some menu items are unavailable or do not exist');
    }

    const menuItemMap = new Map(menuItems.map(m => [m._id.toString(), m]));

    const orderItems = input.items.map(item => {
      const menuItem = menuItemMap.get(item.menuItemId)!;
      const effectivePrice = menuItem.discountPercent > 0
        ? +(menuItem.price * (1 - menuItem.discountPercent / 100)).toFixed(2)
        : menuItem.price;
      return {
        menuItem: menuItem._id,
        name: menuItem.name,
        price: effectivePrice,
        quantity: item.quantity,
        total: +(effectivePrice * item.quantity).toFixed(2),
        notes: item.notes || '',
      };
    });

    const subtotal = +orderItems.reduce((sum, i) => sum + i.total, 0).toFixed(2);

    // Calculate estimated ready time
    const maxPrepTime = Math.max(...menuItems.map(m => m.preparationTime));
    const estimatedReadyTime = new Date(Date.now() + maxPrepTime * 60 * 1000);

    const order = await Order.create({
      orderNumber: generateRefCode('ORD'),
      customer: null,
      guestName: input.guestName,
      guestPhone: input.guestPhone,
      guestEmail: input.guestEmail,
      items: orderItems,
      subtotal,
      total: subtotal,
      orderType: input.orderType,
      deliveryRoom: input.deliveryRoom,
      notes: input.notes,
      paymentMethod: input.paymentMethod,
      estimatedReadyTime,
    });

    // Send SMS notifications
    this.notifyNewOrder(order);

    eventBus.publish(SystemEvents.ORDER_PLACED, {
      orderId: order._id,
      orderNumber: order.orderNumber,
      guestName: input.guestName,
      guestPhone: input.guestPhone,
      total: subtotal,
      orderType: input.orderType,
    });

    return order;
  }

  // ─── Auth Order ─────────────────────────────────────────
  async createOrder(input: CreateOrderInput, customerId: string) {
    const menuItemIds = input.items.map(i => i.menuItemId);
    const menuItems = await MenuItem.find({ _id: { $in: menuItemIds }, isAvailable: true, isDeleted: false });

    if (menuItems.length !== input.items.length) {
      throw BadRequestError('Some menu items are unavailable or do not exist');
    }

    const menuItemMap = new Map(menuItems.map(m => [m._id.toString(), m]));

    const orderItems = input.items.map(item => {
      const menuItem = menuItemMap.get(item.menuItemId)!;
      const effectivePrice = menuItem.discountPercent > 0
        ? +(menuItem.price * (1 - menuItem.discountPercent / 100)).toFixed(2)
        : menuItem.price;
      return {
        menuItem: menuItem._id,
        name: menuItem.name,
        price: effectivePrice,
        quantity: item.quantity,
        total: +(effectivePrice * item.quantity).toFixed(2),
        notes: item.notes || '',
      };
    });

    const subtotal = +orderItems.reduce((sum, i) => sum + i.total, 0).toFixed(2);
    const maxPrepTime = Math.max(...menuItems.map(m => m.preparationTime));
    const estimatedReadyTime = new Date(Date.now() + maxPrepTime * 60 * 1000);

    const order = await Order.create({
      orderNumber: generateRefCode('ORD'),
      customer: customerId,
      items: orderItems,
      subtotal,
      total: subtotal,
      orderType: input.orderType,
      deliveryRoom: input.deliveryRoom,
      notes: input.notes,
      paymentMethod: input.paymentMethod,
      estimatedReadyTime,
    });

    this.notifyNewOrder(order);

    eventBus.publish(SystemEvents.ORDER_PLACED, {
      orderId: order._id,
      orderNumber: order.orderNumber,
      customerId,
      total: subtotal,
      orderType: input.orderType,
    });

    return order;
  }

  // ─── Payment ────────────────────────────────────────────
  async initiateOrderPayment(orderId: string, paymentInput: InitiatePaymentInput) {
    const order = await Order.findById(orderId);
    if (!order) throw NotFoundError('Order');

    if (order.paymentStatus === 'paid') {
      throw BadRequestError('Order is already paid');
    }

    const customerName = order.guestName || 'Customer';

    const result = await initiatePayment({
      amount: order.total,
      phoneNumber: paymentInput.phoneNumber,
      network: paymentInput.network,
      module: 'restaurant',
      moduleRef: order._id.toString(),
      description: `ASANA Kitchen - Order #${order.orderNumber}`,
      guestName: order.guestName,
      guestEmail: order.guestEmail,
    });

    if (result.success) {
      order.paymentReference = result.reference;
      order.paymentStatus = result.status === 'completed' ? 'paid' : 'pending';

      if (result.status === 'completed') {
        order.status = 'confirmed';
        // Send confirmation SMS
        const phone = order.guestPhone || paymentInput.phoneNumber;
        if (phone) {
          sendSMS({
            to: phone,
            message: smsTemplates.orderPaymentSuccess(
              customerName,
              order.orderNumber,
              order.total.toFixed(2),
              result.reference
            ),
          }).catch(err => logger.error('Payment SMS error:', err));
        }
      }

      await order.save();
    }

    return { order, payment: result };
  }

  async verifyOrderPayment(orderId: string) {
    const order = await Order.findById(orderId);
    if (!order) throw NotFoundError('Order');
    if (!order.paymentReference) throw BadRequestError('No payment initiated for this order');

    const result = await verifyPaymentStatus(order.paymentReference);

    if (result.status === 'completed' && order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
      order.status = 'confirmed';
      await order.save();
    }

    return { order, payment: result };
  }

  async handlePaymentWebhook(rawBody: string, signature: string, data: any) {
    // Validate webhook signature
    if (!validateWebhookSignature(rawBody, signature)) {
      logger.warn('Invalid webhook signature');
      return false;
    }

    const success = await processPaymentWebhook(data);

    if (success && data.reference) {
      // Find the order with this payment reference and update
      const order = await Order.findOne({ paymentReference: data.reference });
      if (order && data.status === 'success') {
        order.paymentStatus = 'paid';
        order.status = 'confirmed';
        await order.save();

        // Send confirmation SMS
        const phone = order.guestPhone;
        const name = order.guestName || 'Customer';
        if (phone) {
          sendSMS({
            to: phone,
            message: smsTemplates.orderConfirmation(
              name,
              order.orderNumber,
              order.total.toFixed(2),
              `${Math.ceil((order.estimatedReadyTime!.getTime() - Date.now()) / 60000)} mins`
            ),
          }).catch(err => logger.error('Confirmation SMS error:', err));
        }
      }
    }

    return success;
  }

  // ─── Order Queries ──────────────────────────────────────
  async getOrders(pagination: PaginationQuery, filters: Record<string, any> = {}, customerId?: string) {
    const query: any = {};
    if (customerId) query.customer = customerId;
    if (filters.status) query.status = filters.status;
    if (filters.paymentStatus) query.paymentStatus = filters.paymentStatus;
    if (filters.orderType) query.orderType = filters.orderType;
    if (filters.today === 'true') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      query.createdAt = { $gte: today };
    }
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

  async trackOrder(orderNumber: string, phone: string) {
    const order = await Order.findOne({
      orderNumber: orderNumber.toUpperCase(),
      $or: [{ guestPhone: phone }, { guestPhone: { $regex: phone.slice(-9) } }],
    });
    if (!order) throw NotFoundError('Order');
    return {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      items: order.items.map(i => ({ name: i.name, quantity: i.quantity, total: i.total })),
      total: order.total,
      orderType: order.orderType,
      estimatedReadyTime: order.estimatedReadyTime,
      createdAt: (order as any).createdAt,
    };
  }

  async updateOrderStatus(id: string, status: string, staffId: string) {
    const update: any = { status };
    if (status === 'preparing') update.preparedBy = staffId;
    if (status === 'delivered') update.completedAt = new Date();
    if (status === 'cancelled') update.completedAt = new Date();

    const order = await Order.findByIdAndUpdate(id, update, { new: true });
    if (!order) throw NotFoundError('Order');

    // Send SMS on status changes
    const phone = order.guestPhone;
    const name = order.guestName || 'Customer';

    if (status === 'confirmed' && phone) {
      sendSMS({
        to: phone,
        message: smsTemplates.orderConfirmation(
          name,
          order.orderNumber,
          order.total.toFixed(2),
          `${Math.ceil((order.estimatedReadyTime!.getTime() - Date.now()) / 60000)} mins`
        ),
      }).catch(err => logger.error('Status SMS error:', err));
    }

    if (status === 'ready' && phone) {
      sendSMS({
        to: phone,
        message: smsTemplates.orderReady(name, order.orderNumber),
      }).catch(err => logger.error('Ready SMS error:', err));
    }

    const event = status === 'ready' ? SystemEvents.ORDER_READY : status === 'delivered' ? SystemEvents.ORDER_DELIVERED : null;
    if (event) eventBus.publish(event, { orderId: id, customerId: order.customer, orderNumber: order.orderNumber });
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
    const [todayOrders, todayRevenue, pendingOrders, activeItems, totalCategories, featuredItems] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: today } }),
      Order.aggregate([{ $match: { paymentStatus: 'paid', createdAt: { $gte: today } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
      Order.countDocuments({ status: { $in: ['pending', 'confirmed', 'preparing'] } }),
      MenuItem.countDocuments({ isAvailable: true, isDeleted: false }),
      MenuCategory.countDocuments({ isActive: true }),
      MenuItem.countDocuments({ isFeatured: true, isDeleted: false }),
    ]);
    return {
      todayOrders,
      todayRevenue: todayRevenue[0]?.total || 0,
      pendingOrders,
      activeItems,
      totalCategories,
      featuredItems,
    };
  }

  async getDashboardData() {
    const [stats, recentOrders, popularItems, kitchenQueue] = await Promise.all([
      this.getStats(),
      Order.find().populate('customer', 'firstName lastName').sort({ createdAt: -1 }).limit(10),
      MenuItem.find({ isDeleted: false, isAvailable: true })
        .sort({ isPopular: -1 })
        .limit(5),
      this.getKitchenQueue(),
    ]);
    return { stats, recentOrders, popularItems, kitchenQueue };
  }

  // ─── SMS Notifications ─────────────────────────────────
  private async notifyNewOrder(order: any) {
    const itemsSummary = order.items.map((i: any) => `${i.quantity}x ${i.name}`).join(', ');
    const customerName = order.guestName || 'Registered User';
    const orderType = order.orderType.replace('_', ' ').toUpperCase();

    // Get configurable phone numbers
    const kitchenPhones = await getSetting<string[]>(SETTING_KEYS.KITCHEN_PHONES, []);
    const adminPhones = await getSetting<string[]>(SETTING_KEYS.ADMIN_PHONES, []);

    // Fallback to env vars
    const fallbackKitchen = env.KITCHEN_PHONE ? [env.KITCHEN_PHONE] : [];
    const fallbackAdmin = env.ADMIN_PHONE ? [env.ADMIN_PHONE] : [];

    const kitchenRecipients = kitchenPhones.length > 0 ? kitchenPhones : fallbackKitchen;
    const adminRecipients = adminPhones.length > 0 ? adminPhones : fallbackAdmin;

    // Notify kitchen
    if (kitchenRecipients.length > 0) {
      sendSMS({
        to: kitchenRecipients,
        message: smsTemplates.kitchenNewOrder(
          order.orderNumber,
          itemsSummary,
          order.total.toFixed(2),
          orderType,
          customerName
        ),
      }).catch(err => logger.error('Kitchen SMS error:', err));
    }

    // Notify admin
    if (adminRecipients.length > 0) {
      sendSMS({
        to: adminRecipients,
        message: smsTemplates.adminNewOrder(
          order.orderNumber,
          order.total.toFixed(2),
          orderType,
          order.paymentMethod
        ),
      }).catch(err => logger.error('Admin SMS error:', err));
    }
  }
}

export const restaurantService = new RestaurantService();
