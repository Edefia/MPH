import { useCart } from '@/hooks/useCart';
import { useNavigate } from 'react-router-dom';
import './CartDrawer.css';

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, totalItems, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const handleCheckout = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    closeCart();
    navigate('/checkout');
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`cart-backdrop ${isOpen ? 'cart-backdrop--open' : ''}`}
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        className={`cart-drawer ${isOpen ? 'cart-drawer--open' : ''}`}
        role="dialog"
        aria-label="Shopping cart"
        aria-modal="true"
      >
        <div className="cart-drawer__header">
          <h2 className="cart-drawer__title">
            Your Order
            {totalItems > 0 && <span className="cart-drawer__count">{totalItems}</span>}
          </h2>
          <button className="cart-drawer__close" onClick={closeCart} aria-label="Close cart">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-drawer__empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--color-gray-light)' }}>
              <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
            <p>Your cart is empty</p>
            <button className="cart-drawer__browse-btn" onClick={closeCart}>Browse Menu</button>
          </div>
        ) : (
          <>
            <div className="cart-drawer__items">
              {items.map(item => (
                <div key={item.id} className="cart-item">
                  {item.image && (
                    <img src={item.image} alt={item.name} className="cart-item__image" />
                  )}
                  <div className="cart-item__info">
                    <h4 className="cart-item__name">{item.name}</h4>
                    {(item.selectedVariant || item.selectedAddons.length > 0) && (
                      <div className="cart-item__options">
                        {item.selectedVariant && (
                          <span className="cart-item__option">{item.selectedVariant.name}</span>
                        )}
                        {item.selectedAddons.map(addon => (
                          <span key={addon.name} className="cart-item__option">+ {addon.name}</span>
                        ))}
                      </div>
                    )}
                    <p className="cart-item__price">GHS {item.effectivePrice.toFixed(2)}</p>
                    <div className="cart-item__controls">
                      <button
                        className="cart-item__qty-btn"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                      >−</button>
                      <span className="cart-item__qty">{item.quantity}</span>
                      <button
                        className="cart-item__qty-btn"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                      >+</button>
                    </div>
                  </div>
                  <div className="cart-item__right">
                    <span className="cart-item__total">GHS {(item.effectivePrice * item.quantity).toFixed(2)}</span>
                    <button
                      className="cart-item__remove"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-drawer__footer">
              <button className="cart-drawer__clear" onClick={clearCart}>Clear Cart</button>
              <div className="cart-drawer__summary">
                <div className="cart-drawer__row">
                  <span>Subtotal</span>
                  <span className="cart-drawer__subtotal">GHS {subtotal.toFixed(2)}</span>
                </div>
              </div>
              <button 
                type="button"
                className="cart-drawer__checkout" 
                onClick={handleCheckout}
              >
                Proceed to Checkout — GHS {subtotal.toFixed(2)}
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
