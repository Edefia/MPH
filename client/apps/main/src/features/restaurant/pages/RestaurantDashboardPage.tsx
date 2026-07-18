import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  CheckCircle2,
  ChefHat,
  Plus,
  UtensilsCrossed,
  ClipboardList,
  Users,
  Calendar,
  RefreshCcw,
  Store,
  MessageSquare,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import '../RestaurantPages.css';

const STATUS_CLASS: Record<string, string> = {
  pending: 'rp-tag--pending', confirmed: 'rp-tag--confirmed', preparing: 'rp-tag--preparing',
  ready: 'rp-tag--ready', delivered: 'rp-tag--delivered', cancelled: 'rp-tag--cancelled',
};

const ORDER_TYPE_LABELS: Record<string, string> = {
  dine_in: 'Eat In', takeaway: 'Pickup', delivery: 'Delivery',
};

export default function RestaurantDashboardPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const userRole = useAuthStore((s) => s.user?.role);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['restaurant-stats'],
    queryFn: async () => {
      const res = await api.get('/restaurant/stats');
      return res.data.data.stats;
    },
    refetchInterval: 30000,
  });

  const { data: dashboardData, isFetching: dashFetching } = useQuery({
    queryKey: ['restaurant-dashboard'],
    queryFn: async () => {
      const res = await api.get('/restaurant/dashboard');
      return res.data.data.dashboard;
    },
    refetchInterval: 15000, // Live updates every 15s
  });

  const { data: smsBalanceData } = useQuery({
    queryKey: ['sms-balance'],
    queryFn: async () => {
      const res = await api.get('/admin/sms/balance');
      return res.data.data.balance;
    },
    refetchInterval: 15000,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.put(`/restaurant/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      toast.success('Order status updated');
      qc.invalidateQueries({ queryKey: ['restaurant-dashboard'] });
      qc.invalidateQueries({ queryKey: ['restaurant-stats'] });
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update status');
    },
  });

  const { data: restaurantStatus } = useQuery({
    queryKey: ['adminRestaurantStatus'],
    queryFn: async () => {
      const res = await api.get('/restaurant/public/operating-hours/status');
      return res.data.data;
    },
    refetchInterval: 15000,
  });

  const isRestaurantOpen = restaurantStatus?.isOpen ?? false;

  const toggleRestaurantStatus = useMutation({
    mutationFn: async (isOpen: boolean) => {
      await api.post('/restaurant/admin/operating-hours/manual-override', { isOpen });
    },
    onSuccess: (_, isOpen) => {
      toast.success(isOpen ? 'Restaurant is now OPEN' : 'Restaurant is now CLOSED');
      qc.invalidateQueries({ queryKey: ['adminRestaurantStatus'] });
      qc.invalidateQueries({ queryKey: ['adminOperatingHours'] });
    },
    onError: () => {
      toast.error('Failed to update restaurant status');
    },
  });

  const statCards = [
    {
      label: "Today's Revenue",
      value: `GHS ${stats?.todayRevenue?.toFixed(2) || '0.00'}`,
      icon: TrendingUp,
      accent: 'rp-accent--green',
    },
    {
      label: "Today's Orders",
      value: stats?.todayOrders || 0,
      icon: ShoppingBag,
      accent: 'rp-accent--gold',
    },
    {
      label: 'Pending / Preparing',
      value: stats?.pendingOrders || 0,
      icon: Clock,
      accent: 'rp-accent--orange',
    },
    {
      label: 'Active Menu Items',
      value: stats?.activeItems || 0,
      icon: CheckCircle2,
      accent: 'rp-accent--blue',
    }
  ];

  // Quick actions based on role
  const quickActions = [
    { label: 'Manage Menu', icon: UtensilsCrossed, path: '/restaurant/menu', roles: ['admin', 'staff_kitchen'] },
    { label: 'View Orders', icon: ClipboardList, path: '/restaurant/orders', roles: ['admin', 'staff_kitchen', 'staff_reception'] },
    { label: 'Kitchen Queue', icon: ChefHat, path: '/restaurant/kitchen', roles: ['admin', 'staff_kitchen'] },
    { label: 'Reservations', icon: Calendar, path: '/restaurant/reservations', roles: ['admin', 'staff_reception'] },
    { label: 'Customers', icon: Users, path: '/restaurant/customers', roles: ['admin', 'staff_reception', 'staff_kitchen'] },
    { label: 'Payments', icon: Wallet, path: '/restaurant/payments', roles: ['admin', 'staff_kitchen'] },
    { label: 'Add Menu Item', icon: Plus, path: '/restaurant/menu', roles: ['admin', 'staff_kitchen'] },
  ].filter(a => !a.roles || a.roles.includes(userRole || ''));

  const recentOrders = (dashboardData?.recentOrders || []).slice(0, 5);
  const kitchenQueue = dashboardData?.kitchenQueue || [];

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Restaurant Dashboard</h1>
          <p className="rp-page-subtitle">Real-time overview of restaurant operations</p>
        </div>
        <div className="rp-header-actions">
          {dashFetching && <RefreshCcw size={16} className="animate-spin rp-icon-gold" style={{ marginRight: '8px' }} />}
          
          <div className="rp-header-badges">
            <div className="rp-header-badge">
              <Store size={16} className={isRestaurantOpen ? 'rp-text-green' : 'rp-text-red'} />
              <span className="rp-header-badge-text">
                {isRestaurantOpen ? 'Accepting Orders' : 'Closed'}
              </span>
              <label className="rp-switch" style={{ marginLeft: '4px' }}>
                <input 
                  type="checkbox" 
                  checked={isRestaurantOpen} 
                  onChange={(e) => toggleRestaurantStatus.mutate(e.target.checked)}
                  disabled={toggleRestaurantStatus.isPending}
                />
                <span className="rp-slider"></span>
              </label>
            </div>

            <div className="rp-header-badge">
              <MessageSquare size={16} className={(smsBalanceData !== undefined && smsBalanceData !== null && Number(smsBalanceData) < 100) ? 'rp-text-red' : 'rp-text-gold'} />
              <span className="rp-header-badge-text" style={{ color: (smsBalanceData !== undefined && smsBalanceData !== null && Number(smsBalanceData) < 100) ? 'var(--danger, #dc2626)' : 'inherit' }}>
                SMS Balance: {smsBalanceData !== undefined && smsBalanceData !== null ? String(smsBalanceData) : '—'}
              </span>
              {(smsBalanceData !== undefined && smsBalanceData !== null && Number(smsBalanceData) < 100) && (
                <span style={{ fontSize: '0.75rem', color: 'var(--danger, #dc2626)', fontWeight: 'bold' }}>Top-up!</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="rp-stats-grid">
        {statsLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rp-stat-card rp-stat-card--skeleton" />
            ))
          : statCards.map((card) => (
              <div key={card.label} className="rp-stat-card">
                <div className={`rp-stat-icon ${card.accent}`}>
                  <card.icon size={20} />
                </div>
                <div className="rp-stat-info">
                  <span className="rp-stat-label">{card.label}</span>
                  <span className="rp-stat-value">{card.value}</span>
                </div>
              </div>
            ))}
      </div>

      {/* Quick Actions */}
      <div className="rp-card" style={{ marginBottom: '24px' }}>
        <div className="rp-card-header">
          <h2 className="rp-card-title">
            <ChefHat size={18} className="rp-icon-gold" />
            Quick Actions
          </h2>
        </div>
        <div className="rp-card-body">
          <div className="rp-quick-actions">
            {quickActions.map((action) => (
              <button
                key={action.label}
                className="rp-quick-action"
                onClick={() => navigate(action.path)}
              >
                <div className="rp-quick-action-icon">
                  <action.icon size={20} />
                </div>
                <span className="rp-quick-action-label">{action.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders — Live, with inline status update */}
      <div className="rp-card">
        <div className="rp-card-header">
          <h2 className="rp-card-title">
            <ShoppingBag size={18} className="rp-icon-gold" />
            Recent Orders
            {dashFetching && <RefreshCcw size={14} className="animate-spin" style={{ marginLeft: '8px', color: 'var(--gold)' }} />}
          </h2>
          <button className="rp-btn rp-btn--ghost rp-btn--sm" onClick={() => navigate('/restaurant/orders')}>
            View All
          </button>
        </div>
        <div className="rp-card-body rp-card-body--flush">
          {recentOrders.length > 0 ? (
            <table className="rp-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order: any) => (
                  <tr key={order.id}>
                    <td>
                      <span className="rp-mono rp-text-bold">{order.orderNumber}</span>
                      <div className="rp-item-meta">
                        <Clock size={11} /> {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td>
                      <span className="rp-item-name">
                        {order.customer
                          ? `${order.customer.firstName} ${order.customer.lastName}`
                          : order.guestName || 'Guest'}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                        {ORDER_TYPE_LABELS[order.orderType] || order.orderType}
                      </span>
                    </td>
                    <td><span className="rp-text-gold rp-text-bold">GHS {order.total?.toFixed(2)}</span></td>
                    <td><span className={`rp-tag ${STATUS_CLASS[order.status] || ''}`}>{order.status}</span></td>
                    <td>
                      {['pending', 'confirmed', 'preparing', 'ready'].includes(order.status) ? (
                        <select
                          className="rp-select rp-select--sm"
                          value={order.status}
                          onClick={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                          onChange={(e) => { e.stopPropagation(); updateStatus.mutate({ id: order.id, status: e.target.value }); }}
                          disabled={updateStatus.isPending}
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="preparing">Preparing</option>
                          <option value="ready">Ready</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      ) : (
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="rp-empty-small">
              <ShoppingBag size={20} />
              <span>No recent orders</span>
            </div>
          )}
        </div>
      </div>

      {/* Kitchen Queue Summary */}
      {kitchenQueue.length > 0 && (
        <div className="rp-card" style={{ marginTop: '24px' }}>
          <div className="rp-card-header">
            <h2 className="rp-card-title">
              <ChefHat size={18} className="rp-icon-gold" />
              Kitchen Queue — {kitchenQueue.length} active
            </h2>
            <button className="rp-btn rp-btn--ghost rp-btn--sm" onClick={() => navigate('/restaurant/kitchen')}>
              Open Kitchen
            </button>
          </div>
          <div className="rp-card-body">
            <div className="rp-kitchen-summary">
              {kitchenQueue.slice(0, 5).map((order: any) => (
                <div key={order._id} className="rp-kitchen-chip">
                  <span className="rp-kitchen-chip-num">#{order.orderNumber}</span>
                  <span className={`rp-tag rp-tag--${order.status}`}>{order.status}</span>
                </div>
              ))}
              {kitchenQueue.length > 5 && (
                <span className="rp-kitchen-more">
                  +{kitchenQueue.length - 5} more
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
