import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { ChefHat, Check, Clock } from 'lucide-react';
import { useState, useEffect } from 'react';

// Timer component to track how long an order has been waiting
function OrderTimer({ createdAt }: { createdAt: string }) {
  const [minutes, setMinutes] = useState(0);

  useEffect(() => {
    const calc = () => {
      const diff = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
      setMinutes(diff);
    };
    calc();
    const interval = setInterval(calc, 60000);
    return () => clearInterval(interval);
  }, [createdAt]);

  const getColor = () => {
    if (minutes > 30) return 'rest-time--late';
    if (minutes > 20) return 'rest-time--warn';
    return 'rest-time--good';
  };

  return (
    <span className={`rest-ticket__time ${getColor()}`}>
      <Clock className="w-3 h-3" />
      {minutes} min
    </span>
  );
}

export default function KitchenView() {
  const queryClient = useQueryClient();

  const { data: queue, isLoading } = useQuery({
    queryKey: ['kitchen-queue'],
    queryFn: async () => {
      const res = await api.get('/restaurant/kitchen/queue');
      return res.data.data.queue;
    },
    refetchInterval: 10000, // Poll every 10s for kitchen
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.put(`/restaurant/orders/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kitchen-queue'] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    },
  });

  if (isLoading) {
    return <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--rest-text-muted)' }}>Loading kitchen queue...</div>;
  }

  if (!queue || queue.length === 0) {
    return (
      <div className="rest-card" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
        <div style={{ margin: '0 auto', width: '4rem', height: '4rem', background: 'var(--rest-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
          <ChefHat style={{ width: '2rem', height: '2rem', color: 'var(--rest-text-muted)' }} />
        </div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--rest-text)', marginBottom: '0.25rem' }}>Queue is empty</h3>
        <p style={{ color: 'var(--rest-text-muted)' }}>No active orders need preparation right now.</p>
      </div>
    );
  }

  // Split into lists based on status
  const confirmed = queue.filter((o: any) => o.status === 'confirmed');
  const preparing = queue.filter((o: any) => o.status === 'preparing');

  const TicketCard = ({ order, isPreparing }: { order: any; isPreparing: boolean }) => (
    <div className={`rest-ticket ${isPreparing ? 'rest-ticket--active' : ''}`}>
      <div className="rest-ticket__head">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
            <span className="rest-ticket__number">{order.orderNumber}</span>
            <OrderTimer createdAt={order.createdAt} />
          </div>
          <div className="rest-ticket__type">
            {order.orderType?.replace('_', ' ').toUpperCase()} {order.deliveryRoom ? `— Room ${order.deliveryRoom}` : ''}
          </div>
        </div>
      </div>
      
      <div className="rest-ticket__body">
        {order.notes && (
          <div className="rest-ticket__general-note">
            <span style={{ fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Order Notes:</span>
            {order.notes}
          </div>
        )}

        <ul className="rest-ticket__items">
          {order.items.map((item: any, idx: number) => (
            <li key={idx} className="rest-ticket__item">
              <span className="rest-ticket__qty">{item.quantity}×</span>
              <div>
                <div className="rest-ticket__name">{item.name}</div>
                {item.notes && <div className="rest-ticket__note">Note: {item.notes}</div>}
              </div>
            </li>
          ))}
        </ul>
        
        {isPreparing ? (
          <button
            onClick={() => updateStatusMutation.mutate({ id: order._id, status: 'ready' })}
            disabled={updateStatusMutation.isPending}
            className={`rest-ticket__action rest-action--finish ${updateStatusMutation.isPending ? 'rest-action--disabled' : ''}`}
          >
            <Check className="w-5 h-5" />
            Mark as Ready
          </button>
        ) : (
          <button
            onClick={() => updateStatusMutation.mutate({ id: order._id, status: 'preparing' })}
            disabled={updateStatusMutation.isPending}
            className={`rest-ticket__action rest-action--start ${updateStatusMutation.isPending ? 'rest-action--disabled' : ''}`}
          >
            <ChefHat className="w-5 h-5" />
            Start Preparing
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="rest-kanban">
      {/* Pending Column */}
      <div className="rest-k-column">
        <div className="rest-k-column__header">
          <h3 className="rest-k-column__title">
            New Orders
            <span className="rest-k-count">{confirmed.length}</span>
          </h3>
        </div>
        <div className="rest-tickets">
          {confirmed.map((order: any) => (
            <TicketCard key={order._id} order={order} isPreparing={false} />
          ))}
          {confirmed.length === 0 && (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--rest-text-muted)', border: '1px dashed var(--rest-border)', borderRadius: '0.75rem' }}>
              No new orders
            </div>
          )}
        </div>
      </div>

      {/* Preparing Column */}
      <div className="rest-k-column rest-k-column--active">
        <div className="rest-k-column__header">
          <h3 className="rest-k-column__title">
            Now Preparing
            <span className="rest-k-count">{preparing.length}</span>
          </h3>
        </div>
        <div className="rest-tickets">
          {preparing.map((order: any) => (
            <TicketCard key={order._id} order={order} isPreparing={true} />
          ))}
          {preparing.length === 0 && (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--rest-text-muted)', border: '1px dashed var(--rest-border)', borderRadius: '0.75rem' }}>
              Nothing currently preparing
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
