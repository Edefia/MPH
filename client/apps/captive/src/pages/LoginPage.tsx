import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { captiveApi } from '../api/captive';
import { useOmadaParams } from '../hooks/useOmadaParams';

export default function LoginPage() {
  const navigate = useNavigate();
  const omada = useOmadaParams();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!phone.trim() || !code.trim()) {
      setError('Please enter your phone number and voucher code.');
      return;
    }

    setLoading(true);
    try {
      const res = await captiveApi.login({
        phone: phone.trim(),
        code: code.trim().toUpperCase(),
        clientMac: omada.clientMac,
        apMac: omada.apMac,
        ssidName: omada.ssidName,
      });

      // Navigate to success page with session data
      navigate('/success', {
        state: {
          session: res.data?.session,
          subscription: res.data?.subscription,
          redirectUrl: omada.redirectUrl,
        },
      });
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="glass-card">
        {/* Logo */}
        <div className="logo-section">
          <div className="logo-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.55a11 11 0 0 1 14.08 0" />
              <path d="M1.42 9a16 16 0 0 1 21.16 0" />
              <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
              <circle cx="12" cy="20" r="1" />
            </svg>
          </div>
          <h1 className="logo-title">Metro WiFi</h1>
          <span className="logo-tagline">High-Speed Internet</span>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert alert--error">
            <span className="alert__icon">⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label" htmlFor="phone">Phone Number</label>
            <input
              id="phone"
              className="form-input"
              type="tel"
              placeholder="0XX XXX XXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={loading}
              autoComplete="tel"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="code">Voucher Code</label>
            <input
              id="code"
              className="form-input form-input--code"
              type="text"
              placeholder="MPH-XXXXXXXX"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              disabled={loading}
              maxLength={12}
              autoComplete="off"
            />
          </div>

          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? (
              <>
                <span className="btn__spinner" />
                Connecting...
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                  <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                  <circle cx="12" cy="20" r="1" />
                </svg>
                Connect to WiFi
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="divider">
          <div className="divider__line" />
          <span className="divider__text">or</span>
          <div className="divider__line" />
        </div>

        {/* Action Links */}
        <div className="link-buttons">
          <button
            className="btn btn--secondary"
            onClick={() => navigate('/buy' + window.location.search)}
          >
            Buy Package
          </button>
          <button
            className="btn btn--secondary"
            onClick={() => navigate('/activate' + window.location.search)}
          >
            Activate Voucher
          </button>
        </div>

        {/* Support */}
        <div className="support-section">
          <p className="support-text">Need help connecting?</p>
          <a href="tel:+233000000000" className="support-link">
            Contact Support
          </a>
        </div>
      </div>
    </div>
  );
}
