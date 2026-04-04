import { WifiVoucher, WifiDevice, WifiPlan } from './captive.model.js';
import { generateToken } from '../../shared/utils/encryption.js';
import { env } from '../../shared/config/environment.js';
import { eventBus, SystemEvents } from '../../shared/events/eventBus.js';
import { createAuditLog } from '../../shared/middleware/audit.js';
import { logger } from '../../shared/utils/logger.js';
import { NotFoundError, BadRequestError } from '../../shared/middleware/errorHandler.js';
import { paginationMeta, type PaginationQuery } from '../../shared/utils/pagination.js';
import axios from 'axios';

// TP-Link Omada API adapter (mock-ready)
class OmadaAdapter {
  private baseUrl: string;
  private token: string | null = null;

  constructor() {
    this.baseUrl = `${env.OMADA_CONTROLLER_URL}:${env.OMADA_CONTROLLER_PORT}`;
  }

  private async authenticate() {
    try {
      const res = await axios.post(`${this.baseUrl}/api/v2/login`, {
        username: env.OMADA_OPERATOR_USER,
        password: env.OMADA_OPERATOR_PASS,
      }, { httpsAgent: new (await import('https')).Agent({ rejectUnauthorized: false }) });
      this.token = res.data?.result?.token;
    } catch (err) {
      logger.warn('Omada authentication failed — running in mock mode');
      this.token = null;
    }
  }

  async authorizeClient(macAddress: string, duration: number) {
    if (!this.token) await this.authenticate();
    if (!this.token) {
      logger.info(`[MOCK] Authorizing client ${macAddress} for ${duration}h`);
      return { mock: true, authorized: true };
    }
    try {
      const res = await axios.post(`${this.baseUrl}/api/v2/sites/${env.OMADA_SITE_ID}/cmd/clients/${macAddress}/authorize`, {
        authorizeDuration: duration * 60, // minutes
      }, { headers: { Authorization: `Bearer ${this.token}` } });
      return res.data;
    } catch (err) {
      logger.error('Omada authorize client failed:', err);
      throw BadRequestError('Failed to authorize WiFi access');
    }
  }

  async blockClient(macAddress: string) {
    if (!this.token) await this.authenticate();
    if (!this.token) {
      logger.info(`[MOCK] Blocking client ${macAddress}`);
      return { mock: true, blocked: true };
    }
    try {
      const res = await axios.post(`${this.baseUrl}/api/v2/sites/${env.OMADA_SITE_ID}/cmd/clients/${macAddress}/block`, {}, {
        headers: { Authorization: `Bearer ${this.token}` },
      });
      return res.data;
    } catch (err) {
      logger.error('Omada block client failed:', err);
      throw BadRequestError('Failed to block device');
    }
  }
}

const omada = new OmadaAdapter();

class CaptiveService {
  // ─── Plans ──────────────────────────────────────────────
  async getPlans() {
    return WifiPlan.find({ isActive: true }).sort({ price: 1 });
  }

  async createPlan(data: any) {
    return WifiPlan.create(data);
  }

  // ─── Vouchers ───────────────────────────────────────────
  async generateVouchers(count: number, planId: string, generatedBy: string) {
    const plan = await WifiPlan.findById(planId);
    if (!plan) throw NotFoundError('WiFi Plan');

    const vouchers = [];
    for (let i = 0; i < count; i++) {
      const code = generateToken(4).toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 8);
      vouchers.push({
        code: `MPH-${code}`,
        duration: plan.duration,
        bandwidth: plan.bandwidth,
        plan: plan.plan,
        price: plan.price,
        generatedBy,
      });
    }

    const created = await WifiVoucher.insertMany(vouchers);
    await createAuditLog({ userId: generatedBy, action: 'wifi.generate_vouchers', resource: 'vouchers', details: { count, planId } });
    return created;
  }

  async activateVoucher(code: string, macAddress: string, userId?: string) {
    const voucher = await WifiVoucher.findOne({ code, status: 'unused' });
    if (!voucher) throw BadRequestError('Invalid or already used voucher code');

    // Activate on Omada controller
    await omada.authorizeClient(macAddress, voucher.duration);

    voucher.status = 'active';
    voucher.activatedAt = new Date();
    voucher.expiresAt = new Date(Date.now() + voucher.duration * 60 * 60 * 1000);
    voucher.macAddress = macAddress;
    if (userId) voucher.tenant = userId as any;
    await voucher.save();

    // Track device
    await WifiDevice.findOneAndUpdate(
      { macAddress },
      { macAddress, tenant: userId || null, lastSeen: new Date() },
      { upsert: true }
    );

    eventBus.publish(SystemEvents.WIFI_VOUCHER_ACTIVATED, { voucherId: voucher._id, macAddress });
    return voucher;
  }

  async getVouchers(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.status) query.status = filters.status;
    if (filters.plan) query.plan = filters.plan;
    const [vouchers, total] = await Promise.all([
      WifiVoucher.find(query).populate('tenant', 'firstName lastName').populate('generatedBy', 'firstName lastName')
        .sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
      WifiVoucher.countDocuments(query),
    ]);
    return { vouchers, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async revokeVoucher(id: string, adminId: string) {
    const voucher = await WifiVoucher.findById(id);
    if (!voucher) throw NotFoundError('Voucher');
    if (voucher.macAddress) {
      await omada.blockClient(voucher.macAddress);
    }
    voucher.status = 'revoked';
    await voucher.save();
    await createAuditLog({ userId: adminId, action: 'wifi.revoke_voucher', resource: 'vouchers', resourceId: id });
    return voucher;
  }

  // ─── Devices ────────────────────────────────────────────
  async getDevices(pagination: PaginationQuery) {
    const [devices, total] = await Promise.all([
      WifiDevice.find().populate('tenant', 'firstName lastName').sort({ lastSeen: -1 }).skip(pagination.skip).limit(pagination.limit),
      WifiDevice.countDocuments(),
    ]);
    return { devices, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async blockDevice(macAddress: string, adminId: string) {
    await omada.blockClient(macAddress);
    const device = await WifiDevice.findOneAndUpdate({ macAddress }, { isBlocked: true }, { new: true });
    await createAuditLog({ userId: adminId, action: 'wifi.block_device', resource: 'devices', details: { macAddress } });
    return device;
  }

  // ─── Stats ──────────────────────────────────────────────
  async getStats() {
    const [totalVouchers, activeVouchers, unusedVouchers, totalDevices, blockedDevices] = await Promise.all([
      WifiVoucher.countDocuments(),
      WifiVoucher.countDocuments({ status: 'active' }),
      WifiVoucher.countDocuments({ status: 'unused' }),
      WifiDevice.countDocuments(),
      WifiDevice.countDocuments({ isBlocked: true }),
    ]);
    return { vouchers: { total: totalVouchers, active: activeVouchers, unused: unusedVouchers }, devices: { total: totalDevices, blocked: blockedDevices } };
  }
}

export const captiveService = new CaptiveService();
