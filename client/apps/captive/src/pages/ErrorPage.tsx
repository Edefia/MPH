import { useLocation, useNavigate } from 'react-router-dom';

export default function ErrorPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as {
    title?: string;
    message?: string;
    type?: 'auth' | 'limit' | 'expired' | 'generic';
  } | null;

  const title = state?.title || 'Connection Failed';
  const message = state?.message || 'Unable to connect to Metro WiFi. Please try again.';

  return (
    <div className="page-container">
      <div className="glass-card">
        <div className="error-container">
          {/* Error Icon */}
          <div className="error-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>

          <h2 className="error-title">{title}</h2>
          <p className="error-message">{message}</p>

          <div className="error-actions">
            <button
              className="btn btn--primary"
              onClick={() => navigate('/' + window.location.search)}
            >
              Try Again
            </button>
            <button
              className="btn btn--secondary"
              onClick={() => navigate('/buy' + window.location.search)}
            >
              Buy a Package
            </button>
            <button
              className="btn btn--ghost"
              onClick={() => navigate('/activate' + window.location.search)}
            >
              Activate Voucher
            </button>
          </div>
        </div>

        {/* Support */}
        <div className="support-section">
          <p className="support-text">Still having trouble?</p>
          <a href="tel:+233000000000" className="support-link">
            Contact Support
          </a>
        </div>
      </div>
    </div>
  );
}
