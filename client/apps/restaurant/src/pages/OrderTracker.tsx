import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SEO, { BREADCRUMB_SCHEMA } from '@/components/seo/SEO';
import './OrderTracker.css';

export default function OrderTracker() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const navigate = useNavigate();

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber || !phone) return;
    navigate(`/order/track?number=${encodeURIComponent(orderNumber.trim())}&phone=${encodeURIComponent(phone.trim())}`);
  };

  return (
    <>
      <SEO
        title="Track Your Order"
        description="Track your Metro Kitchen food order in real-time. Enter your order number and phone to see live status updates."
        canonical="/track"
        keywords="track order Metro Kitchen, order status, food delivery tracking UCC, Metro Kitchen order"
        jsonLd={BREADCRUMB_SCHEMA([{ name: 'Home', url: '/' }, { name: 'Track Order', url: '/track' }])}
      />
      <Navbar onBookClick={() => navigate('/menu')} />

      <main className="tracker-page">
        <div className="tracker-page__inner container-luxury">
          <div className="tracker-card">
            <h1 className="tracker-card__title">Track Your Order</h1>
            <p className="tracker-card__desc">
              Enter your order number and phone number to see real-time updates on your order.
            </p>

            <form onSubmit={handleTrack} className="tracker-form">
              <div className="tracker-field">
                <label htmlFor="orderNum">Order Number</label>
                <input
                  id="orderNum"
                  type="text"
                  value={orderNumber}
                  onChange={e => setOrderNumber(e.target.value)}
                  placeholder="e.g. ORD-B2F4"
                  required
                />
              </div>

              <div className="tracker-field">
                <label htmlFor="phoneNum">Phone Number</label>
                <input
                  id="phoneNum"
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="e.g. 0241234567"
                  required
                />
              </div>

              <button type="submit" className="tracker-btn" disabled={!orderNumber || !phone}>
                Track Order
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
