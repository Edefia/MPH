import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Wallet, TrendingUp, AlertTriangle, CheckCircle, Search,
  RefreshCcw, Download, ChevronLeft, ChevronRight, Clock,
  ShieldCheck, BarChart3, CreditCard, XCircle,
} from 'lucide-react';
import '../RestaurantPages.css';
import './PaymentManagementPage.css';

const PAY_STATUS_CLASS: Record<string, string> = {
  paid: 'rp-tag--confirmed', pending: 'rp-tag--pending',
  awaiting_otp: 'rp-tag--preparing', unpaid: 'rp-tag--cancelled',
  refunded: 'rp-tag--ready',
};

const summarizeItems = (items: any[]) => {
  if (!items?.length) return '—';
  const first = items.slice(0, 2).map((i: any) => `${i.quantity}x ${i.name}`);
  const rest = items.length - 2;
  return rest > 0 ? `${first.join(', ')} +${rest}` : first.join(', ');
};

const getPaginationRange = (currentPage: number, totalPages: number) => {
  const delta = 2;
  const range = [];
  const rangeWithDots = [];
  let l;

  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
      range.push(i);
    }
  }

  for (const i of range) {
    if (l) {
      if (i - l === 2) {
        rangeWithDots.push(l + 1);
      } else if (i - l !== 1) {
        rangeWithDots.push('...');
      }
    }
    rangeWithDots.push(i);
    l = i;
  }
  return rangeWithDots;
};

export default function PaymentManagementPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'transactions' | 'recovery' | 'analytics'>('transactions');
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const limit = 15;

  // ── Dashboard Stats ──
  const { data: dashData } = useQuery({
    queryKey: ['payment-dashboard', period],
    queryFn: async () => (await api.get(`/restaurant/admin/payments/dashboard?period=${period}`)).data.data.dashboard,
    refetchInterval: 30000,
  });

  // ── Transactions ──
  const { data: txData, isLoading: txLoading } = useQuery({
    queryKey: ['payment-transactions', page, search, statusFilter, methodFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (methodFilter) params.set('method', methodFilter);
      return (await api.get(`/restaurant/admin/payments/transactions?${params}`)).data;
    },
    refetchInterval: 15000,
    enabled: tab === 'transactions',
  });

  const transactions = txData?.data?.transactions || [];
  const txMeta = txData?.meta || { page: 1, totalPages: 1, total: 0 };

  // ── Failed Payments ──
  const { data: failedData, isLoading: failedLoading } = useQuery({
    queryKey: ['payment-failed'],
    queryFn: async () => (await api.get('/restaurant/admin/payments/failed')).data.data.payments,
    refetchInterval: 15000,
    enabled: tab === 'recovery',
  });

  // ── Analytics ──
  const { data: analyticsData } = useQuery({
    queryKey: ['payment-analytics'],
    queryFn: async () => (await api.get('/restaurant/admin/payments/analytics?days=7')).data.data.analytics,
    enabled: tab === 'analytics',
  });

  // ── Mutations ──
  const recoverMut = useMutation({
    mutationFn: async (id: string) => { await api.post(`/restaurant/admin/payments/recover/${id}`); },
    onSuccess: () => { toast.success('Recovery logged'); qc.invalidateQueries({ queryKey: ['payment-failed'] }); },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Recovery failed'),
  });

  const verifyMut = useMutation({
    mutationFn: async (id: string) => { await api.post(`/restaurant/admin/payments/verify/${id}`); },
    onSuccess: () => {
      toast.success('Payment verified');
      qc.invalidateQueries({ queryKey: ['payment-transactions'] });
      qc.invalidateQueries({ queryKey: ['payment-dashboard'] });
      qc.invalidateQueries({ queryKey: ['payment-failed'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Verification failed'),
  });

  const d = dashData || {} as any;

  const exportCSV = () => {
    if (!transactions.length) return;
    const headers = ['Order #', 'Customer', 'Phone', 'Amount', 'Method', 'Status', 'Date'];
    const rows = transactions.map((t: any) => [
      t.orderNumber, t.guestName, t.guestPhone, t.total?.toFixed(2),
      t.paymentMethod, t.paymentStatus, new Date(t.createdAt).toLocaleString(),
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `payments_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported');
  };

  // ── Analytics helpers ──
  const maxRevenue = analyticsData?.dailyRevenue?.reduce((m: number, d: any) => Math.max(m, d.revenue), 0) || 1;
  const methodColors: Record<string, string> = { cash: '#D4A843', moolre: '#4A7FB5', mobile_money: '#2D8B6F' };
  const methodLabels: Record<string, string> = { cash: 'Cash', moolre: 'Mobile Money', mobile_money: 'MoMo (Legacy)' };
  const funnel = analyticsData?.funnel || { total: 1, paid: 0, pending: 0, unpaid: 0, refunded: 0 };
  const funnelTotal = Math.max(funnel.total, 1);

  return (
    <div className="rp-page">
      {/* Header */}
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Payment Management</h1>
          <p className="rp-page-subtitle">Monitor revenue, track transactions & manage payment recovery</p>
        </div>
        <div className="rp-header-actions" style={{ gap: 8 }}>
          <div className="pm-period-toggle">
            {(['today', 'week', 'month'] as const).map(p => (
              <button key={p} className={`pm-period-btn ${period === p ? 'pm-period-btn--active' : ''}`} onClick={() => setPeriod(p)}>
                {p === 'today' ? 'Today' : p === 'week' ? '7 Days' : '30 Days'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="pm-stats">
        <div className="pm-stat-card pm-stat-card--success">
          <span className="pm-stat-label">Revenue</span>
          <span className="pm-stat-value pm-stat-value--gold">GHS {(d.totalRevenue || 0).toFixed(2)}</span>
          <span className="pm-stat-sub">{d.paidCount || 0} paid orders</span>
        </div>
        <div className="pm-stat-card pm-stat-card--info">
          <span className="pm-stat-label">Avg. Order</span>
          <span className="pm-stat-value">GHS {(d.avgOrderValue || 0).toFixed(2)}</span>
          <span className="pm-stat-sub">{d.totalOrders || 0} total orders</span>
        </div>
        <div className="pm-stat-card pm-stat-card--warning">
          <span className="pm-stat-label">Pending</span>
          <span className="pm-stat-value">{d.pendingCount || 0}</span>
          <span className="pm-stat-sub">GHS {(d.pendingAmount || 0).toFixed(2)}</span>
        </div>
        <div className="pm-stat-card pm-stat-card--danger">
          <span className="pm-stat-label">Unpaid</span>
          <span className="pm-stat-value pm-stat-value--danger">{d.unpaidCount || 0}</span>
          <span className="pm-stat-sub">GHS {(d.unpaidAmount || 0).toFixed(2)}</span>
        </div>
        <div className="pm-stat-card">
          <span className="pm-stat-label">Conversion</span>
          <span className="pm-stat-value pm-stat-value--success">{(d.conversionRate || 0).toFixed(1)}%</span>
          <span className="pm-stat-sub">{d.momoCount || 0} MoMo · {d.cashCount || 0} Cash</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="rp-tabs">
        {([
          { key: 'transactions' as const, label: 'All Transactions', icon: <CreditCard size={14} /> },
          { key: 'recovery' as const, label: 'Payment Recovery', icon: <AlertTriangle size={14} /> },
          { key: 'analytics' as const, label: 'Analytics', icon: <BarChart3 size={14} /> },
        ]).map(t => (
          <button key={t.key} className={`rp-tab ${tab === t.key ? 'rp-tab--active' : ''}`}
            onClick={() => { setTab(t.key); setPage(1); }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* ─── Tab: Transactions ─── */}
      {tab === 'transactions' && (
        <div className="rp-card">
          <div className="pm-toolbar">
            <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
              <input className="pm-search" style={{ paddingLeft: 32 }} placeholder="Search order #, name, phone..."
                value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <select className="pm-filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending,awaiting_otp">Pending</option>
              <option value="unpaid">Unpaid</option>
              <option value="refunded">Refunded</option>
            </select>
            <select className="pm-filter-select" value={methodFilter} onChange={e => { setMethodFilter(e.target.value); setPage(1); }}>
              <option value="">All Methods</option>
              <option value="momo">Mobile Money</option>
              <option value="cash">Cash</option>
            </select>
            <button className="pm-action-btn pm-export-btn" onClick={exportCSV}><Download size={13} /> Export CSV</button>
          </div>

          <div className="rp-table-wrap">
            <table className="rp-table">
              <thead>
                <tr>
                  <th>Order #</th><th>Customer</th><th>Items</th>
                  <th>Amount</th><th>Method</th><th>Payment</th><th>Time</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {txLoading ? (
                  <tr><td colSpan={8} className="rp-text-center rp-py-8">Loading...</td></tr>
                ) : !transactions.length ? (
                  <tr><td colSpan={8} className="rp-text-center rp-py-8">No transactions found.</td></tr>
                ) : transactions.map((t: any) => (
                  <tr key={t._id || t.id}>
                    <td><span className="rp-mono rp-text-bold">{t.orderNumber}</span></td>
                    <td>
                      <span className="rp-item-name">{t.guestName || 'Guest'}</span>
                      <div className="rp-item-meta">{t.guestPhone || '—'}</div>
                    </td>
                    <td><span className="pm-items-summary" title={t.items?.map((i: any) => `${i.quantity}x ${i.name}`).join(', ')}>{summarizeItems(t.items)}</span></td>
                    <td><span className="rp-text-gold rp-text-bold">GHS {t.total?.toFixed(2)}</span></td>
                    <td><span style={{ fontSize: '0.75rem' }}>{t.paymentMethod === 'cash' ? '💵 Cash' : '📱 MoMo'}</span></td>
                    <td><span className={`rp-tag ${PAY_STATUS_CLASS[t.paymentStatus] || ''}`}>{t.paymentStatus}</span></td>
                    <td>
                      <div className="rp-item-meta"><Clock size={11} /> {new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      <div className="rp-item-meta">{new Date(t.createdAt).toLocaleDateString()}</div>
                    </td>
                    <td>
                      {t.paymentStatus !== 'paid' && t.paymentStatus !== 'refunded' && (
                        <button className="pm-action-btn pm-action-btn--success" onClick={() => verifyMut.mutate(t._id || t.id)}
                          disabled={verifyMut.isPending}>
                          <CheckCircle size={12} /> Verify
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {txMeta.totalPages > 1 && (
            <div className="pm-pagination-container">
              <div className="pm-pagination-info">
                Showing page <strong>{txMeta.page}</strong> of <strong>{txMeta.totalPages}</strong> ({txMeta.total} total)
              </div>
              <div className="pm-pagination-controls">
                <button
                  className="pm-page-btn pm-page-btn-nav"
                  disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>
                
                {getPaginationRange(txMeta.page, txMeta.totalPages).map((p, idx) => (
                  p === '...' ? (
                    <span key={idx} className="pm-page-dots">...</span>
                  ) : (
                    <button
                      key={idx}
                      className={`pm-page-btn ${page === p ? 'pm-page-btn--active' : ''}`}
                      onClick={() => setPage(p as number)}
                    >
                      {p}
                    </button>
                  )
                ))}

                <button
                  className="pm-page-btn pm-page-btn-nav"
                  disabled={page >= txMeta.totalPages}
                  onClick={() => setPage(p => p + 1)}
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── Tab: Recovery ─── */}
      {tab === 'recovery' && (
        <div className="rp-card">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={16} style={{ color: '#D4A843' }} />
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Failed/stuck MoMo payments from the last 24 hours. Review and take action.
            </span>
            {failedData?.length > 0 && (
              <span className="rp-tag rp-tag--pending" style={{ marginLeft: 'auto' }}>{failedData.length} pending</span>
            )}
          </div>
          <div className="rp-table-wrap">
            <table className="rp-table">
              <thead>
                <tr><th>Order #</th><th>Customer</th><th>Amount</th><th>Status</th><th>Time</th><th>Recovery</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {failedLoading ? (
                  <tr><td colSpan={7} className="rp-text-center rp-py-8">Loading...</td></tr>
                ) : !failedData?.length ? (
                  <tr><td colSpan={7} className="rp-text-center rp-py-8">
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '20px 0' }}>
                      <CheckCircle size={28} style={{ color: '#2D8B6F' }} />
                      <span>No failed payments — all clear!</span>
                    </div>
                  </td></tr>
                ) : failedData.map((p: any) => (
                  <tr key={p._id || p.id}>
                    <td><span className="rp-mono rp-text-bold">{p.orderNumber}</span></td>
                    <td>
                      <span className="rp-item-name">{p.guestName}</span>
                      <div className="rp-item-meta">{p.guestPhone}</div>
                    </td>
                    <td><span className="rp-text-gold rp-text-bold">GHS {p.total?.toFixed(2)}</span></td>
                    <td><span className={`rp-tag ${PAY_STATUS_CLASS[p.paymentStatus] || ''}`}>{p.paymentStatus}</span></td>
                    <td>
                      <div className="rp-item-meta"><Clock size={11} /> {new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </td>
                    <td>
                      {p.recoveryAttempts > 0 ? (
                        <span className="pm-recovery-badge pm-recovery-badge--attempted">
                          <RefreshCcw size={10} /> {p.recoveryAttempts} attempt{p.recoveryAttempts > 1 ? 's' : ''}
                        </span>
                      ) : (
                        <span className="pm-recovery-badge pm-recovery-badge--new">New</span>
                      )}
                    </td>
                    <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button className="pm-action-btn" onClick={() => recoverMut.mutate(p._id || p.id)} disabled={recoverMut.isPending}>
                        <RefreshCcw size={11} /> Log
                      </button>
                      <button className="pm-action-btn pm-action-btn--success" onClick={() => verifyMut.mutate(p._id || p.id)} disabled={verifyMut.isPending}>
                        <ShieldCheck size={11} /> Verify Paid
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Tab: Analytics ─── */}
      {tab === 'analytics' && (
        <>
          <div className="pm-analytics-grid">
            {/* Revenue Trend */}
            <div className="pm-chart-card">
              <div className="pm-chart-title"><TrendingUp size={14} style={{ display: 'inline', marginRight: 6 }} />Daily Revenue (7 days)</div>
              {analyticsData?.dailyRevenue?.length ? (
                <div className="pm-bar-chart">
                  {analyticsData.dailyRevenue.map((d: any) => (
                    <div key={d._id} className="pm-bar-col">
                      <span className="pm-bar-value">₵{d.revenue >= 1000 ? `${(d.revenue / 1000).toFixed(1)}k` : d.revenue.toFixed(0)}</span>
                      <div className="pm-bar" style={{ height: `${Math.max(4, (d.revenue / maxRevenue) * 110)}px` }} />
                      <span className="pm-bar-label">{d._id.slice(5)}</span>
                    </div>
                  ))}
                </div>
              ) : <div className="pm-empty-analytics">No revenue data yet</div>}
            </div>

            {/* By Method */}
            <div className="pm-chart-card">
              <div className="pm-chart-title"><Wallet size={14} style={{ display: 'inline', marginRight: 6 }} />By Payment Method</div>
              {analyticsData?.byMethod?.length ? (
                <div className="pm-method-list">
                  {analyticsData.byMethod.map((m: any) => (
                    <div key={m._id} className="pm-method-row">
                      <span className="pm-method-dot" style={{ background: methodColors[m._id] || '#888' }} />
                      <span className="pm-method-name">{methodLabels[m._id] || m._id}</span>
                      <div className="pm-method-stats">
                        <div className="pm-method-amount">GHS {m.total?.toFixed(2)}</div>
                        <div className="pm-method-count">{m.count} orders</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <div className="pm-empty-analytics">No data</div>}
            </div>
          </div>

          {/* Conversion Funnel */}
          <div className="pm-chart-card" style={{ marginBottom: 24 }}>
            <div className="pm-chart-title"><BarChart3 size={14} style={{ display: 'inline', marginRight: 6 }} />Payment Conversion Funnel (7 days)</div>
            <div className="pm-funnel">
              {[
                { key: 'paid', label: 'Paid', cls: 'pm-funnel-bar--paid' },
                { key: 'pending', label: 'Pending', cls: 'pm-funnel-bar--pending' },
                { key: 'unpaid', label: 'Unpaid', cls: 'pm-funnel-bar--unpaid' },
                { key: 'refunded', label: 'Refunded', cls: 'pm-funnel-bar--refunded' },
              ].map(f => (
                <div key={f.key} className="pm-funnel-row">
                  <span className="pm-funnel-label">{f.label}</span>
                  <div className="pm-funnel-bar-wrap">
                    <div className={`pm-funnel-bar ${f.cls}`} style={{ width: `${((funnel as any)[f.key] / funnelTotal) * 100}%` }} />
                  </div>
                  <span className="pm-funnel-value">{(funnel as any)[f.key]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Hourly Distribution */}
          {analyticsData?.hourly?.length > 0 && (
            <div className="pm-chart-card">
              <div className="pm-chart-title"><Clock size={14} style={{ display: 'inline', marginRight: 6 }} />Hourly Order Distribution</div>
              <div className="pm-bar-chart">
                {analyticsData.hourly.map((h: any) => {
                  const maxH = analyticsData.hourly.reduce((m: number, x: any) => Math.max(m, x.orders), 1);
                  return (
                    <div key={h._id} className="pm-bar-col">
                      <span className="pm-bar-value">{h.orders}</span>
                      <div className="pm-bar" style={{ height: `${Math.max(4, (h.orders / maxH) * 110)}px` }} />
                      <span className="pm-bar-label">{h._id}h</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
