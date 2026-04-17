import { useState, useEffect } from 'react';
import type { PublicMenuItem } from '@/types/restaurant';
import { useCart } from '@/hooks/useCart';
import { X, Plus, Minus, Check } from 'lucide-react';
import './ProductModal.css';

interface ProductModalProps {
  product: PublicMenuItem | null;
  onClose: () => void;
}

export default function ProductModal({ product, onClose }: ProductModalProps) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState<{ name: string; price: number } | undefined>(undefined);
  const [selectedAddons, setSelectedAddons] = useState<{ name: string; price: number }[]>([]);
  const [totalPrice, setTotalPrice] = useState(0);

  // Reset state when product changes
  useEffect(() => {
    if (product) {
      setQuantity(1);
      setSelectedVariant(product.variants?.[0]);
      setSelectedAddons([]);
    }
  }, [product]);

  // Calculate total price
  useEffect(() => {
    if (!product) return;
    
    const basePrice = selectedVariant?.price ?? product.effectivePrice;
    const addonsPrice = selectedAddons.reduce((sum, addon) => sum + addon.price, 0);
    setTotalPrice((basePrice + addonsPrice) * quantity);
  }, [product, selectedVariant, selectedAddons, quantity]);

  if (!product) return null;

  const toggleAddon = (addon: { name: string; price: number }) => {
    setSelectedAddons(prev => 
      prev.find(a => a.name === addon.name)
        ? prev.filter(a => a.name !== addon.name)
        : [...prev, addon]
    );
  };

  const handleAddToOrder = () => {
    addItem(product, selectedVariant, selectedAddons, quantity);
    onClose();
  };

  return (
    <div className="product-modal-root">
      <div className="product-modal-backdrop" onClick={onClose} />
      <div className="product-modal">
        <button className="product-modal__close" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="product-modal__content">
          <div className="product-modal__image-wrap">
            <img src={product.image} alt={product.name} className="product-modal__image" />
          </div>

          <div className="product-modal__details">
            <h2 className="product-modal__name">{product.name}</h2>
            <p className="product-modal__desc">{product.description}</p>

            {/* Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="product-modal__section">
                <h3 className="product-modal__section-title">Size / Variation</h3>
                <div className="product-modal__variants">
                  {product.variants.map((v) => (
                    <button
                      key={v.name}
                      className={`product-modal__variant-btn ${selectedVariant?.name === v.name ? 'active' : ''}`}
                      onClick={() => setSelectedVariant(v)}
                    >
                      <span>{v.name}</span>
                      <span className="price">GHS {v.price.toFixed(2)}</span>
                      {selectedVariant?.name === v.name && <Check size={14} className="check" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Add-ons */}
            {product.addons && product.addons.length > 0 && (
              <div className="product-modal__section">
                <h3 className="product-modal__section-title">Add-ons</h3>
                <div className="product-modal__addons">
                  {product.addons.map((addon) => {
                    const isSelected = selectedAddons.find(a => a.name === addon.name);
                    return (
                      <button
                        key={addon.name}
                        className={`product-modal__addon-btn ${isSelected ? 'active' : ''}`}
                        onClick={() => toggleAddon(addon)}
                      >
                        <div className={`checkbox ${isSelected ? 'checked' : ''}`}>
                          {isSelected && <Check size={12} />}
                        </div>
                        <span className="name">{addon.name}</span>
                        <span className="price">+ GHS {addon.price.toFixed(2)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="product-modal__footer">
          <div className="product-modal__qty">
            <button 
              className="qty-btn" 
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity === 1}
            >
              <Minus size={18} />
            </button>
            <span className="qty-val">{quantity}</span>
            <button 
              className="qty-btn" 
              onClick={() => setQuantity(quantity + 1)}
            >
              <Plus size={18} />
            </button>
          </div>
          
          <button className="product-modal__add-btn" onClick={handleAddToOrder}>
            <span>Add to Order</span>
            <span>GHS {totalPrice.toFixed(2)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
