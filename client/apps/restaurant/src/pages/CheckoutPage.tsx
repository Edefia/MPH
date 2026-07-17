import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';
import { useCreateGuestOrder, useStartMoolreCheckout, useSubmitMoolreCheckoutOtp } from '@/hooks/useOrders';
import api from '@/lib/api';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SEO from '@/components/seo/SEO';
import { useRestaurantStatus } from '@/hooks/useRestaurantStatus';
import './CheckoutPage.css';

type OrderType = 'dine_in' | 'takeaway' | 'delivery';
type Network = 'mtn' | 'telecel' | 'at';

export default function CheckoutPage() {
  const { items, subtotal, clearCart, openCart } = useCart();
  const navigate = useNavigate();
  const createOrder = useCreateGuestOrder();
  const startMoolreCheckout = useStartMoolreCheckout();
  const submitMoolreOtp = useSubmitMoolreCheckoutOtp();

  const [step, setStep] = useState<'details' | 'payment' | 'otp'>('details');
  const [error, setError] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoData, setPromoData] = useState<any>(null);
  const [promoError, setPromoError] = useState('');
  const [isPromoLoading, setIsPromoLoading] = useState(false);
  const { isOpen: isRestaurantOpen, isLoading: isStatusLoading } = useRestaurantStatus();
  const errorRef = useRef<HTMLDivElement>(null);

  // Scroll to top whenever the step changes (details → payment → otp)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [step]);

  // Scroll to error message when it appears
  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [error]);

  // Form state
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [deliveryRoom, setDeliveryRoom] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'moolre' | 'cash'>('moolre');

  // Payment state
  const [paymentPhone, setPaymentPhone] = useState('');
  const [network, setNetwork] = useState<Network>('mtn');
  /** Cash order id; MoMo does not create an order until payment clears */
  const [_orderId, _setOrderId] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string>('');
  const [moolrePaymentRef, setMoolrePaymentRef] = useState('');
  const [otpCode, setOtpCode] = useState('');

  if (items.length === 0 && step === 'details') {
    return (
      <>
        <Navbar onBookClick={openCart} />
        <div className="checkout-empty">
          <div className="checkout-empty__content">
            <h2>Your cart is empty</h2>
            <p>Add some delicious items from our menu first.</p>
            <button className="checkout-empty__btn" onClick={() => navigate('/menu')}>Browse Menu</button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    setPromoError('');
    setIsPromoLoading(true);
    try {
      const res = await api.post('/promotions/validate', {
        code: promoCode.trim(),
        cartTotal: subtotal,
        itemIds: items.map(i => i.menuItemId)
      });
      setPromoData(res.data.data);
    } catch (err: any) {
      setPromoData(null);
      setPromoError(err.response?.data?.message || 'Invalid promotion code');
    } finally {
      setIsPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setPromoCode('');
    setPromoData(null);
    setPromoError('');
  };

  const handlePlaceOrder = async () => {
    setError('');

    if (!guestName.trim()) { setError('Please enter your full name so we know who the order is for.'); return; }
    if (!guestPhone.trim() || guestPhone.length < 10) { setError('Please enter a valid phone number (at least 10 digits) so we can reach you about your order.'); return; }
    if (orderType === 'delivery' && !deliveryRoom.trim()) { setError('Please enter your delivery location so we know where to bring your food.'); return; }

    try {
      if (paymentMethod === 'moolre') {
        setPaymentPhone(guestPhone.trim());
        setStep('payment');
        return;
      }

      const order = await createOrder.mutateAsync({
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        guestEmail: guestEmail.trim(),
        items: items.map(i => ({
          menuItemId: i.menuItemId,
          quantity: i.quantity,
          notes: i.notes,
          selectedVariant: i.selectedVariant,
          selectedAddons: i.selectedAddons,
        })),
        orderType,
        deliveryRoom: deliveryRoom.trim(),
        notes: notes.trim(),
        paymentMethod: 'cash',
        promotionCode: promoData ? promoData.code : undefined,
      });

      _setOrderId(order.id);
      clearCart();
      navigate(`/order/${order.id}?number=${order.orderNumber}`);
    } catch (_err: any) {
      const msg = _err?.response?.data?.message;
      setError(
        msg && !msg.includes('Error') && !msg.includes('error')
          ? msg
          : 'Something went wrong while placing your order. Please check your details and try again.'
      );
    }
  };

  const handlePayment = async () => {
    setError('');

    if (!paymentPhone.trim() || paymentPhone.length < 10) {
      setError('Please enter a valid Mobile Money phone number (at least 10 digits) to receive the payment prompt.');
      return;
    }

    try {
      const result = await startMoolreCheckout.mutateAsync({
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        guestEmail: guestEmail.trim(),
        items: items.map(i => ({
          menuItemId: i.menuItemId,
          quantity: i.quantity,
          notes: i.notes,
          selectedVariant: i.selectedVariant,
          selectedAddons: i.selectedAddons,
        })),
        orderType,
        deliveryRoom: deliveryRoom.trim(),
        notes: notes.trim(),
        paymentMethod: 'moolre',
        phoneNumber: paymentPhone.trim(),
        network,
        promotionCode: promoData ? promoData.code : undefined,
      });

      if (result.payment.success) {
        setMoolrePaymentRef(result.payment.reference);
        if (result.order?.orderNumber) {
          setOrderNumber(result.order.orderNumber);
        }
        if (result.payment.requiresOtp) {
          setOtpCode('');
          setStep('otp');
          return;
        }
        clearCart();
        const q = result.order?.orderNumber
          ? `payRef=${encodeURIComponent(result.payment.reference)}&number=${encodeURIComponent(result.order.orderNumber)}`
          : `payRef=${encodeURIComponent(result.payment.reference)}`;
        navigate(`/order/confirm?${q}`);
      } else {
        setError(result.payment.message || 'Payment could not be completed. Please try again or use a different number.');
      }
    } catch (_err: any) {
      const msg = _err?.response?.data?.message;
      setError(
        msg && !msg.includes('Error') && !msg.includes('error')
          ? msg
          : 'Payment could not be completed. Please try again or use a different number.'
      );
    }
  };

  const handleOtpSubmit = async () => {
    setError('');
    const code = otpCode.replace(/\s/g, '');
    if (code.length < 4) {
      setError('Please enter the verification code that was sent to your phone via SMS.');
      return;
    }

    try {
      const result = await submitMoolreOtp.mutateAsync({
        paymentRef: moolrePaymentRef,
        otp: code,
      });

      if (result.payment.success) {
        clearCart();
        const successUrl = orderNumber 
          ? `/order/confirm?payRef=${encodeURIComponent(moolrePaymentRef)}&number=${encodeURIComponent(orderNumber)}`
          : `/order/confirm?payRef=${encodeURIComponent(moolrePaymentRef)}`;
        navigate(successUrl);
      } else {
        setError(result.payment.message || 'The code you entered is incorrect. Please check and try again.');
      }
    } catch (_err: any) {
      const msg = _err?.response?.data?.message;
      setError(
        msg && !msg.includes('Error') && !msg.includes('error')
          ? msg
          : 'We could not verify your code. Please try again or go back and restart the payment.'
      );
    }
  };

  return (
    <>
      <SEO
        title="Checkout"
        description="Complete your Metro Kitchen order — secure checkout with Mobile Money or cash payment."
        noIndex={true}
      />
      <Navbar onBookClick={openCart} />

      <main className="checkout-page">
        <div className="checkout-page__inner container-luxury">
          <div className="checkout-page__header">
            <button
              className="checkout-page__back"
              onClick={() => {
                if (step === 'payment') setStep('details');
                else if (step === 'otp') setStep('payment');
                else navigate('/menu');
              }}
            >
              ← {step === 'payment' ? 'Back to details' : step === 'otp' ? 'Back to payment' : 'Back to menu'}
            </button>
            <h1 className="checkout-page__title">
              {step === 'details' ? 'Checkout' : step === 'otp' ? 'Verify code' : 'Payment'}
            </h1>
            <div className="checkout-page__steps">
              <span className={`checkout-step ${step === 'details' ? 'checkout-step--active' : 'checkout-step--done'}`}>1. Details</span>
              <span className="checkout-step__divider">→</span>
              <span
                className={`checkout-step ${
                  step === 'payment' || step === 'otp' ? 'checkout-step--active' : ''
                }`}
              >
                2. {step === 'otp' ? 'SMS code' : 'Payment'}
              </span>
            </div>
          </div>

          {!isRestaurantOpen && !isStatusLoading ? (
            <div className="checkout-error" style={{ background: 'var(--bg-error, #fef2f2)', color: 'var(--text-error, #dc2626)', borderColor: '#f87171', padding: '24px', borderRadius: '12px', textAlign: 'center', marginTop: '32px' }}>
              <div style={{ fontSize: '32px', marginBottom: '16px' }}>🏪</div>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>We are currently closed</h2>
              <p style={{ fontSize: '1.1rem' }}>Metro Plus Kitchen is not accepting orders at this time. Please check back later.</p>
              <button 
                className="checkout-btn" 
                style={{ marginTop: '24px', width: 'auto', padding: '12px 32px' }}
                onClick={() => navigate('/menu')}
              >
                Return to Menu
              </button>
            </div>
          ) : (
            <>
              {error && (
                <div className="checkout-error" ref={errorRef}>
                  <p>{error}</p>
                  <button onClick={() => setError('')}>×</button>
                </div>
              )}

              <div className="checkout-page__grid">
            {/* Left: Form */}
            <div className="checkout-form">
              {step === 'details' && (
                <>
                  <section className="checkout-section">
                    <h3 className="checkout-section__title">Your Information</h3>
                    <div className="checkout-field">
                      <label htmlFor="guest-name">Full Name *</label>
                      <input id="guest-name" type="text" value={guestName} onChange={e => setGuestName(e.target.value)} placeholder="e.g. Kwame Asante" />
                    </div>
                    <div className="checkout-field">
                      <label htmlFor="guest-phone">Phone Number *</label>
                      <input id="guest-phone" type="tel" value={guestPhone} onChange={e => setGuestPhone(e.target.value)} placeholder="e.g. 0241234567" />
                    </div>
                    <div className="checkout-field">
                      <label htmlFor="guest-email">Email (optional)</label>
                      <input id="guest-email" type="email" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} placeholder="e.g. kwame@email.com" />
                    </div>
                  </section>

                  <section className="checkout-section">
                    <h3 className="checkout-section__title">Order Type</h3>
                    <div className="checkout-order-types">
                      {[
                        { value: 'dine_in' as OrderType, label: 'Eat at Restaurant', icon: '🍽️', desc: 'Dine at Metro Kitchen' },
                        { value: 'takeaway' as OrderType, label: 'Pickup Order', icon: '🛍️', desc: 'Collect your order yourself' },
                        { value: 'delivery' as OrderType, label: 'Delivery', icon: '🚚', desc: 'We bring it to your location' },
                      ].map(opt => (
                        <button
                          key={opt.value}
                          className={`checkout-order-type ${orderType === opt.value ? 'checkout-order-type--active' : ''}`}
                          onClick={() => {
                            setOrderType(opt.value);
                            // Auto-switch to Mobile Money if selecting Delivery while Cash is selected
                            if (opt.value === 'delivery' && paymentMethod === 'cash') {
                              setPaymentMethod('moolre');
                            }
                          }}
                          type="button"
                        >
                          <span className="checkout-order-type__icon">{opt.icon}</span>
                          <span className="checkout-order-type__label">{opt.label}</span>
                          <span className="checkout-order-type__desc">{opt.desc}</span>
                        </button>
                      ))}
                    </div>
                    {orderType === 'delivery' && (
                      <div className="checkout-field" style={{ marginTop: 16 }}>
                        <label htmlFor="room-number">Delivery Location *</label>
                        <input id="room-number" type="text" value={deliveryRoom} onChange={e => setDeliveryRoom(e.target.value)} placeholder="e.g. Exousia Hostel or Metro Hostel etc" />
                      </div>
                    )}
                  </section>

                  <section className="checkout-section">
                    <h3 className="checkout-section__title">Special Instructions</h3>
                    <textarea
                      className="checkout-textarea"
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="Any allergies, preferences, or special requests..."
                      rows={3}
                    />
                  </section>

                  <section className="checkout-section">
                    <h3 className="checkout-section__title">Payment Method</h3>
                    <div className="checkout-payment-methods">
                      <button
                        className={`checkout-payment-method ${paymentMethod === 'moolre' ? 'checkout-payment-method--active' : ''}`}
                        onClick={() => setPaymentMethod('moolre')}
                        type="button"
                      >
                        <span className="checkout-payment-method__icon">📱</span>
                        <span className="checkout-payment-method__label">Mobile Money</span>
                        <span className="checkout-payment-method__desc">MTN, Telecel, AT</span>
                      </button>
                      <button
                        className={`checkout-payment-method ${paymentMethod === 'cash' ? 'checkout-payment-method--active' : ''} ${orderType === 'delivery' ? 'checkout-payment-method--disabled' : ''}`}
                        onClick={() => {
                          if (orderType !== 'delivery') {
                            setPaymentMethod('cash');
                          }
                        }}
                        type="button"
                        disabled={orderType === 'delivery'}
                      >
                        <span className="checkout-payment-method__icon">💵</span>
                        <span className="checkout-payment-method__label">Cash</span>
                        <span className="checkout-payment-method__desc">
                          {orderType === 'delivery' ? 'Not available for delivery' : 'Pay on pickup / dine-in'}
                        </span>
                      </button>
                    </div>
                  </section>

                  <button
                    className="checkout-submit"
                    onClick={handlePlaceOrder}
                    disabled={createOrder.isPending || !isRestaurantOpen}
                    style={{ opacity: !isRestaurantOpen ? 0.5 : 1, cursor: !isRestaurantOpen ? 'not-allowed' : 'pointer' }}
                  >
                    {createOrder.isPending ? 'Placing Order...' : paymentMethod === 'moolre' ? 'Continue to Payment' : 'Place Order'}
                  </button>
                </>
              )}

              {step === 'payment' && (
                <>
                  <section className="checkout-section">
                    <h3 className="checkout-section__title">Mobile Money Payment</h3>
                    <p className="checkout-section__desc">
                      Enter the phone number to receive the payment prompt.
                    </p>
                    <div className="checkout-field">
                      <label htmlFor="payment-phone">Phone Number *</label>
                      <input id="payment-phone" type="tel" value={paymentPhone} onChange={e => setPaymentPhone(e.target.value)} placeholder="e.g. 0241234567" />
                    </div>
                    <div className="checkout-field">
                      <label>Select Network *</label>
                      <div className="checkout-networks">
                        {[
                          { value: 'mtn' as Network, label: 'MTN MoMo', color: '#FFCB05' },
                          { value: 'telecel' as Network, label: 'Telecel Cash', color: '#E30613' },
                          { value: 'at' as Network, label: 'AT Money', color: '#00A651' },
                        ].map(n => (
                          <button
                            key={n.value}
                            className={`checkout-network ${network === n.value ? 'checkout-network--active' : ''}`}
                            onClick={() => setNetwork(n.value)}
                            style={{ '--network-color': n.color } as any}
                            type="button"
                          >
                            {n.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  <button
                    className="checkout-submit"
                    onClick={handlePayment}
                    disabled={startMoolreCheckout.isPending}
                  >
                    {startMoolreCheckout.isPending ? 'Processing...' : `Pay GHS ${subtotal.toFixed(2)}`}
                  </button>
                </>
              )}

              {step === 'otp' && (
                <>
                  <section className="checkout-section">
                    <h3 className="checkout-section__title">Enter verification code</h3>
                    <p className="checkout-section__desc">
                      Moolre sent a one-time password (OTP) by SMS to <strong>{paymentPhone}</strong>. Enter it below to continue.
                      You will then get the usual Mobile Money prompt to enter your PIN.
                    </p>
                    <div className="checkout-field">
                      <label htmlFor="payment-otp">SMS code *</label>
                      <input
                        id="payment-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/[^\d]/g, ''))}
                        placeholder="e.g. 123456"
                        className="checkout-otp-input"
                        maxLength={12}
                      />
                    </div>
                  </section>

                  <button
                    className="checkout-submit"
                    onClick={handleOtpSubmit}
                    disabled={submitMoolreOtp.isPending}
                  >
                    {submitMoolreOtp.isPending ? 'Verifying...' : 'Continue to MoMo approval'}
                  </button>
                </>
              )}

            </div>

            {/* Right: Order Summary */}
            <div className="checkout-summary">
              <h3 className="checkout-summary__title">Order Summary</h3>
              <div className="checkout-summary__items">
                {items.map(item => (
                  <div key={item.id} className="checkout-summary__item">
                    <div className="checkout-summary__item-info">
                      <span className="checkout-summary__item-qty">{item.quantity}×</span>
                      <div className="checkout-summary__item-details">
                        <span className="checkout-summary__item-name">{item.name}</span>
                        {(item.selectedVariant || item.selectedAddons.length > 0) && (
                          <div className="checkout-summary__item-options">
                            {item.selectedVariant && (
                              <span className="option">{item.selectedVariant.name}</span>
                            )}
                            {item.selectedAddons.map(a => (
                              <span key={a.name} className="option">+ {a.name}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="checkout-summary__item-price">GHS {(item.effectivePrice * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="checkout-summary__divider" />
              <div className="checkout-summary__row">
                <span>Subtotal</span>
                <span>GHS {subtotal.toFixed(2)}</span>
              </div>
              <div className="checkout-summary__row checkout-summary__row--total">
                <span>Total</span>
                <span>GHS {(subtotal - (promoData?.discountAmount || 0)).toFixed(2)}</span>
              </div>
            </div>

            {/* Promotion Code Section */}
            <div className="checkout-summary" style={{ marginTop: '1rem', padding: '1.5rem', background: '#fff', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
              <h3 className="checkout-summary__title" style={{ fontSize: '1.125rem', marginBottom: '1rem', color: '#1a1a1a', fontWeight: 600 }}>Promotion Code</h3>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="Enter promo code"
                  className="checkout-input"
                  style={{ textTransform: 'uppercase', flex: 1, padding: '0.75rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                  disabled={!!promoData || isPromoLoading}
                />
                {!promoData ? (
                  <button 
                    type="button" 
                    onClick={handleApplyPromo}
                    disabled={!promoCode.trim() || isPromoLoading}
                    style={{ padding: '0 1.25rem', background: 'var(--gold-muted)', color: '#000', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                  >
                    {isPromoLoading ? 'Applying...' : 'Apply'}
                  </button>
                ) : (
                  <button 
                    type="button" 
                    onClick={handleRemovePromo}
                    style={{ padding: '0 1.25rem', background: '#EF4444', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                  >
                    Remove
                  </button>
                )}
              </div>
              {promoError && <div style={{ color: '#EF4444', fontSize: '13px', marginTop: '4px' }}>{promoError}</div>}
              {promoData && <div style={{ color: '#10B981', fontSize: '13px', marginTop: '4px', fontWeight: 500 }}>Promo code applied! -GHS {promoData.discountAmount.toFixed(2)} off your total!</div>}
            </div>
          </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
