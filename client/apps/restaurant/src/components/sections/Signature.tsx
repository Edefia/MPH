import { Phone, Mail } from 'lucide-react';
import LazyImage from '@/components/ui/LazyImage';
import './Signature.css';

interface SignatureProps {
  image: string;
  cuisine: string;
  experience: string;
  specialty: string;
  hours: string;
  phone: string;
  email: string;
}

export default function Signature({
  image,
  cuisine,
  experience,
  specialty,
  hours,
  phone,
  email
}: SignatureProps) {
  return (
    <section className="signature section-padding" aria-label="Restaurant details">
      <div className="container-luxury">
        <div className="signature__grid">
          {/* Image */}
          <div className="signature__image-wrap">
            <LazyImage
              src={image}
              alt="Signature dining experience"
              className="signature__image"
              wrapClassName="signature__lazy-wrap"
            />
          </div>

          {/* Info Panel */}
          <div className="signature__info">
            <p className="signature__subtitle">WHY YOU'LL LOVE US</p>
            <h2 className="signature__title">Made with Care</h2>
            <div className="signature__divider" />
            <p className="signature__description">
              At Metro Kitchen, we're proud of our roots. We take the time to prepare 
              our food properly, just like your grandmother would. From the spice in 
              our waakye to the richness of our soups, you can taste the difference 
              when food is made with passion.
            </p>

            <div className="signature__meta">
              <div className="signature__meta-row">
                <span className="signature__meta-label">Cuisine</span>
                <span className="signature__meta-value">{cuisine}</span>
              </div>
              <div className="signature__meta-row">
                <span className="signature__meta-label">Experience</span>
                <span className="signature__meta-value">{experience}</span>
              </div>
              <div className="signature__meta-row">
                <span className="signature__meta-label">Specialty</span>
                <span className="signature__meta-value">{specialty}</span>
              </div>
              <div className="signature__meta-row">
                <span className="signature__meta-label">Serving</span>
                <span className="signature__meta-value">{hours}</span>
              </div>
            </div>

            <div className="signature__contact">
              <a href={`tel:${phone}`} className="signature__contact-link">
                <Phone size={14} />
                <span>{phone}</span>
              </a>
              <a href={`mailto:${email}`} className="signature__contact-link">
                <Mail size={14} />
                <span>{email}</span>
              </a>
            </div>

            <div className="signature__actions">
              <a
                href="#call-to-order"
                className="signature__cta signature__cta--primary"
              >
                Order Now
              </a>
              <a href="/menu" className="signature__cta signature__cta--secondary">
                View Menu →
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
