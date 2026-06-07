import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Clock, RefreshCcw, X, ShoppingBag, ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react';
import '../RestaurantPages.css';

const STATUS_CLASS: Record<string, string> = {
  pending: 'rp-tag--pending', confirmed: 'rp-tag--confirmed', preparing: 'rp-tag--preparing',
  ready: 'rp-tag--ready', delivered: 'rp-tag--delivered', cancelled: 'rp-tag--cancelled',
};

const ORDER_TYPE_LABELS: Record<string, string> = {
  dine_in: 'Eat In', takeaway: 'Pickup', delivery: 'Delivery',
};

export default function OrdersPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'active' | 'completed' | 'cancelled'>('active');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [page, setPage] = useState(1);
  const limit = 10;

  const statusQuery = tab === 'active' ? 'pending,confirmed,preparing,ready'
    : tab === 'completed' ? 'delivered' : 'cancelled';

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-orders', tab, page],
    queryFn: async () => {
      const res = await api.get(`/restaurant/orders?status=${statusQuery}&page=${page}&limit=${limit}`);
      return res.data;
    },
    refetchInterval: 15000,
  });

  const { data: smsBalanceData } = useQuery({
    queryKey: ['sms-balance'],
    queryFn: async () => {
      const res = await api.get('/restaurant/admin/sms-balance');
      return res.data.data.balance;
    },
    refetchInterval: 15000,
  });

  const orders = data?.data?.orders || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.put(`/restaurant/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      toast.success('Order status updated');
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['restaurant-stats'] });
      qc.invalidateQueries({ queryKey: ['restaurant-dashboard'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to update order status');
    },
  });

  const tabs = [
    { key: 'active', label: 'Active Orders' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ] as const;

  const handleTabChange = (key: typeof tab) => {
    setTab(key);
    setPage(1);
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>, orderId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const newStatus = e.target.value;
    updateStatus.mutate({ id: orderId, status: newStatus });
  };

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Orders</h1>
          <p className="rp-page-subtitle">Manage and track all restaurant orders</p>
        </div>
        <div className="rp-header-actions">
          <button 
            className="rp-icon-btn" 
            onClick={() => qc.invalidateQueries({ queryKey: ['admin-orders'] })}
            disabled={isFetching}
            title="Refresh"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', marginRight: '8px' }}
          >
            <RefreshCcw size={16} className={isFetching ? "animate-spin rp-icon-gold" : ""} />
          </button>
          
          <div className="rp-header-badges">
            <div className="rp-header-badge">
              <ShoppingBag size={16} className="rp-text-gold" />
              <span className="rp-header-badge-text" style={{ color: 'var(--text-tertiary)' }}>
                {meta.total || 0} order{(meta.total || 0) !== 1 ? 's' : ''}
              </span>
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

      {/* Tabs */}
      <div className="rp-tabs">
        {tabs.map((t) => (
          <button key={t.key} className={`rp-tab ${tab === t.key ? 'rp-tab--active' : ''}`} onClick={() => handleTabChange(t.key)}>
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
                <th>Type</th>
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
                <tr key={o.id}>
                  <td style={{ cursor: 'pointer' }} onClick={() => setSelectedOrder(o)}>
                    <span className="rp-mono rp-text-bold">{o.orderNumber}</span>
                    <div className="rp-item-meta"><Clock size={12} /> {new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </td>
                  <td onClick={() => setSelectedOrder(o)} style={{ cursor: 'pointer' }}>
                    <span className="rp-item-name">{o.customer ? `${o.customer.firstName} ${o.customer.lastName}` : o.guestName || 'Guest'}</span>
                    {o.guestPhone && (
                      <div className="rp-item-meta" style={{ marginTop: '2px' }}>
                        <span 
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(o.guestPhone);
                            toast.success('Phone copied!');
                          }}
                          style={{ cursor: 'copy' }}
                          title="Click to copy"
                        >
                          {o.guestPhone}
                        </span>
                      </div>
                    )}
                  </td>
                  <td>
                    <div style={{ fontSize: '0.78rem', maxWidth: '200px', lineHeight: '1.4' }}>
                      {o.items?.map((item: any, idx: number) => (
                        <div key={idx} style={{ marginBottom: '4px' }}>
                          <div style={{ fontWeight: 500 }}>{item.quantity}x {item.name}</div>
                          {item.selectedVariant && <div style={{ color: 'var(--gold, #d4af37)', fontSize: '0.7rem' }}>Var: {item.selectedVariant.name}</div>}
                          {item.selectedAddons?.length > 0 && (
                            <div style={{ color: '#6b7280', fontSize: '0.7rem' }}>
                              + {item.selectedAddons.map((a: any) => a.name).join(', ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.78rem' }}>
                      {ORDER_TYPE_LABELS[o.orderType] || o.orderType?.replace('_', ' ')}
                    </span>
                    {o.deliveryRoom && <div className="rp-item-meta">Loc: {o.deliveryRoom}</div>}
                  </td>
                  <td><span className="rp-text-gold rp-text-bold">GHS {o.total?.toFixed(2)}</span></td>
                  <td>
                    <span className={`rp-tag ${o.paymentStatus === 'paid' ? 'rp-tag--confirmed' : 'rp-tag--pending'}`}>
                      {o.paymentStatus}
                    </span>
                  </td>
                  <td><span className={`rp-tag ${STATUS_CLASS[o.status] || ''}`}>{o.status}</span></td>
                  {tab === 'active' && (
                    <td>
                      <select
                        className="rp-select rp-select--sm"
                        value={o.status}
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                        onChange={(e) => handleStatusChange(e, o.id)}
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

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="rp-pagination">
            <button
              className="rp-btn rp-btn--outline rp-btn--sm"
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <span className="rp-pagination-info">
              Page {meta.page} of {meta.totalPages}
            </span>
            <button
              className="rp-btn rp-btn--outline rp-btn--sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage(p => p + 1)}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        )}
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
                <div className="rp-detail-item"><span className="rp-detail-label">Type</span><span>{ORDER_TYPE_LABELS[selectedOrder.orderType] || selectedOrder.orderType?.replace('_', ' ')}</span></div>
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
                      {item.selectedAddons?.length > 0 && (
                        <div className="rp-item-meta" style={{ display: 'block', marginTop: '2px' }}>
                          + {item.selectedAddons.map((a: any) => a.name).join(', ')}
                        </div>
                      )}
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
