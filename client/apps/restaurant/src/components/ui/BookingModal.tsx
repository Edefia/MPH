import { useState } from 'react';
import { X, Calendar, Users, Clock, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import './BookingModal.css';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  venueName: string;
}

type Step = 'details' | 'contact' | 'success';

export default function BookingModal({ isOpen, onClose, venueName }: BookingModalProps) {
  const [step, setStep] = useState<Step>('details');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    date: '',
    time: '',
    guests: '2',
    specialRequests: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError(null);
  };

  const validateStep1 = () => {
    if (!formData.date || !formData.time || !formData.guests) {
      setError('Please fill in all the details for your visit.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/restaurant/public/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          guests: parseInt(formData.guests),
          venue: 'metro-plus-kitchen',
        }),
      });

      if (res.ok) {
        setStep('success');
      } else {
        const data = await res.json();
        setError(data.message || 'Something went wrong. Please try again.');
      }
    } catch {
      setError('Connection error. Please check your internet.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep('details');
    setError(null);
    setFormData({
      name: '', email: '', phone: '',
      date: '', time: '', guests: '2', specialRequests: '',
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="booking-overlay" role="dialog" aria-modal="true">
      <div className="booking-backdrop" onClick={handleClose} />
      <div className="booking-modal">
        <button className="booking-close" onClick={handleClose} aria-label="Close">
          <X size={24} />
        </button>

        {step !== 'success' && (
          <div className="booking-progress">
            <div className={`booking-progress__step ${step === 'details' ? 'active' : 'completed'}`}>
              <span className="step-num">{step === 'details' ? '1' : '✓'}</span>
              <span className="step-label">Occasion</span>
            </div>
            <div className={`booking-progress__line ${step === 'contact' ? 'active' : ''}`} />
            <div className={`booking-progress__step ${step === 'contact' ? 'active' : ''}`}>
              <span className="step-num">2</span>
              <span className="step-label">Details</span>
            </div>
          </div>
        )}

        {step === 'details' && (
          <div className="booking-step fade-in">
            <div className="booking-header">
              <p className="booking-header__subtitle">STEP 1 OF 2</p>
              <h2 className="booking-header__title">Plan Your Visit</h2>
              <p className="booking-header__desc">Select your preferred date and time at {venueName}.</p>
            </div>

            <div className="booking-form__grid">
              <div className="booking-form__field">
                <label className="booking-form__label"><Calendar size={14} /> Date</label>
                <input
                  name="date"
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  required
                  className="booking-form__input"
                  value={formData.date}
                  onChange={handleChange}
                />
              </div>

              <div className="booking-form__field">
                <label className="booking-form__label"><Clock size={14} /> Time</label>
                <select name="time" className="booking-form__input" value={formData.time} onChange={handleChange} required>
                  <option value="">Select Time</option>
                  {['12:00', '13:00', '14:00', '15:00', '18:00', '19:00', '20:00', '21:00', '22:00'].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="booking-form__field booking-form__field--full">
                <label className="booking-form__label"><Users size={14} /> Number of Guests</label>
                <select name="guests" className="booking-form__input" value={formData.guests} onChange={handleChange}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map(n => (
                    <option key={n} value={n}>{n} {n === 1 ? 'Guest' : 'Guests'}</option>
                  ))}
                </select>
              </div>
            </div>

            {error && <p className="booking-error">{error}</p>}

            <button className="booking-btn-next" onClick={() => validateStep1() && setStep('contact')}>
              Next Step <ArrowRight size={18} />
            </button>
          </div>
        )}

        {step === 'contact' && (
          <form className="booking-step fade-in" onSubmit={handleSubmit}>
            <div className="booking-header">
              <p className="booking-header__subtitle">STEP 2 OF 2</p>
              <h2 className="booking-header__title">Contact Information</h2>
              <p className="booking-header__desc">Almost there! We'll use these details to confirm your table.</p>
            </div>

            <div className="booking-form__grid">
              <div className="booking-form__field">
                <label className="booking-form__label">Full Name</label>
                <input
                  name="name"
                  type="text"
                  required
                  className="booking-form__input"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="John Doe"
                />
              </div>

              <div className="booking-form__field">
                <label className="booking-form__label">Email Address</label>
                <input
                  name="email"
                  type="email"
                  required
                  className="booking-form__input"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="john@example.com"
                />
              </div>

              <div className="booking-form__field booking-form__field--full">
                <label className="booking-form__label">Phone Number</label>
                <input
                  name="phone"
                  type="tel"
                  required
                  className="booking-form__input"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+233..."
                />
              </div>

              <div className="booking-form__field booking-form__field--full">
                <label className="booking-form__label">Special Requests (Optional)</label>
                <textarea
                  name="specialRequests"
                  className="booking-form__textarea"
                  value={formData.specialRequests}
                  onChange={handleChange}
                  placeholder="Allergies, birthday, window seat..."
                  rows={2}
                />
              </div>
            </div>

            {error && <p className="booking-error">{error}</p>}

            <div className="booking-actions">
              <button type="button" className="booking-btn-back" onClick={() => setStep('details')}>
                <ArrowLeft size={18} /> Back
              </button>
              <button type="submit" className="booking-btn-submit" disabled={loading}>
                {loading ? 'Processing...' : 'Confirm Reservation'}
              </button>
            </div>
          </form>
        )}

        {step === 'success' && (
          <div className="booking-success fade-in">
            <div className="booking-success__icon">
              <CheckCircle2 size={64} strokeWidth={1} />
            </div>
            <h2 className="booking-success__title">Request Received</h2>
            <p className="booking-success__text">
              We've received your request for <strong>{formData.guests} guests</strong> on <strong>{formData.date}</strong> at <strong>{formData.time}</strong>.
              <br /><br />
              Please check your phone and email for your confirmation details. We look forward to seeing you!
            </p>
            <button className="booking-success__btn" onClick={handleClose}>
              Return to Site
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
