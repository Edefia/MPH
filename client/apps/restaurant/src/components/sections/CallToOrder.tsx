import { Phone, MapPin, Clock } from 'lucide-react';
import { VENUE_INFO } from '../../constants/venueInfo';
import './CallToOrder.css';

export default function CallToOrder() {
  const phoneNumber = VENUE_INFO.contact.phone;

  return (
    <section className="section-padding cta-section" id="call-to-order" aria-labelledby="cta-heading">
      <div className="container-luxury cta-container">
        <div className="cta-content">
          <h2 className="cta-heading" id="cta-heading">Ready to Order?</h2>
          <p className="cta-desc">
            Experience the taste of home. Call us now to place your order for pickup or delivery.
          </p>

          <a href={`tel:${phoneNumber.replace(/[^0-9+]/g, '')}`} className="cta-number-btn" aria-label={`Call us at ${phoneNumber}`}>
            <div className="cta-phone-icon">
              <Phone size={28} />
            </div>
            <div className="cta-number-text">
              <span>Call to Order</span>
              <strong>{phoneNumber}</strong>
            </div>
          </a>

          <div className="cta-info-grid">
            <div className="cta-info-item">
              <Clock size={18} />
              <span>{VENUE_INFO.hours}</span>
            </div>
            <div className="cta-info-item">
              <MapPin size={18} />
              <span>UCC, Amamoma, Metro Plus Hostel</span>
            </div>
          </div>
        </div>

        <div className="cta-image-wrapper">
          <img
            src="https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129152/metro-plus/restaurant/migrated/bcf1igu4oamuklarugo1.jpg"
            alt="Delicious meal being prepared"
            className="cta-image"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}
