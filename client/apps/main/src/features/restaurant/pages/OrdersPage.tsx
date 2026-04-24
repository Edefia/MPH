import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Clock, RefreshCcw, X, ShoppingBag } from 'lucide-react';
import '../RestaurantPages.css';

const STATUS_CLASS: Record<string, string> = {
  pending: 'rp-tag--pending', confirmed: 'rp-tag--confirmed', preparing: 'rp-tag--preparing',
  ready: 'rp-tag--ready', delivered: 'rp-tag--delivered', cancelled: 'rp-tag--cancelled',
};

export default function OrdersPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'active' | 'completed' | 'cancelled'>('active');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  const statusQuery = tab === 'active' ? '?status=pending,confirmed,preparing,ready'
    : tab === 'completed' ? '?status=delivered' : '?status=cancelled';

  const { data: orders, isLoading, isFetching } = useQuery({
    queryKey: ['admin-orders', tab],
    queryFn: async () => (await api.get(`/restaurant/orders${statusQuery}`)).data.data.orders,
    refetchInterval: 15000,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.put(`/restaurant/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['restaurant-stats'] });
    },
  });

  const tabs = [
    { key: 'active', label: 'Active Orders' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ] as const;

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Orders</h1>
          <p className="rp-page-subtitle">Manage and track all restaurant orders</p>
        </div>
        {isFetching && <RefreshCcw size={18} className="animate-spin rp-icon-gold" />}
      </div>

      {/* Tabs */}
      <div className="rp-tabs">
        {tabs.map((t) => (
          <button key={t.key} className={`rp-tab ${tab === t.key ? 'rp-tab--active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rp-card">
        <div className="rp-table-wrap">
          <table className="rp-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                {tab === 'active' && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="rp-text-center rp-py-8">Loading orders...</td></tr>
              ) : !orders?.length ? (
                <tr><td colSpan={7} className="rp-text-center rp-py-8">No orders found.</td></tr>
              ) : orders.map((o: any) => (
                <tr key={o._id} className="rp-clickable-row" onClick={() => setSelectedOrder(o)}>
                  <td>
                    <span className="rp-mono rp-text-bold">{o.orderNumber}</span>
                    <div className="rp-item-meta"><Clock size={12} /> {new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </td>
                  <td>
                    <span className="rp-item-name">{o.customer ? `${o.customer.firstName} ${o.customer.lastName}` : o.guestName || 'Guest'}</span>
                    <div className="rp-item-meta">{o.orderType === 'dine_in' ? 'EAT IN' : o.orderType === 'takeaway' ? 'PICKUP' : o.orderType === 'room_delivery' ? 'DELIVERY' : o.orderType?.replace('_', ' ').toUpperCase()}{o.deliveryRoom ? ` — Loc: ${o.deliveryRoom}` : ''}</div>
                  </td>
                  <td>
                    <div className="rp-order-items-preview">
                      {o.items.slice(0, 3).map((i: any, idx: number) => (
                        <span key={idx}>{i.quantity}× {i.name}{i.selectedVariant ? ` (${i.selectedVariant.name})` : ''}</span>
                      ))}
                      {o.items.length > 3 && <span className="rp-more">+{o.items.length - 3} more</span>}
                    </div>
                  </td>
                  <td><span className="rp-text-gold rp-text-bold">GHS {o.total?.toFixed(2)}</span></td>
                  <td>
                    <span className={`rp-tag ${o.paymentStatus === 'paid' ? 'rp-tag--confirmed' : 'rp-tag--pending'}`}>
                      {o.paymentStatus}
                    </span>
                  </td>
                  <td><span className={`rp-tag ${STATUS_CLASS[o.status] || ''}`}>{o.status}</span></td>
                  {tab === 'active' && (
                    <td onClick={(e) => e.stopPropagation()}>
                      <select
                        className="rp-select rp-select--sm"
                        value={o.status}
                        onChange={(e) => updateStatus.mutate({ id: o._id, status: e.target.value })}
                        disabled={updateStatus.isPending}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="preparing">Preparing</option>
                        <option value="ready">Ready</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="rp-modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="rp-modal rp-modal--md" onClick={(e) => e.stopPropagation()}>
            <div className="rp-modal-header">
              <div>
                <h2 className="rp-modal-title">Order #{selectedOrder.orderNumber}</h2>
                <p className="rp-modal-subtitle">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
              </div>
              <button className="rp-icon-btn" onClick={() => setSelectedOrder(null)}><X size={18} /></button>
            </div>
            <div className="rp-modal-body">
              <div className="rp-detail-grid">
                <div className="rp-detail-item"><span className="rp-detail-label">Customer</span><span>{selectedOrder.customer ? `${selectedOrder.customer.firstName} ${selectedOrder.customer.lastName}` : selectedOrder.guestName || 'Guest'}</span></div>
                <div className="rp-detail-item"><span className="rp-detail-label">Phone</span><span>{selectedOrder.guestPhone || '—'}</span></div>
                <div className="rp-detail-item"><span className="rp-detail-label">Type</span><span>{selectedOrder.orderType === 'dine_in' ? 'Eat In' : selectedOrder.orderType === 'takeaway' ? 'Pickup' : selectedOrder.orderType === 'room_delivery' ? 'Delivery' : selectedOrder.orderType?.replace('_', ' ')}</span></div>
                <div className="rp-detail-item"><span className="rp-detail-label">Status</span><span className={`rp-tag ${STATUS_CLASS[selectedOrder.status]}`}>{selectedOrder.status}</span></div>
                <div className="rp-detail-item"><span className="rp-detail-label">Payment</span><span className={`rp-tag ${selectedOrder.paymentStatus === 'paid' ? 'rp-tag--confirmed' : 'rp-tag--pending'}`}>{selectedOrder.paymentStatus}</span></div>
                <div className="rp-detail-item"><span className="rp-detail-label">Total</span><span className="rp-text-gold rp-text-bold">GHS {selectedOrder.total?.toFixed(2)}</span></div>
              </div>
              {selectedOrder.notes && <div className="rp-detail-notes"><strong>Notes:</strong> {selectedOrder.notes}</div>}
              <h3 className="rp-detail-section-title">Items</h3>
              <div className="rp-detail-items">
                {selectedOrder.items.map((item: any, idx: number) => (
                  <div key={idx} className="rp-detail-item-row">
                    <span className="rp-text-gold">{item.quantity}×</span>
                    <div>
                      <span className="rp-item-name">{item.name}</span>
                      {item.selectedVariant && <span className="rp-item-meta"> ({item.selectedVariant.name})</span>}
                      {item.selectedAddons?.map((a: any) => <span key={a.name} className="rp-item-meta"> +{a.name}</span>)}
                    </div>
                    <span className="rp-text-bold">GHS {item.total?.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rp-modal-footer">
              <button className="rp-btn rp-btn--ghost" onClick={() => setSelectedOrder(null)}>Close</button>
              <button className="rp-btn rp-btn--outline" onClick={() => window.print()}>
                <ShoppingBag size={16} /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
