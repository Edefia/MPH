import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Clock, RefreshCcw } from 'lucide-react';
import { useState } from 'react';

const STATUS_TAGS = {
  pending: 'rest-tag--gray',
  confirmed: 'rest-tag--info',
  preparing: 'rest-tag--warning',
  ready: 'rest-tag--success',
  delivered: 'rest-tag--purple',
  cancelled: 'rest-tag--danger',
};

export default function OrderManager() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('all'); // all, active, completed

  const { data: orderData, isLoading, isFetching } = useQuery({
    queryKey: ['admin-orders', filter],
    queryFn: async () => {
      const qs = filter === 'active' 
        ? '?status=pending,confirmed,preparing,ready' 
        : filter === 'completed' 
          ? '?status=delivered' 
          : '?today=true';
      const res = await api.get(`/restaurant/orders${qs}`);
      return res.data.data.orders;
    },
    refetchInterval: 30000, // Poll every 30s
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.put(`/restaurant/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['restaurant-stats'] });
    },
  });

  return (
    <div className="rest-card">
      <div className="rest-table-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <h2>Live Orders</h2>
          {isFetching && <RefreshCcw className="w-4 h-4 animate-spin" style={{ color: 'var(--rest-gold)' }} />}
        </div>
        <div className="rest-filter-group">
          <button
            onClick={() => setFilter('all')}
            className={`rest-filter-btn ${filter === 'all' ? 'rest-filter-btn--active' : ''}`}
          >
            Today's All
          </button>
          <button
            onClick={() => setFilter('active')}
            className={`rest-filter-btn ${filter === 'active' ? 'rest-filter-btn--active' : ''}`}
          >
            Active Only
          </button>
        </div>
      </div>

      <div className="rest-table-wrapper">
        <table className="rest-table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--rest-text-muted)' }}>Loading orders...</td>
              </tr>
            ) : orderData?.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--rest-text-muted)' }}>No orders found.</td>
              </tr>
            ) : (
              orderData?.map((order: any) => (
                <tr key={order._id}>
                  <td>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.95rem' }}>{order.orderNumber}</div>
                    <div className="rest-item-sub" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Clock className="w-3 h-3" />
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td>
                    <div className="rest-item-title">{order.customer?.firstName ? `${order.customer.firstName} ${order.customer.lastName}` : order.guestName || 'Guest'}</div>
                    <div className="rest-item-sub">{order.orderType?.replace('_', ' ').toUpperCase()} {order.deliveryRoom ? `- Room ${order.deliveryRoom}` : ''}</div>
                  </td>
                  <td>
                    <div style={{ maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={order.items.map((i: any) => `${i.quantity}x ${i.name}`).join(', ')}>
                      {order.items.map((i: any) => `${i.quantity}x ${i.name}`).join(', ')}
                    </div>
                  </td>
                  <td className="rest-price">
                    GHS {order.total.toFixed(2)}
                    {order.paymentStatus === 'paid' && <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a', marginLeft: '0.5rem' }} title="Paid" />}
                  </td>
                  <td>
                    <span className={`rest-tag ${STATUS_TAGS[order.status as keyof typeof STATUS_TAGS]}`}>
                      {order.status.toUpperCase()}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <select
                      className="rest-btn-select"
                      value={order.status}
                      onChange={(e) => updateStatusMutation.mutate({ id: order._id, status: e.target.value })}
                      disabled={updateStatusMutation.isPending}
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="preparing">Preparing</option>
                      <option value="ready">Ready</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
