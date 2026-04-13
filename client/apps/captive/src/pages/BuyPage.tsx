import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { captiveApi, type Plan } from '../api/captive';

export default function BuyPage() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingPlans, setLoadingPlans] = useState(true);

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
        planId: selectedPlan,
      });
      setSuccess(
        `Your voucher code: ${res.data?.voucher.code}\n` +
        `Plan: ${res.data?.voucher.plan}\n` +
        `Valid for: ${res.data?.voucher.durationText}\n\n` +
        `The code has been sent to your phone via SMS.`
      );
    } catch (err: any) {
      setError(err.message || 'Purchase failed. Please try again.');
    } finally {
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

            {/* Phone Input */}
            <div className="form-group">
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

            <button type="submit" className="btn btn--primary" disabled={loading || !selectedPlan}>
              {loading ? (
                <>
                  <span className="btn__spinner" />
                  Processing...
                </>
              ) : (
                `Purchase ${selectedPlan ? formatPrice(plans.find(p => p.id === selectedPlan)?.price || 0) : 'Plan'}`
              )}
            </button>
          </form>
        )}

        {success && (
          <div style={{ marginTop: '16px' }}>
            <button
              className="btn btn--primary"
              onClick={() => navigate('/' + window.location.search)}
            >
              Go to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
