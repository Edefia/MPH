import { useState, useMemo } from 'react';
import { usePublicMenu } from '@/hooks/useMenu';
import './MenuShowcase.css';

export default function MenuShowcase() {
  const { data: menuData, isLoading } = usePublicMenu();
  const [activeCategory, setActiveCategory] = useState('All');

  // Categories derived from actual menu data
  const categories = useMemo(() => {
    if (!menuData) return ['All'];
    // Use names for tabs and state
    const names = menuData.map(section => section.category.name);
    return ['All', ...new Set(names)];
  }, [menuData]);

  // Items filtered by category
  const filteredItems = useMemo(() => {
    if (!menuData) return [];
    if (activeCategory === 'All') {
      return menuData.flatMap(section => section.items);
    }
    const section = menuData.find(s => s.category.name === activeCategory);
    return section ? section.items : [];
  }, [menuData, activeCategory]);

  if (isLoading) {
    return (
      <div className="section-padding text-center">
        <div className="loader mx-auto"></div>
        <p style={{ marginTop: '1rem', color: 'var(--color-gold)' }}>Loading our delicious menu...</p>
      </div>
    );
  }

  if (!menuData || menuData.length === 0) {
    return null;
  }

  return (
    <section className="section-padding showcase-section" id="menu">
      <div className="container-luxury">
        <div className="showcase-header">
          <p className="showcase-subtitle">ALWAYS FRESH</p>
          <h2 className="showcase-title">What's Cooking Today</h2>
          <p className="showcase-desc">
            We use the best local ingredients to bring you the flavors you love. 
            Check out what we have ready for you today.
          </p>
        </div>

        <div className="showcase-tabs">
          {categories.map(category => (
            <button
              key={category}
              className={`showcase-tab ${activeCategory === category ? 'active' : ''}`}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="showcase-list">
          {filteredItems.map((item, index) => (
            <div 
              key={item.id} 
              className="showcase-list-item fade-in"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="showcase-list-img">
                <img 
                  src={item.image || 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776303786/metro-plus/restaurant/assets/pz5mhfjcj3stjbnc0agf.jpg'} 
                  alt={item.name} 
                  loading="lazy" 
                />
              </div>
              <div className="showcase-list-content">
                <div className="showcase-list-header">
                  <h3 className="showcase-list-name">{item.name}</h3>
                  <div className="showcase-list-dots"></div>
                  <a href="#call-to-order" className="showcase-list-order">Order Now</a>
                </div>
                <p className="showcase-list-desc">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
