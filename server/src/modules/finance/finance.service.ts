import axios from 'axios';
import { Payment, Invoice, Expense, Transaction, Wallet } from './finance.model.js';
import { PaymentStatus } from '../../shared/config/constants.js';
import { env } from '../../shared/config/environment.js';
import { generateRefCode, hashSHA256 } from '../../shared/utils/encryption.js';
import { eventBus, SystemEvents } from '../../shared/events/eventBus.js';
import { createAuditLog } from '../../shared/middleware/audit.js';
import { sendEmail, emailTemplates } from '../../shared/utils/emailService.js';
import { logger } from '../../shared/utils/logger.js';
import { AppError, NotFoundError, ConflictError, BadRequestError } from '../../shared/middleware/errorHandler.js';
import { paginationMeta, type PaginationQuery } from '../../shared/utils/pagination.js';
import type { InitiatePaymentInput, CreateInvoiceInput, RecordExpenseInput } from './finance.validation.js';
import { User } from '../auth/auth.model.js';

class FinanceService {
  // ─── Payments ───────────────────────────────────────────
  async initiatePayment(input: InitiatePaymentInput, userId: string) {
    // Idempotency check — prevent duplicate payments
    const existing = await Payment.findOne({ internalRef: input.idempotencyKey });
    if (existing) {
      if (existing.status === PaymentStatus.COMPLETED) throw ConflictError('Payment already completed');
      return existing; // Return existing pending payment
    }

    const internalRef = generateRefCode('PAY');

    const payment = await Payment.create({
      tenant: userId,
      amount: input.amount,
      method: input.method,
      purpose: input.purpose,
      description: input.description,
      internalRef,
      invoice: input.invoiceId || null,
      status: PaymentStatus.PENDING,
    });

    // If Moolre, initiate gateway payment
    let gatewayData: any = null;
    if (input.method === 'moolre' && env.MOOLRE_API_KEY) {
      try {
        const response = await axios.post(`${env.MOOLRE_API_URL}/payments/initiate`, {
          amount: input.amount,
          reference: internalRef,
          callback_url: `${env.CLIENT_URL}/payments/callback`,
          return_url: `${env.CLIENT_URL}/payments/verify/${internalRef}`,
        }, {
          headers: {
            'Content-Type': 'application/json',
            'X-API-USER': env.MOOLRE_API_USER,
            'X-API-KEY': env.MOOLRE_API_KEY,
            'X-API-PUBKEY': env.MOOLRE_API_PUBKEY,
            'X-API-VASKEY': env.MOOLRE_API_VASKEY,
          },
        });
        gatewayData = response.data;
        payment.gatewayRef = response.data?.reference || '';
        payment.status = PaymentStatus.PROCESSING;
        payment.metadata = { gatewayResponse: response.data };
        await payment.save();
      } catch (err) {
        logger.error('Moolre payment initiation failed:', err);
        // Payment stays pending, can retry
      }
    } else if (input.method === 'cash') {
      // Cash payments are marked as completed immediately (verified by staff)
      payment.status = PaymentStatus.COMPLETED;
      payment.verifiedAt = new Date();
      await payment.save();

      await this.recordTransaction(payment);
      eventBus.publish(SystemEvents.PAYMENT_COMPLETED, { paymentId: payment._id, userId, amount: input.amount });
    }

    eventBus.publish(SystemEvents.PAYMENT_INITIATED, { paymentId: payment._id, userId, amount: input.amount });
    return { payment, gatewayData };
  }

  async verifyPaymentWebhook(reference: string, gatewayRef: string, status: string) {
    // NEVER trust frontend — only verify via webhook
    const payment = await Payment.findOne({ internalRef: reference });
    if (!payment) throw NotFoundError('Payment');
    if (payment.status === PaymentStatus.COMPLETED) return payment; // Already verified

    if (status === 'success' || status === 'completed') {
      payment.status = PaymentStatus.COMPLETED;
      payment.gatewayRef = gatewayRef;
      payment.verifiedAt = new Date();
      await payment.save();

      await this.recordTransaction(payment);

      // Update invoice if linked
      if (payment.invoice) {
        await Invoice.findByIdAndUpdate(payment.invoice, { status: 'paid', paidAt: new Date() });
      }

      const user = await User.findById(payment.tenant);
      if (user) {
        const template = emailTemplates.paymentConfirmation(user.firstName, `GHS ${payment.amount}`, payment.internalRef);
        sendEmail({ to: user.email, ...template }).catch(() => {});
      }

      eventBus.publish(SystemEvents.PAYMENT_COMPLETED, { paymentId: payment._id, userId: payment.tenant, amount: payment.amount });
    } else {
      payment.status = PaymentStatus.FAILED;
      await payment.save();
      eventBus.publish(SystemEvents.PAYMENT_FAILED, { paymentId: payment._id, userId: payment.tenant });
    }

    return payment;
  }

  async getPayments(pagination: PaginationQuery, filters: Record<string, any> = {}, userId?: string) {
    const query: any = {};
    if (userId) query.tenant = userId;
    if (filters.status) query.status = filters.status;
    if (filters.purpose) query.purpose = filters.purpose;
    const [payments, total] = await Promise.all([
      Payment.find(query).populate('tenant', 'firstName lastName email').sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      Payment.countDocuments(query),
    ]);
    return { payments, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  // ─── Invoices ───────────────────────────────────────────
  async createInvoice(input: CreateInvoiceInput, creatorId: string) {
    const invoiceNumber = generateRefCode('INV');
    const items = input.items.map(item => ({ ...item, total: item.quantity * item.unitPrice }));
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const total = subtotal + (input.tax || 0);

    const invoice = await Invoice.create({
      tenant: input.tenantId,
      invoiceNumber,
      items,
      subtotal,
      tax: input.tax || 0,
      total,
      dueDate: new Date(input.dueDate),
      notes: input.notes,
      status: 'sent',
    });

    eventBus.publish(SystemEvents.INVOICE_GENERATED, { invoiceId: invoice._id, tenantId: input.tenantId, total });
    await createAuditLog({ userId: creatorId, action: 'invoice.create', resource: 'invoices', resourceId: invoice._id.toString() });
    return invoice;
  }

  async getInvoices(pagination: PaginationQuery, filters: Record<string, any> = {}, tenantId?: string) {
    const query: any = {};
    if (tenantId) query.tenant = tenantId;
    if (filters.status) query.status = filters.status;
    const [invoices, total] = await Promise.all([
      Invoice.find(query).populate('tenant', 'firstName lastName email').sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      Invoice.countDocuments(query),
    ]);
    return { invoices, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  async getInvoiceById(id: string) {
    const invoice = await Invoice.findById(id).populate('tenant', 'firstName lastName email phone');
    if (!invoice) throw NotFoundError('Invoice');
    return invoice;
  }

  // ─── Expenses ───────────────────────────────────────────
  async recordExpense(input: RecordExpenseInput, userId: string) {
    const expense = await Expense.create({ ...input, recordedBy: userId, date: input.date ? new Date(input.date) : new Date() });
    await this.recordTransaction({
      type: 'expense', amount: input.amount, internalRef: generateRefCode('EXP'), description: input.description, tenant: null,
    } as any);
    eventBus.publish(SystemEvents.EXPENSE_RECORDED, { expenseId: expense._id, amount: input.amount, category: input.category });
    return expense;
  }

  async getExpenses(pagination: PaginationQuery, filters: Record<string, any> = {}) {
    const query: any = {};
    if (filters.category) query.category = filters.category;
    if (filters.startDate && filters.endDate) {
      query.date = { $gte: new Date(filters.startDate as string), $lte: new Date(filters.endDate as string) };
    }
    const [expenses, total] = await Promise.all([
      Expense.find(query).populate('recordedBy', 'firstName lastName').populate('approvedBy', 'firstName lastName')
        .sort(pagination.sort).skip(pagination.skip).limit(pagination.limit),
      Expense.countDocuments(query),
    ]);
    return { expenses, meta: paginationMeta(pagination.page, pagination.limit, total) };
  }

  // ─── Wallet ─────────────────────────────────────────────
  async getWallet(tenantId: string) {
    let wallet = await Wallet.findOne({ tenant: tenantId });
    if (!wallet) {
      wallet = await Wallet.create({ tenant: tenantId });
    }
    return wallet;
  }

  // ─── Reports ────────────────────────────────────────────
  async getRevenueSummary(startDate: string, endDate: string) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const [revenue, expenses, paymentsByPurpose] = await Promise.all([
      Payment.aggregate([
        { $match: { status: PaymentStatus.COMPLETED, createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: { date: { $gte: start, $lte: end } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { status: PaymentStatus.COMPLETED, createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: '$purpose', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
    ]);

    const totalRevenue = revenue[0]?.total || 0;
    const totalExpenses = expenses[0]?.total || 0;

    return {
      period: { start: startDate, end: endDate },
      revenue: { total: totalRevenue, count: revenue[0]?.count || 0 },
      expenses: { total: totalExpenses, count: expenses[0]?.count || 0 },
      profit: totalRevenue - totalExpenses,
      breakdown: paymentsByPurpose.map((p: any) => ({ purpose: p._id, total: p.total, count: p.count })),
    };
  }

  // ─── Private ────────────────────────────────────────────
  private async recordTransaction(payment: any) {
    await Transaction.create({
      type: payment.type || 'payment',
      amount: payment.amount,
      reference: payment.internalRef,
      idempotencyKey: hashSHA256(`txn-${payment.internalRef}-${Date.now()}`),
      description: payment.description || `Payment: ${payment.purpose || 'general'}`,
      userId: payment.tenant,
    });
  }
}

export const financeService = new FinanceService();
