import './LandingFacilities.css';

const facilities = [
  { icon: '📡', title: 'High-Speed Wi-Fi', text: 'Stay connected with enterprise-grade internet throughout the entire hostel, designed for streaming, research, and remote work.' },
  { icon: '🛡️', title: '24/7 Security', text: 'CCTV surveillance, 24-hour onsite security personnel, and secure perimeter fencing for your complete peace of mind.' },
  { icon: '📺', title: 'Entertainment', text: 'Unwind in our resident lounge with premium DSTV, table tennis, and pool tables — the perfect study break.' },
  { icon: '🧹', title: 'Housekeeping', text: 'Regular professional cleaning services keeping your environment pristine so you can focus on what matters most.' },
  { icon: '🅿️', title: 'Parking', text: 'Secure on-site parking facilities available for residents, with controlled access for maximum vehicle safety.' },
  { icon: '🍽️', title: 'Metro Plus Kitchen', text: 'Premium on-site restaurant and fully stocked grocery store — quality dining and essentials at your doorstep.' },
];

export default function LandingFacilities() {
  return (
    <section className="landing-facilities" id="facilities" aria-label="Facilities">
      <div className="landing-facilities__inner">
        <p className="landing-facilities__label">WORLD-CLASS AMENITIES</p>
        <h2 className="landing-facilities__heading">Everything You Need, Nothing You Don't</h2>
        <p className="landing-facilities__desc">
          Thoughtfully curated facilities designed to elevate your living experience beyond the ordinary.
        </p>

        <div className="landing-facilities__grid">
          {facilities.map((f) => (
            <div key={f.title} className="facility-card">
              <span className="facility-card__icon">{f.icon}</span>
              <h3 className="facility-card__title">{f.title}</h3>
              <p className="facility-card__text">{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
