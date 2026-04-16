import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { captiveApi, type Plan } from '../api/captive';

export default function BuyPage() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [network, setNetwork] = useState('mtn');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [processingRef, setProcessingRef] = useState<string | null>(null);

  useEffect(() => {
    captiveApi.getPlans()
      .then((res) => {
        setPlans(res.data?.plans || []);
        setLoadingPlans(false);
      })
      .catch(() => {
        setError('Failed to load plans. Please try again.');
        setLoadingPlans(false);
      });
  }, []);

  // Poll for payment status
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (processingRef) {
      interval = setInterval(async () => {
        try {
          const res = await captiveApi.verifyPayment(processingRef);
          if (res.data?.status === 'completed') {
            setProcessingRef(null);
            setLoading(false);
            setVoucherCode(res.data.voucherCode || '');
            setSuccess(
              `Payment confirmed!\n` +
              `Your voucher code: ${res.data.voucherCode}\n\n` +
              `The code has also been sent to your phone via SMS.`
            );
          } else if (res.data?.status === 'failed') {
            setProcessingRef(null);
            setLoading(false);
            setError(res.data.message || 'Payment failed. Please try again.');
          }
        } catch (err: any) {
          // Don't kill polling on transient error, just log
          console.error('Polling error:', err);
        }
      }, 5000); // 5 seconds polling
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [processingRef]);

  const formatDuration = (hours: number) => {
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      return `${days} day${days !== 1 ? 's' : ''}`;
    }
    return `${hours} hour${hours !== 1 ? 's' : ''}`;
  };

  const formatPrice = (price: number) => {
    return `GH₵ ${price.toFixed(2)}`;
  };

  const handlePurchase = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedPlan) {
      setError('Please select a plan.');
      return;
    }
    if (!phone.trim()) {
      setError('Please enter your phone number.');
      return;
    }

    setLoading(true);
    try {
      const res = await captiveApi.purchase({
        phone: phone.trim(),
        network,
        planId: selectedPlan,
      });

      if (res.data?.status === 'completed') {
        // Fast-path success 
        setLoading(false);
      } else {
        // Wait for webhook / polling
        setProcessingRef(res.data?.reference || null);
      }
    } catch (err: any) {
      setError(err.message || 'Purchase failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="glass-card">
        {/* Back Nav */}
        <button className="back-nav" onClick={() => navigate('/' + window.location.search)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5" />
            <path d="M12 19l-7-7 7-7" />
          </svg>
          Back to Login
        </button>

        <h2 className="page-title">Buy a Package</h2>
        <p className="page-subtitle">Select a plan to get connected</p>

        {/* Error */}
        {error && (
          <div className="alert alert--error">
            <span className="alert__icon">⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="alert alert--success">
            <span className="alert__icon">✓</span>
            <span style={{ whiteSpace: 'pre-line' }}>{success}</span>
          </div>
        )}

        {!success && (
          <form onSubmit={handlePurchase}>
            {/* Plans */}
            <div className="plans-grid">
              {loadingPlans ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-tertiary)' }}>
                  Loading plans...
                </div>
              ) : plans.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-tertiary)' }}>
                  No plans available at the moment.
                </div>
              ) : (
                plans.map((plan) => (
                  <div
                    key={plan.id}
                    className={`plan-card ${selectedPlan === plan.id ? 'plan-card--selected' : ''}`}
                    onClick={() => setSelectedPlan(plan.id)}
                  >
                    {plan.tier === 'premium' && (
                      <span className="plan-card__badge">Popular</span>
                    )}
                    <div className="plan-card__header">
                      <span className="plan-card__name">{plan.name}</span>
                      <span className="plan-card__price">
                        {formatPrice(plan.price)}
                      </span>
                    </div>
                    <div className="plan-card__details">
                      <span className="plan-card__detail">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12,6 12,12 16,14" />
                        </svg>
                        {formatDuration(plan.duration)}
                      </span>
                      <span className="plan-card__detail">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                          <line x1="12" y1="18" x2="12.01" y2="18" />
                        </svg>
                        {plan.deviceLimit} device{plan.deviceLimit !== 1 ? 's' : ''}
                      </span>
                      <span className="plan-card__detail">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                          <circle cx="12" cy="20" r="1" />
                        </svg>
                        Unlimited Data
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Phone & Network */}
            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
              <div>
                <label className="form-label" htmlFor="buy-network">Network</label>
                <select
                  id="buy-network"
                  className="form-input"
                  value={network}
                  onChange={(e) => setNetwork(e.target.value)}
                  disabled={loading}
                >
                  <option value="mtn">MTN</option>
                  <option value="telecel">Telecel</option>
                  <option value="at">AT</option>
                </select>
              </div>
              <div>
                <label className="form-label" htmlFor="buy-phone">Phone Number</label>
                <input
                  id="buy-phone"
                  className="form-input"
                  type="tel"
                  placeholder="0XX XXX XXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={loading}
                  autoComplete="tel"
                />
              </div>
            </div>

            <button type="submit" className="btn btn--primary" disabled={loading || !selectedPlan}>
              {loading ? (
                <>
                  <span className="btn__spinner" />
                  {processingRef ? 'Processing payment...' : 'Please Wait...'}
                </>
              ) : (
                `Purchase ${selectedPlan ? formatPrice(plans.find(p => p.id === selectedPlan)?.price || 0) : 'Plan'}`
              )}
            </button>
          </form>
        )}

        {success && (
          <div style={{ marginTop: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              className="btn btn--primary"
              onClick={() => {
                const params = new URLSearchParams(window.location.search);
                if (voucherCode) params.set('code', voucherCode);
                navigate(`/?${params.toString()}`);
              }}
            >
              Connect Now
            </button>
            <button
              className="btn btn--secondary"
              onClick={() => navigate('/' + window.location.search)}
            >
              Sign In Manually
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
