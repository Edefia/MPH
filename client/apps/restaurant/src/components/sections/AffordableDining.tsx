import './AffordableDining.css';

const BUDGET_ITEMS = [
  {
    id: 'fufu',
    name: 'Home-style Fufu',
    desc: 'Freshly made fufu served with your choice of soup.',
    image: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129156/metro-plus/restaurant/migrated/f36n0max9olbuweatzy0.jpg'
  },
  {
    id: 'waakye',
    name: 'The Perfect Waakye',
    desc: 'Authentic waakye with beef, shito, and all the sides you love.',
    image: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129157/metro-plus/restaurant/migrated/mho2lf9qottmk36do4jd.jpg'
  },
  {
    id: 'Special Jollof',
    name: 'Special Jollof',
    desc: 'Smoky Jollof rice served with your choice of protein.',
    image: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129151/metro-plus/restaurant/migrated/hlrzpuo8inv4feklenur.jpg'
  }
];

export default function AffordableDining() {
  return (
    <section className="section-padding affordable-section" id="accessible-elegance">
      <div className="container-wide">
        <div className="affordable-header">
          <p className="affordable-subtitle">QUALITY YOU CAN TRUST</p>
          <h2 className="affordable-title">Good Food for Everyone</h2>
          <p className="affordable-desc">
            We believe everyone deserves a great meal. Enjoy your favorite local dishes 
            made with fresh ingredients, served in a beautiful space that feels like home 
            but better—and all at a price that makes sense.
          </p>
        </div>

        <div className="affordable-grid">
          {BUDGET_ITEMS.map((item, index) => (
            <div 
              key={item.id} 
              className="affordable-card fade-in" 
              style={{ animationDelay: `${index * 0.2}s` }}
            >
              <div className="affordable-img-cover">
                <img src={item.image} alt={item.name} loading="lazy" />
              </div>
              <div className="affordable-card-content">
                <h3>{item.name}</h3>
                <p>{item.desc}</p>
                <a href="#call-to-order" className="affordable-book-link">
                  Order Now <span aria-hidden="true">&rarr;</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
