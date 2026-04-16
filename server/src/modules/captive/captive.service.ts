import {
  CaptiveUser,
  WifiPlan,
  WifiVoucher,
  WifiSubscription,
  WifiDevice,
  WifiSession,
} from './captive.model.js';
import { omada } from './omada.adapter.js';
import { generateToken } from '../../shared/utils/encryption.js';
import { eventBus, SystemEvents } from '../../shared/events/eventBus.js';
import { logger } from '../../shared/utils/logger.js';
import { cache } from '../../shared/utils/smartCache.js';
import { sendSMS, smsTemplates } from '../../shared/utils/smsService.js';
import { initiatePayment, verifyPaymentStatus, processPaymentWebhook, validateWebhookSignature } from '../../shared/utils/paymentService.js';
import { Payment } from '../../shared/utils/payment.model.js';
import { NotFoundError, BadRequestError } from '../../shared/middleware/errorHandler.js';
import { paginationMeta, type PaginationQuery } from '../../shared/utils/pagination.js';
import type {
  PortalLoginInput,
  PurchasePlanInput,
  ActivateVoucherInput,
  CreatePlanInput,
  GenerateVouchersInput,
} from './captive.validation.js';

class CaptiveService {

  // ═══════════════════════════════════════════════════════════
  //  PUBLIC CAPTIVE PORTAL ENDPOINTS
  // ═══════════════════════════════════════════════════════════

  /**
   * Portal Login — Main captive portal authentication flow
   * 
   * 1. Validate phone + voucher code
   * 2. Find or create CaptiveUser
   * 3. Find active subscription (or create one from voucher)
   * 4. Enforce device limits
   * 5. Create WiFi session
   * 6. Authorize on Omada controller
   */
  async portalLogin(input: PortalLoginInput) {
    const { phone, code, clientMac, apMac, ssidName } = input;

    // 1. Find the voucher
    const voucher = await WifiVoucher.findOne({ code: code.toUpperCase() });
    if (!voucher) {
      throw BadRequestError('Invalid voucher code. Please check and try again.');
    }

    // 2. Check voucher status
    if (voucher.status === 'revoked') {
      throw BadRequestError('This voucher has been revoked.');
    }
    if (voucher.status === 'expired') {
      throw BadRequestError('This voucher has expired.');
    }

    // If voucher is already active, check it belongs to the same phone
    if (voucher.status === 'active' && voucher.phone && voucher.phone !== phone) {
      throw BadRequestError('This voucher is already in use by another number.');
    }

    // 3. Find or create the lightweight user
    let user = await CaptiveUser.findOne({ phone });
    if (!user) {
      user = await CaptiveUser.create({ phone });
    }

    // 4. Get or create subscription
    let subscription = await WifiSubscription.findOne({
      phone,
      voucherId: voucher._id,
      status: 'active',
    });

    if (!subscription) {
      // If voucher is unused, activate it now
      if (voucher.status === 'unused') {
        const plan = await WifiPlan.findById(voucher.planId);
        if (!plan) throw BadRequestError('Plan associated with this voucher no longer exists.');

        const now = new Date();
        const endTime = new Date(now.getTime() + voucher.duration * 60 * 60 * 1000);

        // Create subscription
        subscription = await WifiSubscription.create({
          phone,
          planId: voucher.planId,
          voucherId: voucher._id,
          startTime: now,
          endTime,
          status: 'active',
        });

        // Mark voucher as active
        voucher.status = 'active';
        voucher.phone = phone;
        voucher.activatedAt = now;
        voucher.expiresAt = endTime;
        await voucher.save();

        eventBus.publish(SystemEvents.WIFI_VOUCHER_ACTIVATED, {
          voucherId: voucher._id,
          phone,
        });
      } else {
        // Voucher is active, find its subscription
        subscription = await WifiSubscription.findOne({
          voucherId: voucher._id,
          status: 'active',
        });
        if (!subscription) {
          throw BadRequestError('No active subscription found for this voucher.');
        }
      }
    }

    // 5. Check subscription hasn't expired
    if (new Date() > subscription.endTime) {
      subscription.status = 'expired';
      await subscription.save();
      voucher.status = 'expired';
      await voucher.save();
      throw BadRequestError('Your subscription has expired. Please purchase a new plan.');
    }

    // 6. Enforce device limits
    const plan = await WifiPlan.findById(subscription.planId);
    if (!plan) throw BadRequestError('Plan not found.');

    const activeDeviceCount = await WifiSession.countDocuments({
      phone,
      isActive: true,
      macAddress: { $ne: clientMac }, // Don't count this device if reconnecting
    });

    if (activeDeviceCount >= plan.deviceLimit) {
      throw BadRequestError(
        `Device limit reached. Your ${plan.name} plan allows ${plan.deviceLimit} device(s). ` +
        `Please disconnect a device first.`
      );
    }

    // 7. End any existing session for this MAC (reconnection)
    await WifiSession.updateMany(
      { macAddress: clientMac, isActive: true },
      { isActive: false }
    );

    // 8. Create new WiFi session
    const session = await WifiSession.create({
      phone,
      macAddress: clientMac,
      apMac: apMac || '',
      ssidName: ssidName || '',
      subscriptionId: subscription._id,
      loginTime: new Date(),
      expiresAt: subscription.endTime,
      isActive: true,
    });

    // 9. Register/update device
    await WifiDevice.findOneAndUpdate(
      { macAddress: clientMac },
      {
        macAddress: clientMac,
        phone,
        isActive: true,
        lastSeen: new Date(),
      },
      { upsert: true }
    );

    // 10. Authorize on Omada controller
    const remainingMinutes = Math.ceil(
      (subscription.endTime.getTime() - Date.now()) / (60 * 1000)
    );
    await omada.authorizeClient(clientMac, apMac, ssidName, remainingMinutes);

    eventBus.publish(SystemEvents.WIFI_ACCESS_GRANTED, {
      phone,
      macAddress: clientMac,
      sessionId: session._id,
    });

    logger.info(`[CAPTIVE] Login success: ${phone} on ${clientMac}`);

    return {
      session: {
        id: session._id,
        phone,
        macAddress: clientMac,
        expiresAt: subscription.endTime,
        plan: plan.name,
        tier: plan.tier,
      },
      subscription: {
        startTime: subscription.startTime,
        endTime: subscription.endTime,
        remainingMinutes,
      },
    };
  }

  /**
   * Validate an active session — called by Omada or from frontend
   */
  async portalValidate(clientMac: string) {
    // Check cache first for speed
    const cachedResult = cache.get<boolean>(`session:valid:${clientMac}`);
    if (cachedResult !== null) {
      return { authorized: cachedResult };
    }

    const session = await WifiSession.findOne({
      macAddress: clientMac.toUpperCase(),
      isActive: true,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      cache.set(`session:valid:${clientMac}`, false, 30); // Cache invalid for 30s
      return { authorized: false, reason: 'No active session' };
    }

    // Verify subscription is still active
    const subscription = await WifiSubscription.findOne({
      _id: session.subscriptionId,
      status: 'active',
      endTime: { $gt: new Date() },
    });

    if (!subscription) {
      session.isActive = false;
      await session.save();
      cache.set(`session:valid:${clientMac}`, false, 30);
      return { authorized: false, reason: 'Subscription expired' };
    }

    cache.set(`session:valid:${clientMac}`, true, 60); // Cache valid for 60s
    return {
      authorized: true,
      session: {
        phone: session.phone,
        expiresAt: session.expiresAt,
      },
    };
  }

  /**
   * Logout — End session and deauthorize on Omada
   */
  async portalLogout(phone: string, clientMac: string) {
    const session = await WifiSession.findOneAndUpdate(
      { phone, macAddress: clientMac.toUpperCase(), isActive: true },
      { isActive: false },
      { new: true }
    );

    if (!session) {
      throw BadRequestError('No active session found for this device.');
    }

    // Update device status
    await WifiDevice.findOneAndUpdate(
      { macAddress: clientMac.toUpperCase() },
      { isActive: false, lastSeen: new Date() }
    );

    // Deauthorize on Omada
    await omada.blockClient(clientMac.toUpperCase());

    // Invalidate cache
    cache.del(`session:valid:${clientMac}`);

    eventBus.publish(SystemEvents.WIFI_ACCESS_REVOKED, {
      phone,
      macAddress: clientMac,
    });

    logger.info(`[CAPTIVE] Logout: ${phone} on ${clientMac}`);
    return { success: true };
  }

  /**
   * Purchase a plan — Initiate Moolre Payment
   */
  async purchasePlan(input: PurchasePlanInput) {
    const { phone, planId, network } = input;

    // 1. Verify plan exists and is active
    const plan = await WifiPlan.findOne({ _id: planId, isActive: true });
    if (!plan) throw NotFoundError('WiFi Plan');

    // 2. Find or create user
    let user = await CaptiveUser.findOne({ phone });
    if (!user) {
      user = await CaptiveUser.create({ phone });
    }

    // 3. Initiate Payment
    const result = await initiatePayment({
      amount: plan.price,
      phoneNumber: phone,
      network: network,
      module: 'wifi',
      moduleRef: plan._id.toString(),
      description: `Metro WiFi - ${plan.name} Plan`,
    });

    if (!result.success) {
      throw BadRequestError(result.message);
    }

    logger.info(`[CAPTIVE] Plan purchase initiated: ${plan.name} for ${phone}, ref: ${result.reference}`);

    return {
      reference: result.reference,
      status: result.status,
      message: result.message,
    };
  }

  /**
   * Verify Payment Status and Generate Voucher if completed
   */
  async verifyPlanPayment(reference: string) {
    const payment = await Payment.findOne({ reference });
    if (!payment) throw NotFoundError('Payment');
    
    const result = await verifyPaymentStatus(reference);

    if (result.status === 'completed') {
      const voucher = await this.generateAndSendVoucher(payment);
      return { ...result, voucherCode: voucher?.code };
    }

    return result;
  }

  /**
   * Handle async webhook from Moolre
   */
  async handlePaymentWebhook(rawBody: string, signature: string, data: any) {
    if (!validateWebhookSignature(rawBody, signature)) {
      logger.warn('Invalid webhook signature');
      return false;
    }

    const success = await processPaymentWebhook(data);

    if (success && data.reference) {
      const payment = await Payment.findOne({ reference: data.reference });
      if (payment && payment.status === 'completed') {
        await this.generateAndSendVoucher(payment);
      }
    }

    return success;
  }

  /**
   * Idempotently generated and send voucher upon payment success
   */
  private async generateAndSendVoucher(payment: any) {
    // Prevent duplicate voucher generation
    if (payment.metadata?.voucherId) {
      return WifiVoucher.findById(payment.metadata.voucherId);
    }

    const plan = await WifiPlan.findById(payment.moduleRef);
    if (!plan) return null;

    // Generate voucher code
    const rawCode = generateToken(4).toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 8);
    const code = `MPH-${rawCode}`;

    const voucher = await WifiVoucher.create({
      code,
      phone: payment.phoneNumber,
      planId: plan._id,
      duration: plan.duration,
      tier: plan.tier,
      price: plan.price,
      status: 'unused', // It's unused until they login
      generatedBy: 'system',
    });

    // Save voucherId to payment metadata
    payment.metadata = { ...payment.metadata, voucherId: voucher._id.toString() };
    await payment.save();

    // Send SMS with voucher code
    const durationText = plan.duration >= 24
      ? `${Math.floor(plan.duration / 24)} day(s)`
      : `${plan.duration} hour(s)`;

    sendSMS({
      to: payment.phoneNumber,
      message: smsTemplates.voucherPurchased(code, plan.name, durationText),
    }).catch((err) => logger.error('SMS send failed:', err));

    logger.info(`[CAPTIVE] Payment confirmed. Voucher generated: ${code} for ${payment.phoneNumber}`);

    return voucher;
  }

  /**
   * Activate a voucher — Link to phone and create subscription
   */
  async activateVoucher(input: ActivateVoucherInput) {
    const { code, phone } = input;

    const voucher = await WifiVoucher.findOne({ code: code.toUpperCase() });
    if (!voucher) throw BadRequestError('Invalid voucher code.');
    if (voucher.status === 'revoked') throw BadRequestError('This voucher has been revoked.');
    if (voucher.status === 'expired') throw BadRequestError('This voucher has expired.');
    if (voucher.status === 'active') {
      if (voucher.phone === phone) {
        throw BadRequestError('This voucher is already activated on your number.');
      }
      throw BadRequestError('This voucher is already in use.');
    }

    // Find or create user
    let user = await CaptiveUser.findOne({ phone });
    if (!user) {
      user = await CaptiveUser.create({ phone });
    }

    // Get the plan
    const plan = await WifiPlan.findById(voucher.planId);
    if (!plan) throw BadRequestError('Plan associated with this voucher no longer exists.');

    // Create subscription
    const now = new Date();
    const endTime = new Date(now.getTime() + voucher.duration * 60 * 60 * 1000);

    const subscription = await WifiSubscription.create({
      phone,
      planId: voucher.planId,
      voucherId: voucher._id,
      startTime: now,
      endTime,
      status: 'active',
    });

    // Update voucher
    voucher.status = 'active';
    voucher.phone = phone;
    voucher.activatedAt = now;
    voucher.expiresAt = endTime;
    await voucher.save();

    eventBus.publish(SystemEvents.WIFI_VOUCHER_ACTIVATED, {
      voucherId: voucher._id,
      phone,
    });

    const durationText = plan.duration >= 24
      ? `${Math.floor(plan.duration / 24)} day(s)`
      : `${plan.duration} hour(s)`;

    logger.info(`[CAPTIVE] Voucher activated: ${code} for ${phone}`);

    return {
      subscription: {
        id: subscription._id,
        plan: plan.name,
        tier: plan.tier,
        startTime: subscription.startTime,
        endTime: subscription.endTime,
        durationText,
      },
      message: 'Voucher activated! You can now log in to connect.',
    };
  }

  // ═══════════════════════════════════════════════════════════
  //  PUBLIC DATA ENDPOINTS
  // ═══════════════════════════════════════════════════════════

  /**
   * Get all active plans (cached for performance)
   */
  async getActivePlans() {
    const cacheKey = 'captive:plans:active';
    const cached = cache.get<any[]>(cacheKey);
    if (cached) return cached;

    const plans = await WifiPlan.find({ isActive: true }).sort({ sortOrder: 1, price: 1 }).lean();
    cache.set(cacheKey, plans, 300); // Cache for 5 minutes
    return plans;
  }

  // ═══════════════════════════════════════════════════════════
  //  ADMIN ENDPOINTS
  // ═══════════════════════════════════════════════════════════

  /**
   * Get comprehensive WiFi stats for admin dashboard
   */
  async getStats() {
    const now = new Date();
    const [
      totalPlans,
      activePlans,
      totalVouchers,
      unusedVouchers,
      activeVouchers,
      expiredVouchers,
      revokedVouchers,
      totalSubscriptions,
      activeSubscriptions,
      totalDevices,
      activeDevices,
      blockedDevices,
      totalSessions,
      activeSessions,
      totalUsers,
    ] = await Promise.all([
      WifiPlan.countDocuments(),
      WifiPlan.countDocuments({ isActive: true }),
      WifiVoucher.countDocuments(),
      WifiVoucher.countDocuments({ status: 'unused' }),
      WifiVoucher.countDocuments({ status: 'active' }),
      WifiVoucher.countDocuments({ status: 'expired' }),
      WifiVoucher.countDocuments({ status: 'revoked' }),
      WifiSubscription.countDocuments(),
      WifiSubscription.countDocuments({ status: 'active', endTime: { $gt: now } }),
      WifiDevice.countDocuments(),
      WifiDevice.countDocuments({ isActive: true }),
      WifiDevice.countDocuments({ isBlocked: true }),
      WifiSession.countDocuments(),
      WifiSession.countDocuments({ isActive: true, expiresAt: { $gt: now } }),
      CaptiveUser.countDocuments(),
    ]);

    // Revenue calculation
    const revenueAgg = await WifiVoucher.aggregate([
      { $match: { status: { $in: ['active', 'expired'] } } },
      { $group: { _id: null, total: { $sum: '$price' } } },
    ]);
    const totalRevenue = revenueAgg[0]?.total || 0;

    return {
      plans: { total: totalPlans, active: activePlans },
      vouchers: { total: totalVouchers, unused: unusedVouchers, active: activeVouchers, expired: expiredVouchers, revoked: revokedVouchers },
      subscriptions: { total: totalSubscriptions, active: activeSubscriptions },
      devices: { total: totalDevices, active: activeDevices, blocked: blockedDevices },
      sessions: { total: totalSessions, active: activeSessions },
      users: { total: totalUsers },
      revenue: { total: totalRevenue },
    };
  }

  // ─── Plan Management ──────────────────────────────────────

  async getAllPlans() {
    return WifiPlan.find().sort({ sortOrder: 1, price: 1 });
  }

  async getPlanById(id: string) {
    const plan = await WifiPlan.findById(id);
    if (!plan) throw NotFoundError('WiFi Plan');
    return plan;
  }

  async createPlan(data: CreatePlanInput) {
    const plan = await WifiPlan.create(data);
    cache.del('captive:plans:active'); // Invalidate cache
    return plan;
  }

  async updatePlan(id: string, data: Partial<CreatePlanInput>) {
    const plan = await WifiPlan.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!plan) throw NotFoundError('WiFi Plan');
    cache.del('captive:plans:active');
    return plan;
  }

  async deletePlan(id: string) {
    const plan = await WifiPlan.findById(id);
    if (!plan) throw NotFoundError('WiFi Plan');
    // Don't delete if vouchers exist for this plan
    const voucherCount = await WifiVoucher.countDocuments({ planId: id });
    if (voucherCount > 0) {
      throw BadRequestError('Cannot delete plan with existing vouchers. Deactivate it instead.');
    }
    await plan.deleteOne();
    cache.del('captive:plans:active');
    return plan;
  }

  // ─── Voucher Management ───────────────────────────────────

  async generateVouchers(data: GenerateVouchersInput, generatedBy: string) {
    const plan = await WifiPlan.findById(data.planId);
    if (!plan) throw NotFoundError('WiFi Plan');

    const vouchers = [];
    for (let i = 0; i < data.count; i++) {
      const rawCode = generateToken(4).toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 8);
      vouchers.push({
        code: `MPH-${rawCode}`,
        planId: plan._id,
        duration: plan.duration,
        tier: plan.tier,
        price: plan.price,
        status: 'unused' as const,
        generatedBy,
      });
    }

    const created = await WifiVoucher.insertMany(vouchers);
    logger.info(`[CAPTIVE] ${created.length} vouchers generated for plan ${plan.name} by ${generatedBy}`);
    return created;
  }

  async getVouchers(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.status) query.status = filters.status;
    if (filters.tier) query.tier = filters.tier;
    if (filters.phone) query.phone = { $regex: filters.phone, $options: 'i' };
    if (filters.planId) query.planId = filters.planId;

    const [vouchers, total] = await Promise.all([
      WifiVoucher.find(query)
        .populate('planId', 'name tier duration price')
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      WifiVoucher.countDocuments(query),
    ]);

    return { vouchers, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async revokeVoucher(id: string) {
    const voucher = await WifiVoucher.findById(id);
    if (!voucher) throw NotFoundError('Voucher');
    if (voucher.status === 'revoked') throw BadRequestError('Voucher already revoked.');

    // End related sessions
    if (voucher.phone) {
      const subscription = await WifiSubscription.findOne({ voucherId: voucher._id });
      if (subscription) {
        subscription.status = 'cancelled';
        await subscription.save();

        const sessions = await WifiSession.find({
          subscriptionId: subscription._id,
          isActive: true,
        });

        for (const session of sessions) {
          session.isActive = false;
          await session.save();
          await omada.blockClient(session.macAddress);
          cache.del(`session:valid:${session.macAddress}`);
        }
      }
    }

    voucher.status = 'revoked';
    await voucher.save();

    logger.info(`[CAPTIVE] Voucher ${voucher.code} revoked`);
    return voucher;
  }

  // ─── Device Management ────────────────────────────────────

  async getDevices(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.isBlocked !== undefined) query.isBlocked = filters.isBlocked === 'true';
    if (filters.isActive !== undefined) query.isActive = filters.isActive === 'true';
    if (filters.phone) query.phone = { $regex: filters.phone, $options: 'i' };

    const [devices, total] = await Promise.all([
      WifiDevice.find(query)
        .sort({ lastSeen: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      WifiDevice.countDocuments(query),
    ]);

    return { devices, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async blockDevice(macAddress: string) {
    const mac = macAddress.toUpperCase();
    await omada.blockClient(mac);

    const device = await WifiDevice.findOneAndUpdate(
      { macAddress: mac },
      { isBlocked: true, isActive: false },
      { new: true }
    );
    if (!device) throw NotFoundError('Device');

    // End all active sessions for this device
    await WifiSession.updateMany(
      { macAddress: mac, isActive: true },
      { isActive: false }
    );
    cache.del(`session:valid:${mac}`);

    logger.info(`[CAPTIVE] Device ${mac} blocked`);
    return device;
  }

  async unblockDevice(macAddress: string) {
    const mac = macAddress.toUpperCase();
    await omada.unblockClient(mac);

    const device = await WifiDevice.findOneAndUpdate(
      { macAddress: mac },
      { isBlocked: false },
      { new: true }
    );
    if (!device) throw NotFoundError('Device');

    logger.info(`[CAPTIVE] Device ${mac} unblocked`);
    return device;
  }

  // ─── Session Management ───────────────────────────────────

  async getSessions(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.isActive !== undefined) query.isActive = filters.isActive === 'true';
    if (filters.phone) query.phone = { $regex: filters.phone, $options: 'i' };

    const [sessions, total] = await Promise.all([
      WifiSession.find(query)
        .populate('subscriptionId', 'planId startTime endTime status')
        .sort({ loginTime: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      WifiSession.countDocuments(query),
    ]);

    return { sessions, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async endSession(sessionId: string) {
    const session = await WifiSession.findById(sessionId);
    if (!session) throw NotFoundError('Session');
    if (!session.isActive) throw BadRequestError('Session already ended.');

    session.isActive = false;
    await session.save();

    await omada.blockClient(session.macAddress);
    cache.del(`session:valid:${session.macAddress}`);

    await WifiDevice.findOneAndUpdate(
      { macAddress: session.macAddress },
      { isActive: false, lastSeen: new Date() }
    );

    logger.info(`[CAPTIVE] Session ended: ${session.phone} on ${session.macAddress}`);
    return session;
  }

  // ─── Subscription Management ──────────────────────────────

  async getSubscriptions(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.status) query.status = filters.status;
    if (filters.phone) query.phone = { $regex: filters.phone, $options: 'i' };

    const [subscriptions, total] = await Promise.all([
      WifiSubscription.find(query)
        .populate('planId', 'name tier duration price deviceLimit')
        .populate('voucherId', 'code')
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      WifiSubscription.countDocuments(query),
    ]);

    return { subscriptions, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  // ─── Cleanup ──────────────────────────────────────────────

  /**
   * Expire stale sessions and subscriptions
   * Should be called periodically (e.g., every 5 minutes)
   */
  async cleanupExpired() {
    const now = new Date();

    // Expire sessions
    const expiredSessions = await WifiSession.find({
      isActive: true,
      expiresAt: { $lte: now },
    });

    for (const session of expiredSessions) {
      session.isActive = false;
      await session.save();
      cache.del(`session:valid:${session.macAddress}`);
    }

    // Expire subscriptions
    await WifiSubscription.updateMany(
      { status: 'active', endTime: { $lte: now } },
      { status: 'expired' }
    );

    // Expire vouchers
    await WifiVoucher.updateMany(
      { status: 'active', expiresAt: { $lte: now } },
      { status: 'expired' }
    );

    // Deactivate devices with no active sessions
    const activeSessionMacs = await WifiSession.distinct('macAddress', { isActive: true });
    await WifiDevice.updateMany(
      { isActive: true, macAddress: { $nin: activeSessionMacs } },
      { isActive: false }
    );

    if (expiredSessions.length > 0) {
      logger.info(`[CAPTIVE] Cleanup: expired ${expiredSessions.length} sessions`);
    }

    return { expiredSessions: expiredSessions.length };
  }

  // ─── Users Management ─────────────────────────────────────

  async getUsers(pagination: PaginationQuery) {
    const [users, total] = await Promise.all([
      CaptiveUser.find()
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
      CaptiveUser.countDocuments(),
    ]);

    return { users, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }
}

export const captiveService = new CaptiveService();
