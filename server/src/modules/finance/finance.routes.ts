import { Router } from 'express';
import { financeController } from './finance.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { audit } from '../../shared/middleware/audit.js';
import { paymentLimiter } from '../../shared/middleware/rateLimiter.js';
import { UserRole } from '../../shared/config/constants.js';
import { initiatePaymentSchema, createInvoiceSchema, recordExpenseSchema } from './finance.validation.js';

const router = Router();

// Webhook — NO auth (gateway calls this)
router.post('/payments/webhook', (req, res, next) => financeController.webhookHandler(req, res, next));

// All other routes require auth
router.use(authenticate);

// Payments
router.post('/payments/initiate', paymentLimiter, validate(initiatePaymentSchema), audit('initiate', 'payments'), (req, res, next) => financeController.initiatePayment(req, res, next));
router.get('/payments', (req, res, next) => financeController.getPayments(req, res, next));

// Invoices
router.post('/invoices', authorize(UserRole.ADMIN, UserRole.STAFF_RECEPTION), validate(createInvoiceSchema), audit('create', 'invoices'), (req, res, next) => financeController.createInvoice(req, res, next));
router.get('/invoices', (req, res, next) => financeController.getInvoices(req, res, next));
router.get('/invoices/:id', (req, res, next) => financeController.getInvoiceById(req, res, next));

// Expenses
router.post('/expenses', authorize(UserRole.ADMIN), validate(recordExpenseSchema), audit('create', 'expenses'), (req, res, next) => financeController.recordExpense(req, res, next));
router.get('/expenses', authorize(UserRole.ADMIN), (req, res, next) => financeController.getExpenses(req, res, next));

// Wallet
router.get('/wallets/me', (req, res, next) => financeController.getWallet(req, res, next));
router.get('/wallets/:tenantId', authorize(UserRole.ADMIN), (req, res, next) => financeController.getWallet(req, res, next));

// Reports
router.get('/reports/revenue', authorize(UserRole.ADMIN), (req, res, next) => financeController.getRevenueSummary(req, res, next));

export default router;
