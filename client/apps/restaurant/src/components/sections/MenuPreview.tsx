import { useState } from 'react';
import { useFeaturedItems, usePublicMenu } from '@/hooks/useMenu';
import { useCart } from '@/hooks/useCart';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, ArrowRight } from 'lucide-react';
import ProductModal from '@/components/ui/ProductModal';
import type { PublicMenuItem } from '@/types/restaurant';
import './MenuPreview.css';

const MenuPreviewSkeleton = () => (
  <div className="menu-preview__grid">
    {[1, 2, 3].map(i => (
      <div key={i} className="preview-card preview-card--skeleton">
        <div className="preview-card__image-skeleton" />
        <div className="preview-card__body">
          <div className="preview-card__title-skeleton" />
          <div className="preview-card__desc-skeleton" />
          <div className="preview-card__btn-skeleton" />
        </div>
      </div>
    ))}
  </div>
);

export default function MenuPreview() {
  const { data: featuredItems, isLoading: loadingFeatured } = useFeaturedItems(6);
  const { data: publicMenu, isLoading: loadingPublic } = usePublicMenu();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [customizingItem, setCustomizingItem] = useState<PublicMenuItem | null>(null);

  const isLoading = loadingFeatured || loadingPublic;

  // Determine which items to show: Featured first, then fallback to first few items of the public menu
  let itemsToShow = featuredItems || [];
  
  if (!isLoading && itemsToShow.length === 0 && publicMenu && publicMenu.length > 0) {
    // Fallback: Take up to 6 items from across all categories
    itemsToShow = publicMenu.flatMap(section => section.items).slice(0, 6);
  }

  if (!isLoading && itemsToShow.length === 0) {
    return null;
  }

  const handleAddToCart = (item: PublicMenuItem) => {
    if ((item.variants && item.variants.length > 0) || (item.addons && item.addons.length > 0)) {
      setCustomizingItem(item);
    } else {
      addItem(item);
    }
  };

  return (
    <section className="menu-preview section-padding">
      <ProductModal 
        product={customizingItem} 
        onClose={() => setCustomizingItem(null)} 
      />
      <div className="container-luxury">
        <div className="menu-preview__header text-center">
          <p className="menu-preview__subtitle">FEATURED DELICACIES</p>
          <h2 className="menu-preview__title">From Our Kitchen to Your Table</h2>
          <div className="menu-preview__divider mx-auto" />
        </div>

        {isLoading ? (
          <MenuPreviewSkeleton />
        ) : (
          <div className="menu-preview__grid">
            {itemsToShow.map(item => (
              <div key={item.id} className="preview-card">
                <div className="preview-card__image-wrap" onClick={() => navigate('/menu')}>
                  {item.image ? (
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      className="preview-card__image" 
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776303786/metro-plus/restaurant/assets/pz5mhfjcj3stjbnc0agf.jpg';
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
                        handleAddToCart(item);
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
        )}

        <div className="menu-preview__action text-center">
          <button className="btn-luxury inline-flex" onClick={() => navigate('/menu')}>
            View Full Menu <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
