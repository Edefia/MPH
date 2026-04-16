import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useVerifyPayment } from '@/hooks/useOrders';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import './OrderConfirmation.css';

const STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed', icon: '📋' },
  { key: 'confirmed', label: 'Confirmed', icon: '✅' },
  { key: 'preparing', label: 'Preparing', icon: '👨‍🍳' },
  { key: 'ready', label: 'Ready', icon: '🔔' },
  { key: 'delivered', label: 'Delivered', icon: '🎉' },
];

function getStepIndex(status: string): number {
  const idx = STATUS_STEPS.findIndex(s => s.key === status);
  return idx >= 0 ? idx : 0;
}

export default function OrderConfirmation() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderNumber = searchParams.get('number') || '';
  const paymentRef = searchParams.get('ref') || '';

  const { data, isLoading } = useVerifyPayment(id || null);

  const order = data?.order;
  const currentStep = order ? getStepIndex(order.status) : 0;

  return (
    <>
      <Navbar onBookClick={() => navigate('/menu')} />

      <main className="confirmation-page">
        <div className="confirmation-page__inner container-luxury">
          {isLoading && (
            <div className="confirmation-loading">
              <div className="confirmation-loading__spinner" />
              <p>Loading order details...</p>
            </div>
          )}

          {!isLoading && order && (
            <>
              {/* Success Header */}
              <div className="confirmation-header">
                <div className="confirmation-header__icon">
                  {order.paymentStatus === 'paid' ? '✅' : order.paymentStatus === 'pending' ? '⏳' : '📋'}
                </div>
                <h1 className="confirmation-header__title">
                  {order.paymentStatus === 'paid' ? 'Order Confirmed!' : 'Order Placed!'}
                </h1>
                <p className="confirmation-header__subtitle">
                  {order.paymentStatus === 'paid'
                    ? 'Your payment was successful. Your order is being processed.'
                    : order.paymentStatus === 'pending'
                    ? 'Please approve the payment on your phone.'
                    : 'Your order has been placed. Pay on arrival.'}
                </p>
              </div>

              {/* Order Number Card */}
              <div className="confirmation-card">
                <div className="confirmation-card__row">
                  <span className="confirmation-card__label">Order Number</span>
                  <span className="confirmation-card__value confirmation-card__value--highlight">
                    {order.orderNumber || orderNumber}
                  </span>
                </div>
                {paymentRef && (
                  <div className="confirmation-card__row">
                    <span className="confirmation-card__label">Payment Ref</span>
                    <span className="confirmation-card__value">{paymentRef}</span>
                  </div>
                )}
                <div className="confirmation-card__row">
                  <span className="confirmation-card__label">Total</span>
                  <span className="confirmation-card__value">GHS {order.total.toFixed(2)}</span>
                </div>
                <div className="confirmation-card__row">
                  <span className="confirmation-card__label">Payment</span>
                  <span className={`confirmation-badge confirmation-badge--${order.paymentStatus}`}>
                    {order.paymentStatus.toUpperCase()}
                  </span>
                </div>
                {order.estimatedReadyTime && (
                  <div className="confirmation-card__row">
                    <span className="confirmation-card__label">Estimated Ready</span>
                    <span className="confirmation-card__value">
                      {new Date(order.estimatedReadyTime).toLocaleTimeString('en-GH', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}
              </div>

              {/* Status Timeline */}
              <div className="confirmation-timeline">
                <h3 className="confirmation-timeline__title">Order Status</h3>
                <div className="confirmation-timeline__steps">
                  {STATUS_STEPS.map((step, i) => (
                    <div
                      key={step.key}
                      className={`confirmation-step ${i <= currentStep ? 'confirmation-step--done' : ''} ${i === currentStep ? 'confirmation-step--current' : ''}`}
                    >
                      <div className="confirmation-step__dot">
                        {i <= currentStep ? step.icon : <span className="confirmation-step__number">{i + 1}</span>}
                      </div>
                      <div className="confirmation-step__info">
                        <span className="confirmation-step__label">{step.label}</span>
                      </div>
                      {i < STATUS_STEPS.length - 1 && (
                        <div className={`confirmation-step__line ${i < currentStep ? 'confirmation-step__line--done' : ''}`} />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Items */}
              <div className="confirmation-items">
                <h3 className="confirmation-items__title">Order Items</h3>
                {order.items.map((item, i) => (
                  <div key={i} className="confirmation-item">
                    <span className="confirmation-item__qty">{item.quantity}×</span>
                    <span className="confirmation-item__name">{item.name}</span>
                    <span className="confirmation-item__price">GHS {item.total.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="confirmation-actions">
                <button className="confirmation-actions__btn confirmation-actions__btn--primary" onClick={() => navigate('/menu')}>
                  Order More
                </button>
                <button className="confirmation-actions__btn confirmation-actions__btn--secondary" onClick={() => navigate('/track')}>
                  Track Another Order
                </button>
              </div>
            </>
          )}

          {!isLoading && !order && (
            <div className="confirmation-error">
              <h2>Order not found</h2>
              <p>We couldn't find this order. Please try tracking it with your order number.</p>
              <button className="confirmation-actions__btn confirmation-actions__btn--primary" onClick={() => navigate('/track')}>
                Track Order
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
