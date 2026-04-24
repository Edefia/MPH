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
        <div className="rest-table-toolbar__title">
          <h2>Live Orders</h2>
          {isFetching && <RefreshCcw className="w-4 h-4 animate-spin text-gold" />}
        </div>
        <div className="rest-toolbar-actions">
          <div className="rest-filter-group">
            <button
              onClick={() => setFilter('all')}
              className={`rest-filter-btn ${filter === 'all' ? 'rest-filter-btn--active' : ''}`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('active')}
              className={`rest-filter-btn ${filter === 'active' ? 'rest-filter-btn--active' : ''}`}
            >
              Active
            </button>
          </div>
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
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="text-center py-8">Loading orders...</td>
              </tr>
            ) : orderData?.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8">No orders found.</td>
              </tr>
            ) : (
              orderData?.map((order: any) => (
                <tr key={order._id}>
                  <td>
                    <div className="font-mono font-bold text-sm">{order.orderNumber}</div>
                    <div className="rest-item-sub flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td>
                    <div className="rest-item-title">{order.customer?.firstName ? `${order.customer.firstName} ${order.customer.lastName}` : order.guestName || 'Guest'}</div>
                    <div className="rest-item-sub">{order.orderType === 'dine_in' ? 'EAT IN' : order.orderType === 'takeaway' ? 'PICKUP' : order.orderType === 'room_delivery' ? 'DELIVERY' : order.orderType?.replace('_', ' ').toUpperCase()} {order.deliveryRoom ? `- Loc: ${order.deliveryRoom}` : ''}</div>
                  </td>
                  <td>
                    <div className="max-w-[250px] truncate" title={order.items.map((i: any) => `${i.quantity}x ${i.name}${i.selectedVariant ? ` (${i.selectedVariant.name})` : ''}${i.selectedAddons?.length ? ` + ${i.selectedAddons.map((a: any) => a.name).join(', ')}` : ''}`).join(', ')}>
                      {order.items.map((i: any) => (
                        <div key={i._id || i.menuItem}>
                          {i.quantity}x {i.name}
                          {i.selectedVariant && <span className="text-[10px] text-gold ml-1">({i.selectedVariant.name})</span>}
                          {i.selectedAddons?.map((a: any) => (
                            <span key={a.name} className="text-[10px] text-gray-400 ml-1">+{a.name}</span>
                          ))}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="rest-price">
                    GHS {order.total.toFixed(2)}
                    {order.paymentStatus === 'paid' && <span className="inline-block w-2 h-2 rounded-full bg-success ml-2" title="Paid" />}
                  </td>
                  <td>
                    <span className={`rest-tag ${STATUS_TAGS[order.status as keyof typeof STATUS_TAGS]}`}>
                      {order.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="text-right">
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
