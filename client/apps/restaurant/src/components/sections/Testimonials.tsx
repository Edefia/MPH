import { Star } from 'lucide-react';
import './Testimonials.css';

const REVIEWS = [
  {
    id: 1,
    name: 'Kwame Mensah',
    role: 'Regular Guest',
    rating: 5,
    text: 'Hands down the best Waakye I have ever had. The shito is just right, and they give you a lot of food. It really tastes like home.',
  },
  {
    id: 2,
    name: 'Ama Serwaa',
    role: 'Student',
    rating: 5,
    text: 'I love that I can get a good meal here without spending too much. The Fufu is always fresh and the light soup is amazing. Highly recommended!',
  },
  {
    id: 3,
    name: 'Daniel Osei',
    role: 'Local Neighbor',
    rating: 5,
    text: 'The place looks great but the prices are very fair. The Banku and Tilapia is what I always get on Saturdays. The staff are also very friendly.',
  }
];

export default function Testimonials() {
  return (
    <section className="section-padding reviews-section" id="testimonials">
      <div className="container-wide">
        <div className="reviews-header">
          <p className="reviews-subtitle">FROM OUR GUESTS</p>
          <h2 className="reviews-title">What People Say</h2>
        </div>

        <div className="reviews-grid">
          {REVIEWS.map((review, index) => (
            <div 
              key={review.id} 
              className="review-card fade-in"
              style={{ animationDelay: `${index * 0.2}s` }}
            >
              <div className="review-stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={18} fill={i < review.rating ? "var(--color-gold)" : "transparent"} color="var(--color-gold)" />
                ))}
              </div>
              <p className="review-text">"{review.text}"</p>
              <div className="review-author">
                <div className="review-avatar">
                  {review.name.charAt(0)}
                </div>
                <div className="review-meta">
                  <h4>{review.name}</h4>
                  <span>{review.role}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
