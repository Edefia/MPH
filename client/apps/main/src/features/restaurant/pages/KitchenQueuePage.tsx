import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { ChefHat, Check, Clock, RefreshCcw, MessageSquare } from 'lucide-react';
import { useState, useEffect } from 'react';
import '../RestaurantPages.css';

function OrderTimer({ createdAt }: { createdAt: string }) {
  const [minutes, setMinutes] = useState(0);
  useEffect(() => {
    const calc = () => setMinutes(Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
    calc();
    const i = setInterval(calc, 60000);
    return () => clearInterval(i);
  }, [createdAt]);
  const color = minutes > 30 ? 'rp-timer--late' : minutes > 20 ? 'rp-timer--warn' : 'rp-timer--good';
  return <span className={`rp-timer ${color}`}><Clock size={14} />{minutes} min</span>;
}

export default function KitchenQueuePage() {
  const qc = useQueryClient();

  const { data: queue, isLoading } = useQuery({
    queryKey: ['kitchen-queue'],
    queryFn: async () => (await api.get('/restaurant/kitchen/queue')).data.data.queue,
    refetchInterval: 10000,
  });

  const { data: smsBalanceData } = useQuery({
    queryKey: ['sms-balance'],
    queryFn: async () => {
      const res = await api.get('/restaurant/admin/sms-balance');
      return res.data.data.balance;
    },
    refetchInterval: 15000,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.put(`/restaurant/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['kitchen-queue'] });
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['restaurant-stats'] });
    },
  });

  if (isLoading) {
    return (
      <div className="rp-page">
        <div className="rp-page-header"><div><h1 className="rp-page-title">Kitchen Queue</h1></div></div>
        <div className="rp-empty"><ChefHat size={32} /><h3>Loading Queue...</h3><p>Fetching latest orders.</p></div>
      </div>
    );
  }

  const confirmed = queue?.filter((o: any) => o.status === 'confirmed') || [];
  const preparing = queue?.filter((o: any) => o.status === 'preparing') || [];

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Kitchen Queue</h1>
          <p className="rp-page-subtitle">{queue?.length || 0} orders in queue</p>
        </div>
        <div className="rp-header-actions">
          <button 
            className="rp-icon-btn" 
            onClick={() => qc.invalidateQueries({ queryKey: ['kitchen-queue'] })}
            title="Refresh Queue"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', marginRight: '8px' }}
          >
            <RefreshCcw size={16} />
          </button>

          <div className="rp-header-badges">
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

      {!queue?.length ? (
        <div className="rp-empty"><ChefHat size={32} /><h3>Queue is empty</h3><p>No active orders need preparation right now.</p></div>
      ) : (
        <div className="rp-kanban">
          {/* New Orders */}
          <div className="rp-kanban-col">
            <div className="rp-kanban-header">
              <h2 className="rp-kanban-title">New Orders</h2>
              <span className="rp-kanban-count">{confirmed.length}</span>
            </div>
            <div className="rp-kanban-cards">
              {confirmed.map((order: any) => (
                <div key={order._id} className="rp-ticket">
                  <div className="rp-ticket-head">
                    <div className="rp-ticket-top">
                      <span className="rp-ticket-num">#{order.orderNumber}</span>
                      <OrderTimer createdAt={order.createdAt} />
                    </div>
                    <div className="rp-ticket-type">
                      {order.orderType === 'dine_in' ? 'EAT IN' : order.orderType === 'takeaway' ? 'PICKUP' : order.orderType === 'delivery' ? 'DELIVERY' : order.orderType?.replace('_', ' ').toUpperCase()}{order.deliveryRoom ? ` — Loc: ${order.deliveryRoom}` : ''}
                    </div>
                  </div>
                  <div className="rp-ticket-body">
                    {order.notes && <div className="rp-ticket-note">{order.notes}</div>}
                    <ul className="rp-ticket-items">
                      {order.items.map((item: any, idx: number) => (
                        <li key={idx} className="rp-ticket-item">
                          <span className="rp-ticket-qty">{item.quantity}×</span>
                          <div>
                            <div className="rp-ticket-item-name">{item.name}</div>
                            {item.selectedVariant && <span className="rp-ticket-opt">Var: {item.selectedVariant.name}</span>}
                            {item.selectedAddons?.length > 0 && (
                              <div className="rp-ticket-opt" style={{ marginTop: '2px' }}>
                                + {item.selectedAddons.map((a: any) => a.name).join(', ')}
                              </div>
                            )}
                            {item.notes && <div className="rp-ticket-item-note">Note: {item.notes}</div>}
                          </div>
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => updateStatus.mutate({ id: order._id || order.id, status: 'preparing' })}
                      disabled={updateStatus.isPending}
                      className="rp-ticket-action rp-ticket-action--start"
                    >
                      <ChefHat size={18} /> Start Preparing
                    </button>
                  </div>
                </div>
              ))}
              {!confirmed.length && <div className="rp-empty-sm">No new orders</div>}
            </div>
          </div>

          {/* Now Preparing */}
          <div className="rp-kanban-col rp-kanban-col--active">
            <div className="rp-kanban-header">
              <h2 className="rp-kanban-title">Now Preparing</h2>
              <span className="rp-kanban-count">{preparing.length}</span>
            </div>
            <div className="rp-kanban-cards">
              {preparing.map((order: any) => (
                <div key={order._id} className="rp-ticket rp-ticket--active">
                  <div className="rp-ticket-head">
                    <div className="rp-ticket-top">
                      <span className="rp-ticket-num">#{order.orderNumber}</span>
                      <OrderTimer createdAt={order.createdAt} />
                    </div>
                    <div className="rp-ticket-type">
                      {order.orderType === 'dine_in' ? 'EAT IN' : order.orderType === 'takeaway' ? 'PICKUP' : order.orderType === 'delivery' ? 'DELIVERY' : order.orderType?.replace('_', ' ').toUpperCase()}{order.deliveryRoom ? ` — Loc: ${order.deliveryRoom}` : ''}
                    </div>
                  </div>
                  <div className="rp-ticket-body">
                    {order.notes && <div className="rp-ticket-note">{order.notes}</div>}
                    <ul className="rp-ticket-items">
                      {order.items.map((item: any, idx: number) => (
                        <li key={idx} className="rp-ticket-item">
                          <span className="rp-ticket-qty">{item.quantity}×</span>
                          <div>
                            <div className="rp-ticket-item-name">{item.name}</div>
                            {item.selectedVariant && <span className="rp-ticket-opt">Var: {item.selectedVariant.name}</span>}
                            {item.selectedAddons?.length > 0 && (
                              <div className="rp-ticket-opt" style={{ marginTop: '2px' }}>
                                + {item.selectedAddons.map((a: any) => a.name).join(', ')}
                              </div>
                            )}
                            {item.notes && <div className="rp-ticket-item-note">Note: {item.notes}</div>}
                          </div>
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => updateStatus.mutate({ id: order._id || order.id, status: 'ready' })}
                      disabled={updateStatus.isPending}
                      className="rp-ticket-action rp-ticket-action--finish"
                    >
                      <Check size={18} /> Mark as Ready
                    </button>
                  </div>
                </div>
              ))}
              {!preparing.length && <div className="rp-empty-sm">Nothing currently preparing</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
