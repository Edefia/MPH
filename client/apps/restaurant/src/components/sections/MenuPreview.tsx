import { useFeaturedItems } from '@/hooks/useMenu';
import { useCart } from '@/hooks/useCart';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, ArrowRight } from 'lucide-react';
import './MenuPreview.css';

export default function MenuPreview() {
  const { data: featuredItems, isLoading } = useFeaturedItems(6);
  const { addItem } = useCart();
  const navigate = useNavigate();

  if (isLoading || !featuredItems || featuredItems.length === 0) {
    return null;
  }

  return (
    <section className="menu-preview section-padding">
      <div className="container-luxury">
        <div className="menu-preview__header text-center">
          <p className="menu-preview__subtitle">FEATURED DELICACIES</p>
          <h2 className="menu-preview__title">From Our Kitchen to Your Table</h2>
          <div className="menu-preview__divider mx-auto" />
        </div>

        <div className="menu-preview__grid">
          {featuredItems.map(item => (
            <div key={item.id} className="preview-card">
              <div className="preview-card__image-wrap" onClick={() => navigate('/menu')}>
                {item.image ? (
                  <img 
                    src={item.image} 
                    alt={item.name} 
                    className="preview-card__image" 
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776303786/metro-plus/restaurant/assets/pz5mhfjcj3stjbnc0agf.jpg'; // Fallback to dining image
                    }}
                  />
                ) : (
                  <div className="preview-card__image-placeholder" />
                )}
                <div className="preview-card__overlay">
                  <span className="preview-card__view-text">View Details</span>
                </div>
                {item.isPopular && <span className="preview-card__badge">Chef's Choice</span>}
              </div>
              <div className="preview-card__body">
                <div className="preview-card__top">
                  <h3 className="preview-card__name">{item.name}</h3>
                  <span className="preview-card__price">GHS {item.effectivePrice.toFixed(2)}</span>
                </div>
                {item.description && (
                  <p className="preview-card__desc">{item.description}</p>
                )}
                <div className="preview-card__footer">
                   <button 
                    className="preview-card__add-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      addItem(item);
                    }}
                   >
                    <ShoppingCart size={16} />
                    <span>Order Now</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="menu-preview__action text-center">
          <button className="btn-luxury inline-flex" onClick={() => navigate('/menu')}>
            View Full Menu <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
