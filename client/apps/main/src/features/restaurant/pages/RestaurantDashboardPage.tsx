import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  CheckCircle2,
  ChefHat,
  Plus,
  UtensilsCrossed,
  Flame,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import '../RestaurantPages.css';

export default function RestaurantDashboardPage() {
  const navigate = useNavigate();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['restaurant-stats'],
    queryFn: async () => {
      const res = await api.get('/restaurant/stats');
      return res.data.data.stats;
    },
    refetchInterval: 60000,
  });

  const { data: topItems } = useQuery({
    queryKey: ['restaurant-top-selling'],
    queryFn: async () => {
      const res = await api.get('/restaurant/admin/top-selling?limit=5');
      return res.data.data.items;
    },
  });

  const { data: dashboardData } = useQuery({
    queryKey: ['restaurant-dashboard'],
    queryFn: async () => {
      const res = await api.get('/restaurant/dashboard');
      return res.data.data.dashboard;
    },
    refetchInterval: 30000,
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
    },
  ];

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Restaurant Dashboard</h1>
          <p className="rp-page-subtitle">Real-time overview of restaurant operations</p>
        </div>
        <div className="rp-header-actions">
          <button className="rp-btn rp-btn--primary" onClick={() => navigate('/restaurant/menu')}>
            <Plus size={16} />
            Add Menu Item
          </button>
          <button className="rp-btn rp-btn--outline" onClick={() => navigate('/restaurant/orders')}>
            <ShoppingBag size={16} />
            View Orders
          </button>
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

      {/* Two-column layout: Top Selling + Recent Orders */}
      <div className="rp-dashboard-grid">
        {/* Top Selling Items */}
        <div className="rp-card">
          <div className="rp-card-header">
            <h2 className="rp-card-title">
              <Flame size={18} className="rp-icon-gold" />
              Top Selling Items
            </h2>
          </div>
          <div className="rp-card-body">
            {topItems && topItems.length > 0 ? (
              <div className="rp-top-items">
                {topItems.map((item: any, idx: number) => (
                  <div key={item._id} className="rp-top-item">
                    <span className="rp-top-rank">#{idx + 1}</span>
                    <div className="rp-top-item-info">
                      <span className="rp-top-item-name">{item.name}</span>
                      <span className="rp-top-item-meta">
                        {item.totalQuantity} sold · GHS {item.totalRevenue?.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rp-empty-small">
                <UtensilsCrossed size={20} />
                <span>No sales data yet</span>
              </div>
            )}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="rp-card">
          <div className="rp-card-header">
            <h2 className="rp-card-title">
              <ShoppingBag size={18} className="rp-icon-gold" />
              Recent Orders
            </h2>
            <button className="rp-btn rp-btn--ghost rp-btn--sm" onClick={() => navigate('/restaurant/orders')}>
              View All
            </button>
          </div>
          <div className="rp-card-body rp-card-body--flush">
            {dashboardData?.recentOrders && dashboardData.recentOrders.length > 0 ? (
              <table className="rp-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardData.recentOrders.slice(0, 7).map((order: any) => (
                    <tr key={order._id}>
                      <td>
                        <span className="rp-mono">{order.orderNumber}</span>
                      </td>
                      <td>
                        {order.customer
                          ? `${order.customer.firstName} ${order.customer.lastName}`
                          : order.guestName || 'Guest'}
                      </td>
                      <td className="rp-text-gold">GHS {order.total?.toFixed(2)}</td>
                      <td>
                        <span className={`rp-tag rp-tag--${order.status}`}>
                          {order.status}
                        </span>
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
      </div>

      {/* Kitchen Queue Summary */}
      {dashboardData?.kitchenQueue && dashboardData.kitchenQueue.length > 0 && (
        <div className="rp-card">
          <div className="rp-card-header">
            <h2 className="rp-card-title">
              <ChefHat size={18} className="rp-icon-gold" />
              Kitchen Queue — {dashboardData.kitchenQueue.length} active
            </h2>
            <button className="rp-btn rp-btn--ghost rp-btn--sm" onClick={() => navigate('/restaurant/kitchen')}>
              Open Kitchen
            </button>
          </div>
          <div className="rp-card-body">
            <div className="rp-kitchen-summary">
              {dashboardData.kitchenQueue.slice(0, 5).map((order: any) => (
                <div key={order._id} className="rp-kitchen-chip">
                  <span className="rp-kitchen-chip-num">#{order.orderNumber}</span>
                  <span className={`rp-tag rp-tag--${order.status}`}>{order.status}</span>
                </div>
              ))}
              {dashboardData.kitchenQueue.length > 5 && (
                <span className="rp-kitchen-more">
                  +{dashboardData.kitchenQueue.length - 5} more
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
