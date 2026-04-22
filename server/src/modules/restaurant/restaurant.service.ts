import { MenuCategory, MenuItem, Order } from './restaurant.model.js';
import { Payment } from '../../shared/utils/payment.model.js';
import { generateRefCode } from '../../shared/utils/encryption.js';
import { eventBus, SystemEvents } from '../../shared/events/eventBus.js';
import { logger } from '../../shared/utils/logger.js';
import { NotFoundError, BadRequestError } from '../../shared/middleware/errorHandler.js';
import { paginationMeta, type PaginationQuery } from '../../shared/utils/pagination.js';
import { sendSMS, sendSMSWithRetry, smsTemplates } from '../../shared/utils/smsService.js';
import { sendEmail, emailTemplates } from '../../shared/utils/emailService.js';
import { initiatePayment, verifyPaymentStatus, processPaymentWebhook, validateWebhookSignature, submitMoolreOtp } from '../../shared/utils/paymentService.js';
import { getSetting, SETTING_KEYS } from '../../shared/config/settings.model.js';
import { env } from '../../shared/config/environment.js';
import type {
  CreateOrderInput,
  GuestOrderInput,
  InitiatePaymentInput,
  MoolreGuestCheckoutInput,
} from './restaurant.validation.js';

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
          variants: item.variants,
          addons: item.addons,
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

  /** Validates cart and prices from DB — used for cash orders and post-payment MoMo order creation. */
  private async compileGuestOrderFromInput(input: GuestOrderInput) {
    const MAX_ORDER_TOTAL = 5000; // GHS cap — prevent abuse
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

      // Validate variant price from DB — never trust client prices
      let variantData: { name: string; price: number } | undefined;
      if ((item as any).selectedVariant?.name && menuItem.variants?.length) {
        const dbVariant = menuItem.variants.find(
          v => v.name.toLowerCase() === (item as any).selectedVariant.name.toLowerCase()
        );
        if (dbVariant) {
          variantData = { name: dbVariant.name, price: dbVariant.price };
        }
        // Silently ignore invalid variants (fallback to base price)
      }

      // Validate addon prices from DB — never trust client prices
      const addonData: { name: string; price: number }[] = [];
      if (Array.isArray((item as any).selectedAddons) && menuItem.addons?.length) {
        for (const clientAddon of (item as any).selectedAddons) {
          const dbAddon = menuItem.addons.find(
            a => a.name.toLowerCase() === clientAddon.name?.toLowerCase()
          );
          if (dbAddon) {
            addonData.push({ name: dbAddon.name, price: dbAddon.price });
          }
          // Silently ignore addons not found in DB
        }
      }

      const basePrice = variantData?.price ?? effectivePrice;
      const addonTotal = addonData.reduce((sum, a) => sum + a.price, 0);
      const unitPrice = +(basePrice + addonTotal).toFixed(2);

      return {
        menuItem: menuItem._id,
        name: menuItem.name,
        price: unitPrice,
        quantity: item.quantity,
        total: +(unitPrice * item.quantity).toFixed(2),
        notes: item.notes || '',
        selectedVariant: variantData,
        selectedAddons: addonData,
      };
    });

    const subtotal = +orderItems.reduce((sum, i) => sum + i.total, 0).toFixed(2);

    if (subtotal > MAX_ORDER_TOTAL) {
      throw BadRequestError(`Order total exceeds maximum of GHS ${MAX_ORDER_TOTAL}. Please reduce your order.`);
    }

    const maxPrepTime = Math.max(...menuItems.map(m => m.preparationTime));
    const estimatedReadyTime = new Date(Date.now() + maxPrepTime * 60 * 1000);

    logger.info(`[order] Compiled order: ${orderItems.length} items, GHS ${subtotal}`);

    return { orderItems, subtotal, estimatedReadyTime };
  }

  async createGuestOrder(input: GuestOrderInput) {
    if (input.paymentMethod === 'moolre') {
      throw BadRequestError(
        'Mobile Money checkout must use POST /checkout/momo so your order is only sent to the kitchen after payment is confirmed.'
      );
    }

    const { orderItems, subtotal, estimatedReadyTime } = await this.compileGuestOrderFromInput(input);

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

  /**
   * MoMo first: charge wallet, then create order + notify kitchen only after Moolre reports success.
   */
  async startMoolreGuestCheckout(input: MoolreGuestCheckoutInput) {
    const { phoneNumber, network, ...guest } = input;
    const { orderItems, subtotal, estimatedReadyTime } = await this.compileGuestOrderFromInput(guest);

    const sessionKey = `chk_${generateRefCode('CHK')}`;

    const result = await initiatePayment({
      amount: subtotal,
      phoneNumber,
      network,
      module: 'restaurant',
      moduleRef: sessionKey,
      description: `METRO Kitchen — ${guest.guestName}`,
      guestName: guest.guestName,
      guestEmail: guest.guestEmail,
      metadata: {
        pendingGuestOrder: guest,
        checkoutKind: 'restaurant_guest',
        expectedSubtotal: subtotal,
      },
    });

    if (result.success && result.status === 'completed') {
      await this.finalizeGuestOrderFromPayment(result.reference);
    }

    const order = await Order.findOne({ paymentReference: result.reference });
    return { payment: result, order: order || undefined };
  }

  async submitMoolreGuestCheckoutOtp(paymentRef: string, otp: string) {
    return submitMoolreOtp(paymentRef, otp);
  }

  async getMoolreGuestCheckoutStatus(paymentRef: string) {
    const result = await verifyPaymentStatus(paymentRef);
    let order = await Order.findOne({ paymentReference: paymentRef });

    if (result.status === 'completed') {
      if (!order) {
        try {
          order = await this.finalizeGuestOrderFromPayment(paymentRef);
        } catch (err) {
          logger.error('Finalize after status check failed:', err);
        }
      }
      if (!order) order = await Order.findOne({ paymentReference: paymentRef });
    }

    return { payment: result, order: order || null };
  }

  /**
   * Idempotent: creates the guest order once Moolre payment status is `completed`.
   */
  async finalizeGuestOrderFromPayment(reference: string) {
    const existing = await Order.findOne({ paymentReference: reference });
    if (existing) return existing;

    const payment = await Payment.findOne({ reference, status: 'completed' });
    if (!payment || payment.module !== 'restaurant') {
      logger.warn('finalizeGuestOrderFromPayment: no completed restaurant payment', { reference });
      return null;
    }

    const guest = payment.metadata?.pendingGuestOrder as GuestOrderInput | undefined;
    if (!guest) {
      logger.error('finalizeGuestOrderFromPayment: missing pendingGuestOrder', { reference });
      return null;
    }

    const { orderItems, subtotal, estimatedReadyTime } = await this.compileGuestOrderFromInput(guest);

    if (Math.abs(subtotal - payment.amount) > 0.02) {
      logger.error('finalizeGuestOrderFromPayment: amount mismatch', {
        reference,
        subtotal,
        paid: payment.amount,
      });
      throw BadRequestError('Paid amount does not match order total. Contact support with your payment reference.');
    }

    const order = await Order.create({
      orderNumber: generateRefCode('ORD'),
      customer: null,
      guestName: guest.guestName,
      guestPhone: guest.guestPhone,
      guestEmail: guest.guestEmail,
      items: orderItems,
      subtotal,
      total: subtotal,
      orderType: guest.orderType,
      deliveryRoom: guest.deliveryRoom,
      notes: guest.notes,
      paymentMethod: 'moolre',
      paymentStatus: 'paid',
      paymentReference: reference,
      status: 'confirmed',
      estimatedReadyTime,
    });

    payment.moduleRef = order._id.toString();
    payment.metadata = {
      ...payment.metadata,
      orderCreationCompleted: true,
      orderId: order._id.toString(),
    };
    await payment.save();

    this.notifyNewOrder(order);

    eventBus.publish(SystemEvents.ORDER_PLACED, {
      orderId: order._id,
      orderNumber: order.orderNumber,
      guestName: guest.guestName,
      guestPhone: guest.guestPhone,
      total: subtotal,
      orderType: guest.orderType,
    });

    return order;
  }

  /** Poll Moolre + heal stuck “paid but no order” rows (webhook or finalize failures). */
  async reconcilePendingMoolrePayments() {
    const cutoff = new Date(Date.now() - 45_000);

    const processing = await Payment.find({
      module: 'restaurant',
      status: 'processing',
      updatedAt: { $lte: cutoff },
    })
      .limit(100)
      .lean();

    for (const p of processing) {
      const r = await verifyPaymentStatus(p.reference);
      if (r.status === 'completed') {
        try {
          await this.finalizeGuestOrderFromPayment(p.reference);
        } catch (err) {
          logger.warn('reconcile: finalize failed', { ref: p.reference, err });
        }
      }
    }

    const stuckPaid = await Payment.find({
      module: 'restaurant',
      status: 'completed',
      $nor: [{ 'metadata.orderCreationCompleted': true }],
    })
      .limit(50)
      .lean();

    for (const p of stuckPaid) {
      try {
        await this.finalizeGuestOrderFromPayment(p.reference);
      } catch (err) {
        logger.warn('reconcile: stuck payment', { ref: p.reference, err });
      }
    }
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
      if (result.status === 'completed') {
        order.paymentStatus = 'paid';
      } else if (result.status === 'awaiting_otp') {
        order.paymentStatus = 'awaiting_otp';
      } else {
        order.paymentStatus = 'pending';
      }

      if (result.status === 'completed') {
        order.status = 'confirmed';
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

  async submitOrderPaymentOtp(orderId: string, otp: string) {
    const order = await Order.findById(orderId);
    if (!order) throw NotFoundError('Order');
    if (order.paymentStatus === 'paid') throw BadRequestError('Order is already paid');
    if (!order.paymentReference) throw BadRequestError('No payment initiated for this order');

    const result = await submitMoolreOtp(order.paymentReference, otp);

    if (result.success && result.status === 'processing') {
      order.paymentStatus = 'pending';
      await order.save();
    }

    return { order, payment: result };
  }

  async verifyOrderPayment(orderId: string) {
    const order = await Order.findById(orderId);
    if (!order) throw NotFoundError('Order');

    // Cash orders have no payment reference — return order data as-is
    if (!order.paymentReference) {
      return {
        order,
        payment: {
          success: order.paymentMethod === 'cash',
          reference: '',
          status: order.paymentMethod === 'cash' ? 'cash' : 'unpaid',
          message: order.paymentMethod === 'cash'
            ? 'Pay on pickup or delivery'
            : 'No payment initiated for this order',
        },
      };
    }

    const result = await verifyPaymentStatus(order.paymentReference);

    if (result.status === 'completed' && order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
      order.status = 'confirmed';
      await order.save();

      // Notify kitchen + admin + guest when payment clears
      logger.info(`[sms] Payment verified for order #${order.orderNumber} — sending kitchen notification`);
      this.notifyNewOrder(order);
    }

    return { order, payment: result };
  }

  async handlePaymentWebhook(rawBody: string, signature: string, data: any) {
    if (!validateWebhookSignature(rawBody, signature)) {
      logger.warn('Invalid webhook signature');
      return false;
    }

    const success = await processPaymentWebhook(data);
    const externalref = data?.data?.externalref as string | undefined;

    if (success && externalref) {
      try {
        const payment = await Payment.findOne({ reference: externalref });
        if (payment?.metadata?.checkoutKind === 'restaurant_guest' && payment.status === 'completed') {
          await this.finalizeGuestOrderFromPayment(externalref);
        } else {
          const order = await Order.findOne({ paymentReference: externalref });
          if (order && (data?.data?.txstatus === 1 || data?.status === 1)) {
            order.paymentStatus = 'paid';
            order.status = 'confirmed';
            await order.save();

            // Notify kitchen + admin + guest when webhook confirms payment
            logger.info(`[sms] Webhook confirmed payment for order #${order.orderNumber} — sending kitchen notification`);
            this.notifyNewOrder(order);
          }
        }
      } catch (err) {
        logger.error('Webhook post-process failed:', err);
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

  // ─── Customers ──────────────────────────────────────────
  async getCustomers(pagination: PaginationQuery, search?: string) {
    const matchStage: any = {};
    if (search) {
      matchStage.$or = [
        { guestName: { $regex: search, $options: 'i' } },
        { guestPhone: { $regex: search, $options: 'i' } },
      ];
    }

    const pipeline: any[] = [
      { $match: matchStage },
      {
        $group: {
          _id: {
            $cond: [
              { $and: [{ $ne: ['$guestPhone', ''] }, { $ne: ['$guestPhone', null] }] },
              '$guestPhone',
              { $toString: '$customer' },
            ],
          },
          name: { $last: { $ifNull: ['$guestName', 'Registered User'] } },
          phone: { $last: { $ifNull: ['$guestPhone', ''] } },
          email: { $last: { $ifNull: ['$guestEmail', ''] } },
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: '$total' },
          lastOrderDate: { $max: '$createdAt' },
          firstOrderDate: { $min: '$createdAt' },
        },
      },
      { $sort: { lastOrderDate: -1 } },
    ];

    const countPipeline = [...pipeline, { $count: 'total' }];
    const dataPipeline = [
      ...pipeline,
      { $skip: pagination.skip },
      { $limit: pagination.limit },
    ];

    const [countResult, customers] = await Promise.all([
      Order.aggregate(countPipeline),
      Order.aggregate(dataPipeline),
    ]);

    const total = countResult[0]?.total || 0;
    return { customers, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async getTopSellingItems(limit = 10) {
    return Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItem',
          name: { $first: '$items.name' },
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.total' },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: limit },
    ]);
  }

  // ─── SMS / email notifications ─────────────────────────────────
  private async notifyNewOrder(order: any) {
    const itemsSummary = order.items.map((i: any) => `${i.quantity}x ${i.name}`).join(', ');
    const customerName = order.guestName || 'Registered User';
    const orderType = String(order.orderType || '').replace(/_/g, ' ').toUpperCase();
    const paid = order.paymentStatus === 'paid';
    const payRef = order.paymentReference ? String(order.paymentReference) : '';

    // Get configurable phone numbers
    const kitchenPhones = await getSetting<string[]>(SETTING_KEYS.KITCHEN_PHONES, []);
    const adminPhones = await getSetting<string[]>(SETTING_KEYS.ADMIN_PHONES, []);

    // Fallback to env vars
    const fallbackKitchen = env.KITCHEN_PHONE ? [env.KITCHEN_PHONE] : [];
    const fallbackAdmin = env.ADMIN_PHONE ? [env.ADMIN_PHONE] : [];

    const kitchenRecipients = kitchenPhones.length > 0 ? kitchenPhones : fallbackKitchen;
    const adminRecipients = adminPhones.length > 0 ? adminPhones : fallbackAdmin;

    if (kitchenRecipients.length === 0) {
      logger.warn(
        '[notifications] No kitchen SMS recipients: set KITCHEN_PHONE in .env or restaurant.kitchen_phones in settings.'
      );
    }
    if (adminRecipients.length === 0) {
      logger.warn(
        '[notifications] No admin SMS recipients: set ADMIN_PHONE in .env or restaurant.admin_phones in settings.'
      );
    }

    const staffEmails = env.STAFF_ORDER_EMAILS.split(',')
      .map((s) => s.trim())
      .filter((s) => /\S+@\S+\.\S+/.test(s));
    // Guest SMS (single path — avoids duplicate with finalize)
    const guestPhone = order.guestPhone ? String(order.guestPhone) : '';
    if (guestPhone) {
      const guestMsg =
        paid && payRef
          ? smsTemplates.orderPaymentSuccess(
              customerName,
              order.orderNumber,
              order.total.toFixed(2),
              payRef
            )
          : paid
            ? smsTemplates.orderPaymentSuccess(
                customerName,
                order.orderNumber,
                order.total.toFixed(2),
                'paid'
              )
            : smsTemplates.guestOrderPlacedCash(customerName, order.orderNumber, order.total.toFixed(2));
      sendSMS({ to: guestPhone, message: guestMsg }).catch((err) => logger.error('Guest SMS error:', err));
    }

    // Guest email
    const guestEmail = order.guestEmail ? String(order.guestEmail).trim() : '';
    if (guestEmail && /\S+@\S+\.\S+/.test(guestEmail)) {
      const paymentLine = paid
        ? payRef
          ? `Payment received (ref: ${payRef}).`
          : 'Payment recorded as paid.'
        : 'Pay on pickup or when your order is delivered.';
      const t = emailTemplates.restaurantGuestOrder(
        customerName,
        order.orderNumber,
        itemsSummary,
        order.total.toFixed(2),
        orderType,
        paymentLine
      );
      sendEmail({ to: guestEmail, subject: t.subject, html: t.html }).catch((err) =>
        logger.error('Guest order email error:', err)
      );
    }

    // Staff email
    if (staffEmails.length > 0) {
      const contactBits: string[] = [];
      if (guestPhone) contactBits.push(`Phone: ${guestPhone}`);
      if (guestEmail) contactBits.push(`Email: ${guestEmail}`);
      const contactLine = contactBits.length ? contactBits.join(' · ') : 'Contact on file with order.';
      const st = emailTemplates.restaurantStaffNewOrder(
        order.orderNumber,
        customerName,
        itemsSummary,
        order.total.toFixed(2),
        orderType,
        String(order.paymentMethod ?? ''),
        String(order.paymentStatus ?? ''),
        contactLine
      );
      sendEmail({ to: staffEmails, subject: st.subject, html: st.html }).catch((err) =>
        logger.error('Staff order email error:', err)
      );
    }

    // Notify kitchen
    if (kitchenRecipients.length > 0) {
      sendSMSWithRetry({
        to: kitchenRecipients,
        message: smsTemplates.kitchenNewOrder(
          order.orderNumber,
          itemsSummary,
          order.total.toFixed(2),
          orderType,
          customerName
        ),
      }).catch((err) => logger.error('Kitchen SMS error:', err));
    }

    // Notify admin
    if (adminRecipients.length > 0) {
      sendSMSWithRetry({
        to: adminRecipients,
        message: smsTemplates.adminNewOrder(
          order.orderNumber,
          order.total.toFixed(2),
          orderType,
          order.paymentMethod
        ),
      }).catch((err) => logger.error('Admin SMS error:', err));
    }
  }
}

export const restaurantService = new RestaurantService();
