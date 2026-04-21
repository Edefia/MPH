import { ThumbsUp, Clock, ShieldCheck, Heart } from 'lucide-react';
import './WhyChooseUs.css';

const FEATURES = [
  {
    id: 1,
    icon: <Heart size={32} />,
    title: 'Family Recipes',
    desc: 'We use the same recipes we use at home, so every meal tastes like it was made with love.'
  },
  {
    id: 2,
    icon: <ThumbsUp size={32} />,
    title: 'Fresh Ingredients',
    desc: 'We shop for the freshest local ingredients every day to make sure your food tastes great.'
  },
  {
    id: 3,
    icon: <Clock size={32} />,
    title: 'Fast Service',
    desc: 'We know you are hungry! We work fast to get your food to you as quickly as possible.'
  },
  {
    id: 4,
    icon: <ShieldCheck size={32} />,
    title: 'Clean Kitchen',
    desc: 'We keep our kitchen spotless and follow all safety rules to keep you and your family safe.'
  }
];

export default function WhyChooseUs() {
  return (
    <section className="section-padding values-section" id="why-choose-us">
      <div className="container-wide">
        <div className="values-header">
          <p className="values-subtitle">OUR COMMITMENT</p>
          <h2 className="values-title">Why Dine With Us</h2>
        </div>

        <div className="values-grid">
          {FEATURES.map((feature, index) => (
            <div 
              key={feature.id} 
              className="value-card fade-in"
              style={{ animationDelay: `${index * 0.15}s` }}
            >
              <div className="value-icon-wrapper">
                {feature.icon}
              </div>
              <h3 className="value-card-title">{feature.title}</h3>
              <p className="value-card-desc">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
