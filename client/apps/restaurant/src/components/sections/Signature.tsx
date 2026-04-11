import { Phone, Globe } from 'lucide-react';
import './Signature.css';

interface SignatureProps {
  image: string;
  cuisine: string;
  style: string;
  dressCode: string;
  hours: string;
  phone: string;
  email: string;
  onBookClick: () => void;
}

export default function Signature({
  image,
  cuisine,
  style,
  dressCode,
  hours,
  phone,
  email,
  onBookClick,
}: SignatureProps) {
  return (
    <section className="signature section-padding" aria-label="Restaurant details">
      <div className="container-luxury">
        <div className="signature__grid">
          {/* Image */}
          <div className="signature__image-wrap">
            <img
              src={image}
              alt="Signature dining experience"
              className="signature__image"
              loading="lazy"
            />
          </div>

          {/* Info Panel */}
          <div className="signature__info">
            <div className="signature__meta">
              <div className="signature__meta-row">
                <span className="signature__meta-label">Cuisine</span>
                <span className="signature__meta-value">{cuisine}</span>
              </div>
              <div className="signature__meta-row">
                <span className="signature__meta-label">Style</span>
                <span className="signature__meta-value">{style}</span>
              </div>
              <div className="signature__meta-row">
                <span className="signature__meta-label">Dress code</span>
                <span className="signature__meta-value">{dressCode}</span>
              </div>
              <div className="signature__meta-row">
                <span className="signature__meta-label">All-day dining</span>
                <span className="signature__meta-value">{hours}</span>
              </div>
            </div>

            <div className="signature__contact">
              <a href={`tel:${phone}`} className="signature__contact-link">
                <Phone size={14} />
                <span>{phone}</span>
              </a>
              <a href={`mailto:${email}`} className="signature__contact-link">
                <Globe size={14} />
                <span>{email}</span>
              </a>
            </div>

            <div className="signature__actions">
              <button
                className="signature__cta signature__cta--primary"
                onClick={onBookClick}
              >
                Reserve a Table
              </button>
              <a href="#menu" className="signature__cta signature__cta--secondary">
                Get Directions →
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
