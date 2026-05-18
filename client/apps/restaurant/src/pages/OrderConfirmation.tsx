import { useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  useVerifyPayment,
  useSubmitPaymentOtp,
  useMoolreCheckoutStatus,
  useSubmitMoolreCheckoutOtp,
  useTrackOrder,
} from '@/hooks/useOrders';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SEO from '@/components/seo/SEO';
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
  const queryClient = useQueryClient();
  const orderNumber = searchParams.get('number') || '';
  const legacyPaymentRef = searchParams.get('ref') || '';
  const payRef = searchParams.get('payRef') || '';
  const trackPhone = searchParams.get('phone') || '';
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [manualCheckMsg, setManualCheckMsg] = useState('');
  const [isManualChecking, setIsManualChecking] = useState(false);

  const isTracking = id === 'track';
  const moolreMode = !!payRef && !isTracking;

  const trackData = useTrackOrder(isTracking ? orderNumber : null, isTracking ? trackPhone : null);
  const cashData = useVerifyPayment(!isTracking && !moolreMode && id ? id : null);
  const moolreData = useMoolreCheckoutStatus(!isTracking && moolreMode ? payRef : null);

  const submitLegacyOtp = useSubmitPaymentOtp();
  const submitMoolreOtp = useSubmitMoolreCheckoutOtp();

  const isLoading = isTracking 
    ? trackData.isLoading 
    : (moolreMode ? moolreData.isLoading : cashData.isLoading);

  const order = isTracking 
    ? (trackData.data as any)
    : (moolreMode ? moolreData.data?.order ?? undefined : cashData.data?.order);

  const payment = isTracking 
    ? null
    : (moolreMode ? moolreData.data?.payment : cashData.data?.payment);

  const handleLegacyOtpSubmit = async () => {
    if (!id) return;
    setOtpError('');
    const code = otpCode.replace(/\s/g, '');
    if (code.length < 4) {
      setOtpError('Enter the code from your SMS.');
      return;
    }
    try {
      const result = await submitLegacyOtp.mutateAsync({ orderId: id, otp: code });
      if (result.payment.success) {
        await queryClient.invalidateQueries({ queryKey: ['payment-status', id] });
        setOtpCode('');
      } else {
        setOtpError(result.payment.message || 'Could not verify the code.');
      }
    } catch (e: any) {
      setOtpError(e.response?.data?.message || 'Verification failed.');
    }
  };

  const handleMoolreOtpSubmit = async () => {
    if (!payRef) return;
    setOtpError('');
    const code = otpCode.replace(/\s/g, '');
    if (code.length < 4) {
      setOtpError('Enter the code from your SMS.');
      return;
    }
    try {
      const result = await submitMoolreOtp.mutateAsync({ paymentRef: payRef, otp: code });
      if (result.payment.success) {
        await queryClient.invalidateQueries({ queryKey: ['moolre-checkout', payRef] });
        setOtpCode('');
      } else {
        setOtpError(result.payment.message || 'Could not verify the code.');
      }
    } catch (e: any) {
      setOtpError(e.response?.data?.message || 'Verification failed.');
    }
  };

  const currentStep = order ? getStepIndex(order.status) : 0;

  const moolreWaitingForFunds =
    moolreMode &&
    !order &&
    payment &&
    (['processing', 'awaiting_otp', 'pending'].includes(payment.status) ||
      payment.status === 'completed');

  const moolrePaymentFailed = moolreMode && payment?.status === 'failed';

  return (
    <>
      <SEO
        title="Order Confirmation"
        description="View your Metro Kitchen order status and payment confirmation."
        noIndex={true}
      />
      <Navbar onBookClick={() => navigate('/menu')} />

      <main className="confirmation-page">
        <div className="confirmation-page__inner container-luxury">
          {isLoading && (
            <div className="confirmation-loading">
              <div className="confirmation-loading__spinner" />
              <p>Loading…</p>
            </div>
          )}

          {!isLoading && moolreMode && moolrePaymentFailed && (
            <div className="confirmation-error">
              <h2>Payment did not complete</h2>
              <p>{payment?.message || 'The transaction was not successful. You have not been charged for an order.'}</p>
              <button className="confirmation-actions__btn confirmation-actions__btn--primary" onClick={() => navigate('/checkout')}>
                Try again
              </button>
            </div>
          )}

          {!isLoading && moolreMode && moolreWaitingForFunds && (
            <>
              <div className="confirmation-header">
                <div className="confirmation-header__icon">⏳</div>
                <h1 className="confirmation-header__title">
                  {payment?.status === 'completed'
                    ? 'Confirming your order…'
                    : payment?.status === 'awaiting_otp'
                      ? 'Enter SMS code'
                      : 'Complete payment on your phone'}
                </h1>
                <p className="confirmation-header__subtitle">
                  {payment?.status === 'completed'
                    ? 'Payment received. Creating your order now — the kitchen will only see it after this step finishes.'
                    : payment?.status === 'awaiting_otp'
                      ? 'Enter the code Moolre sent by SMS. After that, approve with your MoMo PIN. Your order is only sent to the kitchen after the payment clears.'
                      : 'Your order is not placed until Mobile Money confirms. Approve the prompt and enter your PIN. This page will update when your order is created.'}
                </p>
              </div>

              {payment?.status === 'awaiting_otp' && (
                <div className="confirmation-otp">
                  <label className="confirmation-otp__label" htmlFor="moolre-otp">
                    SMS verification code
                  </label>
                  <div className="confirmation-otp__row">
                    <input
                      id="moolre-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      className="confirmation-otp__input"
                      placeholder="Enter code"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/[^\d]/g, ''))}
                      maxLength={12}
                    />
                    <button
                      type="button"
                      className="confirmation-otp__btn"
                      onClick={handleMoolreOtpSubmit}
                      disabled={submitMoolreOtp.isPending}
                    >
                      {submitMoolreOtp.isPending ? 'Verifying...' : 'Continue'}
                    </button>
                  </div>
                  {otpError && <p className="confirmation-otp__err">{otpError}</p>}
                </div>
              )}

              <div className="confirmation-card" style={{ marginTop: 24 }}>
                <div className="confirmation-card__row">
                  <span className="confirmation-card__label">Payment ref</span>
                  <span className="confirmation-card__value confirmation-card__value--highlight">{payRef}</span>
                </div>
              </div>

              {/* ── "I Have Paid" + "Cancel" buttons ── */}
              {payment?.status === 'processing' && (
                <div className="confirmation-payment-actions">
                  <button
                    type="button"
                    className="confirmation-payment-actions__btn confirmation-payment-actions__btn--check"
                    disabled={isManualChecking}
                    onClick={async () => {
                      setIsManualChecking(true);
                      setManualCheckMsg('');
                      try {
                        await queryClient.invalidateQueries({ queryKey: ['moolre-checkout', payRef] });
                        // Wait a tick for the refetch to run
                        await new Promise(r => setTimeout(r, 1500));
                        const cached = queryClient.getQueryData<{ payment?: { status: string }; order?: unknown }>(['moolre-checkout', payRef]);
                        if (cached?.payment?.status === 'completed' || cached?.order) {
                          setManualCheckMsg('✅ Payment confirmed! Preparing your order…');
                        } else if (cached?.payment?.status === 'failed') {
                          setManualCheckMsg('❌ Payment was not successful.');
                        } else {
                          setManualCheckMsg('⏳ Still waiting for confirmation. Please make sure you approved the prompt on your phone.');
                        }
                      } catch {
                        setManualCheckMsg('Could not check status. Please try again.');
                      } finally {
                        setIsManualChecking(false);
                      }
                    }}
                  >
                    {isManualChecking ? (
                      <><span className="confirmation-payment-actions__spinner" /> Checking…</>
                    ) : (
                      'I Have Paid'
                    )}
                  </button>

                  <button
                    type="button"
                    className="confirmation-payment-actions__btn confirmation-payment-actions__btn--cancel"
                    onClick={() => {
                      if (window.confirm('Cancel this payment and go back to checkout? You will not be charged if the MoMo prompt was not approved.')) {
                        navigate('/checkout');
                      }
                    }}
                  >
                    ✕ Cancel Payment
                  </button>

                  {manualCheckMsg && (
                    <p className="confirmation-payment-actions__feedback">{manualCheckMsg}</p>
                  )}
                </div>
              )}
            </>
          )}

          {!isLoading && order && (
            <>
              <div className="confirmation-header">
                <div className="confirmation-header__icon">
                  {order.paymentStatus === 'paid'
                    ? '✅'
                    : order.paymentStatus === 'awaiting_otp'
                      ? '🔐'
                      : order.paymentStatus === 'pending'
                        ? '⏳'
                        : '📋'}
                </div>
                <h1 className="confirmation-header__title">
                  {order.paymentStatus === 'paid'
                    ? 'Order Confirmed!'
                    : order.paymentStatus === 'awaiting_otp'
                      ? 'Verify your payment'
                      : 'Order Placed!'}
                </h1>
                <p className="confirmation-header__subtitle">
                  {order.paymentStatus === 'paid'
                    ? 'Your payment was successful. The kitchen has your order.'
                    : order.paymentStatus === 'awaiting_otp'
                      ? 'Enter the one-time password Moolre sent by SMS to your phone, then approve with your MoMo PIN when prompted.'
                      : order.paymentStatus === 'pending'
                        ? 'Please approve the payment on your phone (enter your Mobile Money PIN when prompted).'
                        : 'Your order has been placed. Pay on arrival.'}
                </p>
              </div>

              {!moolreMode && order.paymentStatus === 'awaiting_otp' && (
                <div className="confirmation-otp">
                  <label className="confirmation-otp__label" htmlFor="order-otp">
                    SMS verification code
                  </label>
                  <div className="confirmation-otp__row">
                    <input
                      id="order-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      className="confirmation-otp__input"
                      placeholder="Enter code"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/[^\d]/g, ''))}
                      maxLength={12}
                    />
                    <button
                      type="button"
                      className="confirmation-otp__btn"
                      onClick={handleLegacyOtpSubmit}
                      disabled={submitLegacyOtp.isPending}
                    >
                      {submitLegacyOtp.isPending ? 'Verifying...' : 'Continue'}
                    </button>
                  </div>
                  {otpError && <p className="confirmation-otp__err">{otpError}</p>}
                </div>
              )}

              <div className="confirmation-card">
                <div className="confirmation-card__row">
                  <span className="confirmation-card__label">Order Number</span>
                  <span className="confirmation-card__value confirmation-card__value--highlight">
                    {order.orderNumber || orderNumber}
                  </span>
                </div>
                {(legacyPaymentRef || payRef || order.paymentReference) && (
                  <div className="confirmation-card__row">
                    <span className="confirmation-card__label">Payment Ref</span>
                    <span className="confirmation-card__value">
                      {legacyPaymentRef || payRef || order.paymentReference}
                    </span>
                  </div>
                )}
                <div className="confirmation-card__row">
                  <span className="confirmation-card__label">Total</span>
                  <span className="confirmation-card__value">GHS {order.total.toFixed(2)}</span>
                </div>
                <div className="confirmation-card__row">
                  <span className="confirmation-card__label">Payment</span>
                  <span
                    className={`confirmation-badge confirmation-badge--${
                      order.paymentStatus === 'awaiting_otp' ? 'awaiting_otp' : order.paymentStatus
                    }`}
                  >
                    {order.paymentStatus === 'awaiting_otp' ? 'VERIFY SMS' : order.paymentStatus.toUpperCase()}
                  </span>
                </div>
                {order.estimatedReadyTime && (
                  <div className="confirmation-card__row">
                    <span className="confirmation-card__label">Estimated Ready</span>
                    <span className="confirmation-card__value">
                      {new Date(order.estimatedReadyTime).toLocaleTimeString('en-GH', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                )}
              </div>

              <div className="confirmation-timeline">
                <h3 className="confirmation-timeline__title">Order Status</h3>
                <div className="confirmation-timeline__steps">
                  {STATUS_STEPS.map((step, i) => (
                    <div
                      key={step.key}
                      className={`confirmation-step ${i <= currentStep ? 'confirmation-step--done' : ''} ${
                        i === currentStep ? 'confirmation-step--current' : ''
                      }`}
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

              <div className="confirmation-items">
                <h3 className="confirmation-items__title">Order Items</h3>
                {order.items.map((item: any, i: number) => (
                  <div key={i} className="confirmation-item">
                    <span className="confirmation-item__qty">{item.quantity}×</span>
                    <span className="confirmation-item__name">{item.name}</span>
                    <span className="confirmation-item__price">GHS {item.total.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="confirmation-actions">
                <button
                  className="confirmation-actions__btn confirmation-actions__btn--primary"
                  onClick={() => navigate('/menu')}
                >
                  Order More
                </button>
                <button
                  className="confirmation-actions__btn confirmation-actions__btn--secondary"
                  onClick={() => navigate('/track')}
                >
                  Track Another Order
                </button>
                <button
                  className="confirmation-actions__btn confirmation-actions__btn--secondary"
                  onClick={() => window.location.href = 'tel:+233242771588'}
                  // style={{ borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}
                >
                  Call Kitchen
                </button>
              </div>
            </>
          )}

          {!isLoading && !isTracking && !moolreMode && !order && id && (
            <div className="confirmation-error">
              <h2>Order not found</h2>
              <p>We couldn&apos;t find this order. Please try tracking it with your order number.</p>
              <button className="confirmation-actions__btn confirmation-actions__btn--primary" onClick={() => navigate('/track')}>
                Track Order
              </button>
            </div>
          )}

          {!isLoading && isTracking && !order && (
            <div className="confirmation-error">
              <h2>Order not found</h2>
              <p>We couldn&apos;t find an order matching that number and phone number.</p>
              <button className="confirmation-actions__btn confirmation-actions__btn--primary" onClick={() => navigate('/track')}>
                Try Again
              </button>
            </div>
          )}

          {!isLoading &&
            moolreMode &&
            !moolrePaymentFailed &&
            !moolreWaitingForFunds &&
            !order &&
            payRef && (
            <div className="confirmation-error">
              <h2>Something went wrong</h2>
              <p>We couldn&apos;t load this checkout session.</p>
              <button className="confirmation-actions__btn confirmation-actions__btn--primary" onClick={() => navigate('/checkout')}>
                Back to checkout
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
