import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Clock, Phone, Navigation, Share2, Truck, ChevronDown, ChevronUp } from 'lucide-react';
import { useRestaurantStatus } from '@/hooks/useRestaurantStatus';
import api from '@/lib/api';
import './LocationMap.css';

interface LocationData {
  location: {
    address: string;
    city: string;
    region: string;
    country: string;
    coordinates: { latitude: number; longitude: number };
    googleMapsUrl: string;
    googleMapsEmbedUrl: string;
    whatThreeWordsAddress: string;
    landmarks: string[];
    phone: string;
    whatsappNumber: string;
    websiteUrl: string;
  };
  branches: {
    _id: string;
    name: string;
    address: string;
    city: string;
    coordinates: { latitude: number; longitude: number };
    googleMapsUrl: string;
    phone: string;
    isOpen: boolean;
    operatingHoursSummary: string;
  }[];
  deliveryZone: {
    radiusKm: number;
    description: string;
    coveredAreas: string[];
  };
}

interface WeeklyScheduleDay {
  day: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

export default function LocationMap() {
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [showWeek, setShowWeek] = useState(false);
  const { isOpen, operatingStatus, openingMessage, closingMessage, fullData } = useRestaurantStatus();

  const { data: locationData } = useQuery<LocationData>({
    queryKey: ['locationData'],
    queryFn: async () => {
      const res = await api.get('/location');
      return res.data.data;
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: weekData } = useQuery<{ weeklySchedule: WeeklyScheduleDay[] }>({
    queryKey: ['operatingHoursWeek'],
    queryFn: async () => {
      const res = await api.get('/operating-hours/week');
      return res.data.data;
    },
    staleTime: 5 * 60 * 1000,
  });

  // Intersection Observer for scroll animation
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const loc = locationData?.location;
  const branches = locationData?.branches ?? [];
  const delivery = locationData?.deliveryZone;

  // Fallback embed URL if admin hasn't configured one
  const mapQuery = encodeURIComponent("Metro Plus Hostel, Amamoma, UCC, Cape Coast, Ghana");
  const defaultEmbed = `https://maps.google.com/maps?q=${mapQuery}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  const embedUrl = loc?.googleMapsEmbedUrl || defaultEmbed;

  const directionsUrl = loc?.coordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${loc.coordinates.latitude},${loc.coordinates.longitude}`
    : 'https://www.google.com/maps/dir/?api=1&destination=Metro+Plus+Hostel,+Amamoma,+UCC';

  const handleWhatsAppShare = () => {
    const name = 'METRO Kitchen';
    const address = loc ? `${loc.address}, ${loc.city}, ${loc.region}` : 'Metro Plus Hostel, Amamoma, UCC, Cape Coast';
    const mapsLink = loc?.googleMapsUrl || directionsUrl;
    const website = loc?.websiteUrl || window.location.origin;
    const msg = encodeURIComponent(`Hey! Check out ${name} 🍽️\nOrder food online: ${website}\nOr visit us at: ${address}\nGet directions: ${mapsLink}`);
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const phoneNumber = loc?.phone || '+233242771588';

  const statusColor = operatingStatus === 'open' ? '#16a34a' : operatingStatus === 'paused' ? '#f97316' : operatingStatus === 'opening_soon' ? '#eab308' : '#dc2626';
  const statusLabel = operatingStatus === 'open' ? 'Open Now' : operatingStatus === 'paused' ? 'Temporarily Paused' : operatingStatus === 'opening_soon' ? 'Opening Soon' : 'Closed';

  return (
    <section ref={sectionRef} className={`section-padding location-section ${visible ? 'loc-visible' : ''}`} id="location">
      <div className="container-wide">
        <div className="location-grid">

          {/* LEFT — Map */}
          <div className={`location-map-card ${visible ? 'loc-animate-map' : ''}`}>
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
            {delivery && delivery.radiusKm > 0 && (
              <div className="map-delivery-chip">
                <Truck size={14} /> Delivering within {delivery.radiusKm}km
              </div>
            )}
          </div>

          {/* RIGHT — Info */}
          <div className={`location-info-card ${visible ? 'loc-animate-info' : ''}`}>
            <span className="location-subtitle">FIND US</span>
            <h2 className="location-title">Our Location</h2>
            <div className="location-divider" />

            {/* Address */}
            <div className="location-details">
              <div className="location-item">
                <div className="location-icon-wrapper"><MapPin size={20} /></div>
                <div className="location-text">
                  <h3>Address</h3>
                  <p>{loc?.address || 'Metro Plus Hostel (Old Casa Deropa Building)'}</p>
                  <p>{loc ? `${loc.city}, ${loc.region}` : 'Amamoma, UCC, Cape Coast, Ghana'}</p>
                  {loc?.whatThreeWordsAddress && (
                    <a href={`https://what3words.com/${loc.whatThreeWordsAddress.replace('///', '')}`} target="_blank" rel="noopener noreferrer" className="w3w-link">
                      ///{loc.whatThreeWordsAddress.replace('///', '')}
                    </a>
                  )}
                </div>
              </div>

              {/* Operating Hours Widget */}
              <div className="location-item">
                <div className="location-icon-wrapper"><Clock size={20} /></div>
                <div className="location-text">
                  <h3>Today's Hours</h3>
                  <div className="hours-status-row">
                    <span className="hours-status-badge" style={{ background: statusColor }}>{statusLabel}</span>
                  </div>
                  {fullData?.todaySchedule && (
                    <p style={{ marginTop: 4 }}>
                      {fullData.todaySchedule.isOpen
                        ? `${fullData.todaySchedule.openTime || '08:00'} – ${fullData.todaySchedule.closeTime || '22:00'}`
                        : 'Closed today'}
                    </p>
                  )}
                  {closingMessage && <p className="hours-sub">{closingMessage}</p>}
                  {!isOpen && openingMessage && <p className="hours-sub">{openingMessage}</p>}

                  <button className="week-toggle" onClick={() => setShowWeek(!showWeek)}>
                    View full week hours {showWeek ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  {showWeek && weekData?.weeklySchedule && (
                    <div className="week-schedule">
                      {weekData.weeklySchedule.map((day) => (
                        <div key={day.day} className="week-day-row">
                          <span className="week-day-name">{day.day}</span>
                          <span className="week-day-hours">
                            {day.isOpen ? `${day.openTime} – ${day.closeTime}` : 'Closed'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Phone */}
              <div className="location-item">
                <div className="location-icon-wrapper"><Phone size={20} /></div>
                <div className="location-text">
                  <h3>Call / WhatsApp</h3>
                  <p><a href={`tel:${phoneNumber}`} className="location-link">{phoneNumber}</a></p>
                </div>
              </div>
            </div>

            {/* Landmarks */}
            {loc?.landmarks && loc.landmarks.length > 0 && (
              <div className="landmarks-section">
                <h4 className="landmarks-heading">Find us near</h4>
                <div className="landmarks-pills">
                  {loc.landmarks.map((lm, idx) => (
                    <span key={idx} className="landmark-pill" style={{ animationDelay: `${idx * 0.1}s` }}>
                      <MapPin size={12} /> {lm}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Delivery Zone */}
            {delivery && delivery.description && (
              <div className="delivery-zone-card">
                <div className="delivery-zone-header">
                  <Truck size={18} /> Delivery Zone
                </div>
                <p className="delivery-zone-desc">{delivery.description}</p>
                {delivery.coveredAreas && delivery.coveredAreas.length > 0 && (
                  <div className="delivery-areas-pills">
                    {delivery.coveredAreas.map((area, idx) => (
                      <span key={idx} className="delivery-area-pill">{area}</span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="location-actions">
              <div className="location-actions-main">
                <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="directions-btn loc-btn-primary">
                  <Navigation size={16} /> Get Directions
                </a>
                <button onClick={handleWhatsAppShare} className="directions-btn loc-btn-secondary">
                  <Share2 size={16} /> Share Location
                </button>
              </div>
              <a href={`tel:${phoneNumber}`} className="directions-btn loc-btn-ghost">
                <Phone size={16} /> {phoneNumber}
              </a>
            </div>
          </div>
        </div>

        {/* Branches */}
        {branches.length > 0 && (
          <div className="branches-section">
            <h3 className="branches-title">Our Locations</h3>
            <div className="branches-grid">
              {branches.map((b) => (
                <div key={b._id} className="branch-card">
                  <div className="branch-header">
                    <h4>{b.name}</h4>
                    <span className={`branch-status ${b.isOpen ? 'open' : 'closed'}`}>
                      {b.isOpen ? 'Open' : 'Closed'}
                    </span>
                  </div>
                  <p className="branch-address">{b.address}, {b.city}</p>
                  {b.operatingHoursSummary && <p className="branch-hours">{b.operatingHoursSummary}</p>}
                  <a
                    href={b.googleMapsUrl || `https://www.google.com/maps/dir/?api=1&destination=${b.coordinates.latitude},${b.coordinates.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="branch-directions"
                  >
                    <Navigation size={14} /> Get Directions
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
