import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function SuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as {
    session?: { plan: string; tier: string; expiresAt: string; macAddress: string };
    subscription?: { startTime: string; endTime: string; remainingMinutes: number };
    redirectUrl?: string;
  } | null;

  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (!state?.session) {
      navigate('/');
      return;
    }

    // Countdown timer
    const endTime = new Date(state.subscription?.endTime || state.session.expiresAt);
    const interval = setInterval(() => {
      const now = new Date();
      const diff = endTime.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeLeft('Expired');
        clearInterval(interval);
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
      } else {
        setTimeLeft(`${minutes}m ${seconds}s`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [state, navigate]);

  // Auto-redirect after 5 seconds if redirectUrl exists
  useEffect(() => {
    if (state?.redirectUrl) {
      const timer = setTimeout(() => {
        window.location.href = state.redirectUrl!;
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [state?.redirectUrl]);

  if (!state?.session) return null;

  return (
    <div className="page-container">
      <div className="glass-card">
        <div className="success-container">
          {/* Success Icon */}
          <div className="success-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20,6 9,17 4,12" />
            </svg>
          </div>

          <h2 className="success-title">You're Connected!</h2>
          <p className="success-message">
            Welcome to Metro WiFi. Enjoy high-speed internet.
          </p>

          {/* Session Info */}
          <div className="session-info">
            <div className="session-info__row">
              <span className="session-info__label">Plan</span>
              <span className="session-info__value">{state.session.plan}</span>
            </div>
            <div className="session-info__row">
              <span className="session-info__label">Time Left</span>
              <span className="session-info__value" style={{ color: 'var(--success-light)', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                {timeLeft || 'Calculating...'}
              </span>
            </div>
            <div className="session-info__row">
              <span className="session-info__label">Device</span>
              <span className="session-info__value" style={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>
                {state.session.macAddress || 'Connected'}
              </span>
            </div>
          </div>

          {state.redirectUrl && (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)', marginBottom: '16px' }}>
              Redirecting to your requested page in 5 seconds...
            </p>
          )}

          <button
            className="btn btn--ghost"
            onClick={() => navigate('/')}
            style={{ marginTop: '8px' }}
          >
            Back to Portal
          </button>
        </div>
      </div>
    </div>
  );
}
