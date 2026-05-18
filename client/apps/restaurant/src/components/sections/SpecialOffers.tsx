import { Timer } from 'lucide-react';
import './SpecialOffers.css';

const OFFERS = [
  {
    id: 1,
    name: 'Weekend Feast',
    desc: 'Our famous smoky jollof rice served with extra wings and a chilled drink—perfect for your weekend treat.',
    image: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129131/metro-plus/restaurant/migrated/my2mjijdzv1amthdma5e.jpg'
  },
  {
    id: 2,
    name: 'Family Pack',
    desc: 'A big bowl of fufu with lots of meat and our special soup, made to share with the people you love.',
    image: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129130/metro-plus/restaurant/migrated/e8osbacy6bwfbnxumxgj.jpg'
  }
];

export default function SpecialOffers() {
  return (
    <section className="section-padding offers-section" id="offers">
      <div className="container-wide">
        <div className="offers-header">
          <p className="offers-subtitle">GREAT DEALS</p>
          <h2 className="offers-title">Weekend Specials</h2>
        </div>

        <div className="offers-grid">
          {OFFERS.map((offer, index) => (
            <div 
              key={offer.id} 
              className="offer-card fade-in"
              style={{ animationDelay: `${index * 0.2}s` }}
            >
              <div className="offer-image-wrapper">
                <img src={offer.image} alt={offer.name} loading="lazy" />
                <div className="offer-badge">
                  <Timer size={16} /> <span>Today's Deal</span>
                </div>
              </div>
              
              <div className="offer-content">
                <h3 className="offer-title">{offer.name}</h3>
                <p className="offer-desc">{offer.desc}</p>
                
                <div className="offer-price-row">
                  <div className="offer-prices">
                    <span className="offer-new-price">Special Combo</span>
                  </div>
                  <a href="#call-to-order" className="offer-order-btn">Grab Deal</a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
