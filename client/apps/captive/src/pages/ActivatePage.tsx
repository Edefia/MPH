import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { captiveApi } from '../api/captive';

export default function ActivatePage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleActivate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!code.trim()) {
      setError('Please enter your voucher code.');
      return;
    }
    if (!phone.trim()) {
      setError('Please enter your phone number.');
      return;
    }

    setLoading(true);
    try {
      const res = await captiveApi.activateVoucher({
        code: code.trim().toUpperCase(),
        phone: phone.trim(),
      });
      setSuccess(
        `Voucher activated!\n` +
        `Plan: ${res.data?.subscription.plan}\n` +
        `Valid for: ${res.data?.subscription.durationText}\n\n` +
        `You can now log in to connect.`
      );
    } catch (err: any) {
      setError(err.message || 'Activation failed. Please try again.');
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

        <h2 className="page-title">Activate Voucher</h2>
        <p className="page-subtitle">Link your voucher to your phone number</p>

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

        {!success ? (
          <form onSubmit={handleActivate}>
            <div className="form-group">
              <label className="form-label" htmlFor="voucher-code">Voucher Code</label>
              <input
                id="voucher-code"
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

            <div className="form-group">
              <label className="form-label" htmlFor="activate-phone">Phone Number</label>
              <input
                id="activate-phone"
                className="form-input"
                type="tel"
                placeholder="0XX XXX XXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={loading}
                autoComplete="tel"
              />
            </div>

            <button type="submit" className="btn btn--success" disabled={loading}>
              {loading ? (
                <>
                  <span className="btn__spinner" />
                  Activating...
                </>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20,6 9,17 4,12" />
                  </svg>
                  Activate Voucher
                </>
              )}
            </button>
          </form>
        ) : (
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
