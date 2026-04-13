import React, { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wifi, Signal, Smartphone, Users, Ticket, Clock, Shield,
  Plus, RefreshCw, Ban, Unlock, Trash2, Copy, Search,
  ChevronDown, X, BarChart3, Zap, Activity,
} from 'lucide-react';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import './WifiDashboard.css';

// ─── Types ──────────────────────────────────────────────────
interface Stats {
  plans: { total: number; active: number };
  vouchers: { total: number; unused: number; active: number; expired: number; revoked: number };
  subscriptions: { total: number; active: number };
  devices: { total: number; active: number; blocked: number };
  sessions: { total: number; active: number };
  users: { total: number };
  revenue: { total: number };
}

interface Plan {
  id: string; name: string; tier: string; duration: number;
  price: number; deviceLimit: number; description: string;
  isActive: boolean; sortOrder: number;
}

interface Voucher {
  id: string; code: string; phone: string; tier: string;
  price: number; duration: number; status: string;
  planId: { name: string; tier: string } | null;
  activatedAt: string | null; expiresAt: string | null;
  createdAt: string;
}

interface Device {
  id: string; macAddress: string; phone: string;
  deviceName: string; isActive: boolean; isBlocked: boolean;
  lastSeen: string;
}

interface WifiSession {
  id: string; phone: string; macAddress: string;
  apMac: string; ssidName: string; loginTime: string;
  expiresAt: string; isActive: boolean;
}

type Tab = 'overview' | 'plans' | 'vouchers' | 'devices' | 'sessions';

// ─── Component ──────────────────────────────────────────────
const WifiDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [showCreatePlan, setShowCreatePlan] = useState(false);
  const [showGenerateVoucher, setShowGenerateVoucher] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  // ─── Data Fetching ────────────────────────────────────────
  const { data: statsData, isLoading: loadingStats } = useQuery({
    queryKey: ['wifi-stats'],
    queryFn: () => api.get('/captive/stats').then(r => r.data.data.stats as Stats),
    refetchInterval: 30000,
  });

  const { data: plansData } = useQuery({
    queryKey: ['wifi-plans'],
    queryFn: () => api.get('/captive/admin/plans').then(r => r.data.data.plans as Plan[]),
    enabled: activeTab === 'plans' || activeTab === 'overview',
  });

  const { data: vouchersData, refetch: refetchVouchers } = useQuery({
    queryKey: ['wifi-vouchers', searchQuery],
    queryFn: () => api.get(`/captive/admin/vouchers?${searchQuery ? `phone=${searchQuery}` : ''}`).then(r => r.data.data.vouchers as Voucher[]),
    enabled: activeTab === 'vouchers',
  });

  const { data: devicesData, refetch: refetchDevices } = useQuery({
    queryKey: ['wifi-devices'],
    queryFn: () => api.get('/captive/admin/devices').then(r => r.data.data.devices as Device[]),
    enabled: activeTab === 'devices',
  });

  const { data: sessionsData, refetch: refetchSessions } = useQuery({
    queryKey: ['wifi-sessions'],
    queryFn: () => api.get('/captive/admin/sessions?isActive=true').then(r => r.data.data.sessions as WifiSession[]),
    enabled: activeTab === 'sessions',
    refetchInterval: 15000,
  });

  // ─── Mutations ────────────────────────────────────────────
  const revokeVoucher = useMutation({
    mutationFn: (id: string) => api.put(`/captive/admin/vouchers/${id}/revoke`),
    onSuccess: () => { toast.success('Voucher revoked'); refetchVouchers(); queryClient.invalidateQueries({ queryKey: ['wifi-stats'] }); },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const blockDevice = useMutation({
    mutationFn: (mac: string) => api.put(`/captive/admin/devices/${mac}/block`),
    onSuccess: () => { toast.success('Device blocked'); refetchDevices(); queryClient.invalidateQueries({ queryKey: ['wifi-stats'] }); },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const unblockDevice = useMutation({
    mutationFn: (mac: string) => api.put(`/captive/admin/devices/${mac}/unblock`),
    onSuccess: () => { toast.success('Device unblocked'); refetchDevices(); },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const endSession = useMutation({
    mutationFn: (id: string) => api.put(`/captive/admin/sessions/${id}/end`),
    onSuccess: () => { toast.success('Session ended'); refetchSessions(); queryClient.invalidateQueries({ queryKey: ['wifi-stats'] }); },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const runCleanup = useMutation({
    mutationFn: () => api.post('/captive/admin/cleanup'),
    onSuccess: (r) => { toast.success(`Cleanup: expired ${r.data.data.expiredSessions} sessions`); queryClient.invalidateQueries({ queryKey: ['wifi-stats'] }); },
  });

  const createPlan = useMutation({
    mutationFn: (data: any) => api.post('/captive/admin/plans', data),
    onSuccess: () => {
      toast.success('Plan created');
      setShowCreatePlan(false);
      queryClient.invalidateQueries({ queryKey: ['wifi-plans'] });
      queryClient.invalidateQueries({ queryKey: ['wifi-stats'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const generateVouchers = useMutation({
    mutationFn: (data: { count: number; planId: string }) => api.post('/captive/admin/vouchers/generate', data),
    onSuccess: (r) => {
      toast.success(`${r.data.data.vouchers.length} vouchers generated`);
      setShowGenerateVoucher(false);
      refetchVouchers();
      queryClient.invalidateQueries({ queryKey: ['wifi-stats'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied!');
  }, []);

  const formatDuration = (hours: number) =>
    hours >= 24 ? `${Math.floor(hours / 24)}d` : `${hours}h`;

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });

  const stats = statsData;

  // ─── Tabs ─────────────────────────────────────────────────
  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: 'Overview', icon: <BarChart3 size={16} /> },
    { key: 'plans', label: 'Plans', icon: <Zap size={16} /> },
    { key: 'vouchers', label: 'Vouchers', icon: <Ticket size={16} /> },
    { key: 'devices', label: 'Devices', icon: <Smartphone size={16} /> },
    { key: 'sessions', label: 'Sessions', icon: <Activity size={16} /> },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="wifi-dashboard"
    >
      {/* Header */}
      <div className="wifi-header">
        <div className="wifi-header__left">
          <div className="wifi-header__icon">
            <Wifi size={20} />
          </div>
          <div>
            <h1 className="wifi-header__title">WiFi Control Center</h1>
            <p className="wifi-header__sub">Manage captive portal, devices, and subscriptions</p>
          </div>
        </div>
        <div className="wifi-header__actions">
          <button className="wifi-btn wifi-btn--ghost" onClick={() => runCleanup.mutate()} title="Cleanup expired sessions">
            <RefreshCw size={16} className={runCleanup.isPending ? 'spin' : ''} />
            Cleanup
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="wifi-tabs">
        {tabs.map(t => (
          <button
            key={t.key}
            className={`wifi-tab ${activeTab === t.key ? 'wifi-tab--active' : ''}`}
            onClick={() => setActiveTab(t.key)}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* Stat Cards */}
            <div className="wifi-stats-grid">
              <StatCard icon={<Activity size={18} />} label="Active Sessions" value={stats?.sessions.active || 0} accent="success" />
              <StatCard icon={<Users size={18} />} label="Total Users" value={stats?.users.total || 0} accent="gold" />
              <StatCard icon={<Smartphone size={18} />} label="Active Devices" value={stats?.devices.active || 0} accent="blue" />
              <StatCard icon={<Ticket size={18} />} label="Unused Vouchers" value={stats?.vouchers.unused || 0} accent="warning" />
              <StatCard icon={<Signal size={18} />} label="Active Subscriptions" value={stats?.subscriptions.active || 0} accent="success" />
              <StatCard icon={<Ban size={18} />} label="Blocked Devices" value={stats?.devices.blocked || 0} accent="danger" />
            </div>

            {/* Revenue Card */}
            <div className="wifi-revenue-card">
              <div className="wifi-revenue-card__label">Total Revenue</div>
              <div className="wifi-revenue-card__amount">GH₵ {(stats?.revenue.total || 0).toFixed(2)}</div>
              <div className="wifi-revenue-card__detail">
                {stats?.vouchers.total || 0} vouchers issued • {stats?.vouchers.active || 0} active
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'plans' && (
          <motion.div key="plans" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="wifi-section-header">
              <h3>Internet Plans</h3>
              <button className="wifi-btn wifi-btn--primary" onClick={() => setShowCreatePlan(true)}>
                <Plus size={16} /> Create Plan
              </button>
            </div>
            <div className="wifi-table-wrap">
              <table className="wifi-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Tier</th>
                    <th>Duration</th>
                    <th>Price</th>
                    <th>Devices</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(plansData || []).map(p => (
                    <tr key={p.id}>
                      <td className="wifi-table__name">{p.name}</td>
                      <td><span className={`wifi-badge wifi-badge--${p.tier}`}>{p.tier}</span></td>
                      <td>{formatDuration(p.duration)}</td>
                      <td className="wifi-table__price">GH₵ {p.price.toFixed(2)}</td>
                      <td>{p.deviceLimit}</td>
                      <td><span className={`wifi-badge ${p.isActive ? 'wifi-badge--success' : 'wifi-badge--muted'}`}>{p.isActive ? 'Active' : 'Inactive'}</span></td>
                    </tr>
                  ))}
                  {(!plansData || plansData.length === 0) && (
                    <tr><td colSpan={6} className="wifi-table__empty">No plans yet. Create one to get started.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'vouchers' && (
          <motion.div key="vouchers" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="wifi-section-header">
              <h3>Vouchers</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <div className="wifi-search">
                  <Search size={14} />
                  <input
                    placeholder="Search by phone..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                </div>
                <button className="wifi-btn wifi-btn--primary" onClick={() => setShowGenerateVoucher(true)}>
                  <Plus size={16} /> Generate
                </button>
              </div>
            </div>
            <div className="wifi-table-wrap">
              <table className="wifi-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Phone</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(vouchersData || []).map(v => (
                    <tr key={v.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <code className="wifi-code">{v.code}</code>
                          <button className="wifi-icon-btn" onClick={() => copyToClipboard(v.code)} title="Copy code">
                            <Copy size={12} />
                          </button>
                        </div>
                      </td>
                      <td>{v.phone || '—'}</td>
                      <td>{v.planId?.name || '—'}</td>
                      <td><span className={`wifi-badge wifi-badge--${v.status}`}>{v.status}</span></td>
                      <td>{formatDate(v.createdAt)}</td>
                      <td>
                        {v.status !== 'revoked' && v.status !== 'expired' && (
                          <button className="wifi-icon-btn wifi-icon-btn--danger" onClick={() => revokeVoucher.mutate(v.id)} title="Revoke">
                            <Ban size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(!vouchersData || vouchersData.length === 0) && (
                    <tr><td colSpan={6} className="wifi-table__empty">No vouchers found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'devices' && (
          <motion.div key="devices" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="wifi-section-header">
              <h3>Connected Devices</h3>
              <button className="wifi-btn wifi-btn--ghost" onClick={() => refetchDevices()}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
            <div className="wifi-table-wrap">
              <table className="wifi-table">
                <thead>
                  <tr>
                    <th>MAC Address</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Last Seen</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(devicesData || []).map(d => (
                    <tr key={d.id}>
                      <td><code className="wifi-code">{d.macAddress}</code></td>
                      <td>{d.phone || '—'}</td>
                      <td>
                        {d.isBlocked ? (
                          <span className="wifi-badge wifi-badge--danger">Blocked</span>
                        ) : d.isActive ? (
                          <span className="wifi-badge wifi-badge--success">Active</span>
                        ) : (
                          <span className="wifi-badge wifi-badge--muted">Inactive</span>
                        )}
                      </td>
                      <td>{formatDate(d.lastSeen)}</td>
                      <td>
                        {d.isBlocked ? (
                          <button className="wifi-icon-btn wifi-icon-btn--success" onClick={() => unblockDevice.mutate(d.macAddress)} title="Unblock">
                            <Unlock size={14} />
                          </button>
                        ) : (
                          <button className="wifi-icon-btn wifi-icon-btn--danger" onClick={() => blockDevice.mutate(d.macAddress)} title="Block">
                            <Ban size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(!devicesData || devicesData.length === 0) && (
                    <tr><td colSpan={5} className="wifi-table__empty">No devices found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'sessions' && (
          <motion.div key="sessions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="wifi-section-header">
              <h3>Active Sessions</h3>
              <button className="wifi-btn wifi-btn--ghost" onClick={() => refetchSessions()}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
            <div className="wifi-table-wrap">
              <table className="wifi-table">
                <thead>
                  <tr>
                    <th>Phone</th>
                    <th>MAC</th>
                    <th>SSID</th>
                    <th>Login</th>
                    <th>Expires</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(sessionsData || []).map(s => (
                    <tr key={s.id}>
                      <td>{s.phone}</td>
                      <td><code className="wifi-code">{s.macAddress}</code></td>
                      <td>{s.ssidName || '—'}</td>
                      <td>{formatDate(s.loginTime)}</td>
                      <td>{formatDate(s.expiresAt)}</td>
                      <td>
                        {s.isActive && (
                          <button className="wifi-icon-btn wifi-icon-btn--danger" onClick={() => endSession.mutate(s.id)} title="End session">
                            <X size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(!sessionsData || sessionsData.length === 0) && (
                    <tr><td colSpan={6} className="wifi-table__empty">No active sessions.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Plan Modal */}
      <AnimatePresence>
        {showCreatePlan && (
          <CreatePlanModal
            onClose={() => setShowCreatePlan(false)}
            onSubmit={(data) => createPlan.mutate(data)}
            loading={createPlan.isPending}
          />
        )}
      </AnimatePresence>

      {/* Generate Vouchers Modal */}
      <AnimatePresence>
        {showGenerateVoucher && (
          <GenerateVoucherModal
            plans={plansData || []}
            onClose={() => setShowGenerateVoucher(false)}
            onSubmit={(data) => generateVouchers.mutate(data)}
            loading={generateVouchers.isPending}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ─── Stat Card ──────────────────────────────────────────────
const StatCard: React.FC<{
  icon: React.ReactNode; label: string; value: number; accent: string;
}> = ({ icon, label, value, accent }) => (
  <div className={`wifi-stat-card wifi-stat-card--${accent}`}>
    <div className="wifi-stat-card__icon">{icon}</div>
    <div className="wifi-stat-card__value">{value.toLocaleString()}</div>
    <div className="wifi-stat-card__label">{label}</div>
  </div>
);

// ─── Create Plan Modal ─────────────────────────────────────
const CreatePlanModal: React.FC<{
  onClose: () => void; onSubmit: (data: any) => void; loading: boolean;
}> = ({ onClose, onSubmit, loading }) => {
  const [form, setForm] = useState({
    name: '', tier: 'basic', duration: 24, price: 5,
    deviceLimit: 2, description: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ ...form, duration: Number(form.duration), price: Number(form.price), deviceLimit: Number(form.deviceLimit) });
  };

  return (
    <motion.div className="wifi-modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="wifi-modal" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} onClick={e => e.stopPropagation()}>
        <div className="wifi-modal__header">
          <h3>Create Plan</h3>
          <button className="wifi-icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="wifi-modal__form">
          <div className="wifi-form-row">
            <label>Name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Daily Basic" required />
          </div>
          <div className="wifi-form-row wifi-form-row--half">
            <div>
              <label>Tier</label>
              <select value={form.tier} onChange={e => setForm(f => ({ ...f, tier: e.target.value }))}>
                <option value="basic">Basic</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            <div>
              <label>Duration (hours)</label>
              <input type="number" min={1} value={form.duration} onChange={e => setForm(f => ({ ...f, duration: +e.target.value }))} required />
            </div>
          </div>
          <div className="wifi-form-row wifi-form-row--half">
            <div>
              <label>Price (GH₵)</label>
              <input type="number" min={0} step={0.01} value={form.price} onChange={e => setForm(f => ({ ...f, price: +e.target.value }))} required />
            </div>
            <div>
              <label>Device Limit</label>
              <input type="number" min={1} max={20} value={form.deviceLimit} onChange={e => setForm(f => ({ ...f, deviceLimit: +e.target.value }))} required />
            </div>
          </div>
          <div className="wifi-form-row">
            <label>Description</label>
            <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" />
          </div>
          <div className="wifi-modal__actions">
            <button type="button" className="wifi-btn wifi-btn--ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="wifi-btn wifi-btn--primary" disabled={loading}>
              {loading ? 'Creating...' : 'Create Plan'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

// ─── Generate Voucher Modal ─────────────────────────────────
const GenerateVoucherModal: React.FC<{
  plans: Plan[]; onClose: () => void; onSubmit: (data: { count: number; planId: string }) => void; loading: boolean;
}> = ({ plans, onClose, onSubmit, loading }) => {
  const [count, setCount] = useState(5);
  const [planId, setPlanId] = useState(plans[0]?.id || '');

  useEffect(() => { if (plans.length && !planId) setPlanId(plans[0].id); }, [plans, planId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planId) { toast.error('Select a plan'); return; }
    onSubmit({ count, planId });
  };

  return (
    <motion.div className="wifi-modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="wifi-modal" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} onClick={e => e.stopPropagation()}>
        <div className="wifi-modal__header">
          <h3>Generate Vouchers</h3>
          <button className="wifi-icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="wifi-modal__form">
          <div className="wifi-form-row">
            <label>Plan</label>
            <select value={planId} onChange={e => setPlanId(e.target.value)} required>
              {plans.filter(p => p.isActive).map(p => (
                <option key={p.id} value={p.id}>{p.name} — GH₵ {p.price.toFixed(2)}</option>
              ))}
            </select>
          </div>
          <div className="wifi-form-row">
            <label>Number of Vouchers</label>
            <input type="number" min={1} max={100} value={count} onChange={e => setCount(+e.target.value)} required />
          </div>
          <div className="wifi-modal__actions">
            <button type="button" className="wifi-btn wifi-btn--ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="wifi-btn wifi-btn--primary" disabled={loading}>
              {loading ? 'Generating...' : `Generate ${count} Voucher${count !== 1 ? 's' : ''}`}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default WifiDashboard;
