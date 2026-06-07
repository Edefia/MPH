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
    return (
      <div className="rest-empty">
        <div className="rest-empty__icon-wrap animate-pulse">
          <ChefHat className="w-8 h-8" />
        </div>
        <h3 className="rest-empty__title">Loading Queue...</h3>
        <p className="rest-empty__text">Fetching latest orders from the kitchen.</p>
      </div>
    );
  }

  if (!queue || queue.length === 0) {
    return (
      <div className="rest-empty">
        <div className="rest-empty__icon-wrap">
          <ChefHat className="w-8 h-8" />
        </div>
        <h3 className="rest-empty__title">Queue is empty</h3>
        <p className="rest-empty__text">No active orders need preparation right now.</p>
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
          <div className="rest-ticket__header-top">
            <span className="rest-ticket__number">#{order.orderNumber}</span>
            <OrderTimer createdAt={order.createdAt} />
          </div>
          <div className="rest-ticket__type">
            {order.orderType === 'dine_in' ? 'EAT IN' : order.orderType === 'takeaway' ? 'PICKUP' : order.orderType === 'delivery' ? 'DELIVERY' : order.orderType?.replace('_', ' ').toUpperCase()} {order.deliveryRoom ? `— Loc: ${order.deliveryRoom}` : ''}
          </div>
        </div>
      </div>
      
      <div className="rest-ticket__body">
        {order.notes && (
          <div className="rest-ticket__general-note">
            {order.notes}
          </div>
        )}

        <ul className="rest-ticket__items">
          {order.items.map((item: any, idx: number) => (
            <li key={idx} className="rest-ticket__item">
              <span className="rest-ticket__qty">{item.quantity}×</span>
              <div>
                <div className="rest-ticket__name">{item.name}</div>
                {(item.selectedVariant || (item.selectedAddons && item.selectedAddons.length > 0)) && (
                  <div className="rest-ticket__options">
                    {item.selectedVariant && (
                      <span className="rest-ticket__opt">Var: {item.selectedVariant.name}</span>
                    )}
                    {item.selectedAddons?.length > 0 && (
                      <div className="rest-ticket__opt" style={{ marginTop: '2px', display: 'block' }}>
                        + {item.selectedAddons.map((a: any) => a.name).join(', ')}
                      </div>
                    )}
                  </div>
                )}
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
            <div className="rest-empty rest-empty--small">
              <p className="rest-empty__text">No new orders</p>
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
            <div className="rest-empty rest-empty--small">
              <p className="rest-empty__text">Nothing currently preparing</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
