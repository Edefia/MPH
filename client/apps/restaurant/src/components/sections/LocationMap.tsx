import { MapPin, Clock, Phone, Mail, Navigation } from 'lucide-react';
import { VENUE_INFO } from '@/constants/venueInfo';
import './LocationMap.css';

export default function LocationMap() {
  const mapQuery = encodeURIComponent("Metro Plus Hostel, Amamoma, UCC, Cape Coast, Ghana");
  const embedUrl = `https://maps.google.com/maps?q=${mapQuery}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  return (
    <section className="section-padding location-section" id="location">
      <div className="container-wide">
        <div className="location-grid">
          
          <div className="location-info-card">
            <span className="location-subtitle">FIND US</span>
            <h2 className="location-title">Our Location</h2>
            <p className="location-desc">
              Come visit us or order online! We are located in a vibrant student and residential hub at UCC, Amamoma, right inside the Metro Plus Hostel.
            </p>

            <div className="location-details">
              <div className="location-item">
                <div className="location-icon-wrapper">
                  <MapPin size={20} />
                </div>
                <div className="location-text">
                  <h3>Address</h3>
                  <p>Metro Plus Hostel (Old Casa Deropa Building)</p>
                  <p>Amamoma, UCC, Cape Coast, Ghana</p>
                </div>
              </div>

              <div className="location-item">
                <div className="location-icon-wrapper">
                  <Clock size={20} />
                </div>
                <div className="location-text">
                  <h3>Opening Hours</h3>
                  <p>{VENUE_INFO.hours}</p>
                </div>
              </div>

              <div className="location-item">
                <div className="location-icon-wrapper">
                  <Phone size={20} />
                </div>
                <div className="location-text">
                  <h3>Call / WhatsApp</h3>
                  <p>
                    <a href={`tel:${VENUE_INFO.contact.phone}`} className="location-link">
                      {VENUE_INFO.contact.phone}
                    </a>
                  </p>
                </div>
              </div>

              <div className="location-item">
                <div className="location-icon-wrapper">
                  <Mail size={20} />
                </div>
                <div className="location-text">
                  <h3>Email</h3>
                  <p>
                    <a href={`mailto:${VENUE_INFO.contact.email}`} className="location-link">
                      {VENUE_INFO.contact.email}
                    </a>
                  </p>
                </div>
              </div>
            </div>

            <a 
              href="https://maps.google.com/?q=Metro+Plus+Hostel,+Amamoma,+UCC" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="directions-btn"
            >
              <Navigation size={16} /> Get Directions
            </a>
          </div>

          <div className="location-map-card">
            <div className="map-frame-wrapper">
              <iframe
                title="Metro Kitchen Location Map"
                src={embedUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="map-iframe"
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
