import { useState, useRef, useEffect } from 'react';
import { usePublicMenu } from '@/hooks/useMenu';
import { useCart } from '@/hooks/useCart';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import LazyImage from '@/components/ui/LazyImage';
import SEO, { MENU_PAGE_SCHEMA, BREADCRUMB_SCHEMA } from '@/components/seo/SEO';
import { Check, Plus, Store, Star } from 'lucide-react';
import type { PublicMenuItem } from '@/types/restaurant';
import { useRestaurantStatus } from '@/hooks/useRestaurantStatus';
import { Link } from 'react-router-dom';
import './MenuPage.css';

const SPICE_ICONS = ['', '🌶️', '🌶️🌶️', '🌶️🌶️🌶️', '🌶️🌶️🌶️🌶️', '🌶️🌶️🌶️🌶️🌶️'];

export default function MenuPage() {
  const { data: menu, isLoading } = usePublicMenu();
  const { addItem, totalItems, openCart } = useCart();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selections, setSelections] = useState<Record<string, { variant?: { name: string; price: number }; addons: { name: string; price: number }[] }>>({});
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const navRef = useRef<HTMLDivElement>(null);

  const { isOpen: isRestaurantOpen } = useRestaurantStatus();

  // Initialize variant selections when menu data arrives
  useEffect(() => {
    if (menu) {
      const initial: typeof selections = {};
      menu.forEach(cat => {
        cat.items.forEach(item => {
          if (item.variants && item.variants.length > 0) {
            initial[item.id] = { addons: [] };
          } else {
            initial[item.id] = { addons: [] };
          }
        });
      });
      setSelections(prev => ({ ...initial, ...prev }));
    }
  }, [menu]);

  // Set first category as active on load
  useEffect(() => {
    if (menu && menu.length > 0 && !activeCategory) {
      setActiveCategory(menu[0].category.id);
    }
  }, [menu, activeCategory]);

  // Scroll to category section
  const scrollToCategory = (catId: string) => {
    setActiveCategory(catId);
    const el = sectionRefs.current[catId];
    if (el) {
      const offset = 160;
      const y = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  // Intersection observer to update active category on scroll
  useEffect(() => {
    if (!menu) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setActiveCategory(entry.target.getAttribute('data-cat-id') || null);
          }
        });
      },
      { rootMargin: '-200px 0px -60% 0px' }
    );

    Object.values(sectionRefs.current).forEach(el => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [menu]);

  // Filter items by search
  const filteredMenu = menu?.map(section => ({
    ...section,
    items: section.items.filter(item =>
      !search || item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.description.toLowerCase().includes(search.toLowerCase()) ||
      item.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))
    ),
  })).filter(section => section.items.length > 0);

  const toggleSelection = (itemId: string, type: 'variant' | 'addon', option: { name: string; price: number }) => {
    setSelections(prev => {
      const current = prev[itemId] || { addons: [] };
      if (type === 'variant') {
        const isSame = current.variant?.name === option.name;
        return { ...prev, [itemId]: { ...current, variant: isSame ? undefined : option } };
      } else {
        const alreadySelected = current.addons.find(a => a.name === option.name);
        const newAddons = alreadySelected
          ? current.addons.filter(a => a.name !== option.name)
          : [...current.addons, option];
        return { ...prev, [itemId]: { ...current, addons: newAddons } };
      }
    });
  };

  const getItemPrice = (item: PublicMenuItem) => {
    const selection = selections[item.id];
    let price = selection?.variant?.price ?? item.effectivePrice;
    if (selection?.addons) {
      price += selection.addons.reduce((sum, a) => sum + a.price, 0);
    }
    return price;
  };

  const handleAddToCart = (item: PublicMenuItem) => {
    if (!isRestaurantOpen) return;
    const selection = selections[item.id];
    const variant = selection?.variant;
    const addons = selection?.addons || [];
    addItem(item, variant, addons);
  };

  if (isLoading) {
    return (
      <div className="menu-loading">
        <div className="menu-loading__spinner" />
        <p>Loading our menu...</p>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Menu — Ghanaian Dishes & Prices"
        description="Browse Metro Kitchen's full menu — Smoky Jollof Rice, Waakye, Fufu, Banku & Tilapia, and more. View prices, customize your order, and order online for delivery or pickup at UCC Amamoma."
        canonical="/menu"
        keywords="Metro Kitchen menu, Ghanaian food menu, Jollof rice price, Waakye price, UCC food menu, Amamoma restaurant menu, order food UCC, affordable Ghanaian food"
        jsonLd={[MENU_PAGE_SCHEMA, BREADCRUMB_SCHEMA([{ name: 'Home', url: '/' }, { name: 'Menu', url: '/menu' }])]}
      />
      <Navbar onBookClick={openCart} />

      <main className="menu-page">
        {/* Hero Banner */}
        <section className="menu-hero">
          <div className="menu-hero__overlay" />
          <div className="menu-hero__content">
            <p className="menu-hero__subtitle">METRO KITCHEN</p>
            <h1 className="menu-hero__title">Our Menu</h1>
            <p className="menu-hero__tagline">
              Discover the finest Ghanaian delicacies, crafted with love and the freshest local ingredients.
            </p>
          </div>
        </section>

        {!isRestaurantOpen && (
          <div className="container-wide" style={{ marginTop: '24px' }}>
            <div style={{ background: 'var(--bg-error, #fef2f2)', color: 'var(--text-error, #dc2626)', padding: '16px 24px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px', border: '1px solid #f87171' }}>
              <Store size={24} />
              <div>
                <strong style={{ display: 'block', fontSize: '1.1rem', marginBottom: '4px' }}>Currently Closed</strong>
                <p style={{ margin: 0 }}>Metro Kitchen is not accepting orders right now. You can browse our menu, but ordering is temporarily disabled.</p>
              </div>
            </div>
          </div>
        )}

        {/* Search & Category Nav */}
        <div className="menu-nav" ref={navRef}>
          <div className="menu-nav__inner container-wide">
            <div className="menu-nav__search">
              <svg className="menu-nav__search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Search dishes..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="menu-nav__search-input"
                id="menu-search"
              />
            </div>
            <div className="menu-nav__categories">
              {menu?.map(section => (
                <button
                  key={section.category.id}
                  className={`menu-nav__pill ${activeCategory === section.category.id ? 'menu-nav__pill--active' : ''}`}
                  onClick={() => scrollToCategory(section.category.id)}
                >
                  {section.category.icon && <span className="menu-nav__pill-icon">{section.category.icon}</span>}
                  {section.category.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Menu Sections */}
        <div className="menu-sections container-wide">
          {(!filteredMenu || filteredMenu.length === 0) && (
            <div className="menu-empty">
              <p className="menu-empty__text">
                {search ? `No dishes matching "${search}"` : 'Our menu is being updated. Check back soon!'}
              </p>
            </div>
          )}

          {filteredMenu?.map(section => (
            <div
              key={section.category.id}
              className="menu-section"
              ref={el => { sectionRefs.current[section.category.id] = el; }}
              data-cat-id={section.category.id}
            >
              <div className="menu-section__header">
                <h2 className="menu-section__title">{section.category.name}</h2>
                {section.category.description && (
                  <p className="menu-section__desc">{section.category.description}</p>
                )}
                <div className="menu-section__divider" />
              </div>

              <div className="menu-section__grid">
                {section.items.map(item => (
                  <article key={item.id} className="menu-card" id={`menu-item-${item.id}`}>
                    {item.image && (
                      <div className="menu-card__image-wrap">
                        <LazyImage
                          src={item.image}
                          alt={item.name}
                          wrapClassName="menu-card__lazy-wrap"
                          className="menu-card__image"
                        />
                        {item.discountPercent > 0 && (
                          <span className="menu-card__badge menu-card__badge--discount">
                            {item.discountPercent}% OFF
                          </span>
                        )}
                        {item.isPopular && (
                          <span className="menu-card__badge menu-card__badge--popular">Popular</span>
                        )}
                      </div>
                    )}
                    <div className="menu-card__body">
                      <div className="menu-card__top">
                        <h3 className="menu-card__name">{item.name}</h3>
                        <div className="menu-card__prices">
                          {item.discountPercent > 0 && !selections[item.id]?.variant && (
                            <span className="menu-card__price--old">GHS {item.price.toFixed(2)}</span>
                          )}
                          <span className="menu-card__price">GHS {getItemPrice(item).toFixed(2)}</span>
                        </div>
                      </div>
                      {item.description && (
                        <p className="menu-card__desc">{item.description}</p>
                      )}
                      {(item.reviewCount ?? 0) > 0 && (
                        <Link
                          to={`/reviews?item=${item.id}`}
                          className="menu-card__rating"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Star size={13} fill="#F4A261" color="#F4A261" />
                          <span className="menu-card__rating-score">
                            {(item.averageRating ?? 0).toFixed(1)}
                          </span>
                          <span className="menu-card__rating-count">
                            ({item.reviewCount} review{item.reviewCount === 1 ? '' : 's'})
                          </span>
                        </Link>
                      )}
                      <div className="menu-card__meta">
                        {item.spiceLevel > 0 && (
                          <span className="menu-card__spice" title={`Spice level: ${item.spiceLevel}/5`}>
                            {SPICE_ICONS[item.spiceLevel]}
                          </span>
                        )}
                        {item.preparationTime > 0 && (
                          <span className="menu-card__time">⏱ {item.preparationTime} min</span>
                        )}
                        {item.tags.length > 0 && (
                          <div className="menu-card__tags">
                            {item.tags.slice(0, 2).map(tag => (
                              <span key={tag} className="menu-card__tag">{tag}</span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Variants Selection */}
                      {item.variants && item.variants.length > 0 && (
                        <div className="menu-card__opts-section">
                          <span className="menu-card__opts-label">Select Size</span>
                          <div className="menu-card__options">
                            {item.variants.map(v => {
                              const isActive = selections[item.id]?.variant?.name === v.name;
                              return (
                                <button
                                  key={v.name}
                                  className={`menu-card__opt-pill ${isActive ? 'active' : ''}`}
                                  onClick={() => toggleSelection(item.id, 'variant', v)}
                                  aria-pressed={isActive}
                                >
                                  {isActive && <Check className="w-3 h-3" />}
                                  {v.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Addons Selection */}
                      {item.addons && item.addons.length > 0 && (
                        <div className="menu-card__opts-section">
                          <span className="menu-card__opts-label">Enhance Your Dish</span>
                          <div className="menu-card__options">
                            {item.addons.map(a => {
                              const isActive = selections[item.id]?.addons.some(sel => sel.name === a.name);
                              return (
                                <button
                                  key={a.name}
                                  className={`menu-card__opt-pill ${isActive ? 'active' : ''}`}
                                  onClick={() => toggleSelection(item.id, 'addon', a)}
                                  aria-pressed={isActive}
                                >
                                  {isActive ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                                  {a.name}
                                  {a.price > 0 && <span className="menu-card__opt-price">+GHS {a.price.toFixed(2)}</span>}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      <button
                        className="menu-card__add-btn"
                        onClick={() => handleAddToCart(item)}
                        disabled={!isRestaurantOpen}
                        style={{ opacity: !isRestaurantOpen ? 0.6 : 1, cursor: !isRestaurantOpen ? 'not-allowed' : 'pointer' }}
                        aria-label={`Add ${item.name} to cart`}
                      >
                        {isRestaurantOpen ? (
                          <>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                            </svg>
                            Order Now
                          </>
                        ) : (
                          'Closed'
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Floating Cart Button (mobile) */}
        {totalItems > 0 && (
          <button className="menu-fab" onClick={openCart} aria-label="Open cart">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
            <span className="menu-fab__count">{totalItems}</span>
            <span className="menu-fab__text">View Cart</span>
          </button>
        )}
      </main>

      <Footer />
    </>
  );
}
