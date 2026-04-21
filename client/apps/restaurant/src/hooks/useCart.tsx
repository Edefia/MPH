import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import type { CartItem, PublicMenuItem } from '@/types/restaurant';
import { toast } from 'react-hot-toast';

// ─── State ──────────────────────────────────────────────────

interface CartState {
  items: CartItem[];
  isOpen: boolean;
}

type CartAction =
  | { 
      type: 'ADD_ITEM'; 
      payload: { 
        product: PublicMenuItem; 
        variant?: { name: string; price: number }; 
        addons?: { name: string; price: number }[];
        quantity?: number;
      } 
    }
  | { type: 'REMOVE_ITEM'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
  | { type: 'UPDATE_NOTES'; payload: { id: string; notes: string } }
  | { type: 'CLEAR_CART' }
  | { type: 'OPEN_CART' }
  | { type: 'CLOSE_CART' }
  | { type: 'TOGGLE_CART' }
  | { type: 'LOAD_CART'; payload: CartItem[] };

const STORAGE_KEY = 'metro-kitchen-cart';

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD_ITEM': {
      const { product, variant, addons = [], quantity = 1 } = action.payload;
      
      // Generate a unique ID for this specific combination of product + options
      const optionsKey = [
        variant?.name || '',
        ...addons.map(a => a.name).sort()
      ].join('|');
      
      const cartId = `${product.id}-${optionsKey}`;
      const existing = state.items.find(i => i.id === cartId);
      
      if (existing) {
        return {
          ...state,
          isOpen: true,
          items: state.items.map(i =>
            i.id === cartId
              ? { ...i, quantity: i.quantity + quantity }
              : i
          ),
        };
      }
      
      const addonPrice = addons.reduce((sum, a) => sum + a.price, 0);
      const basePrice = variant?.price ?? product.effectivePrice;
      const finalPrice = basePrice + addonPrice;

      return {
        ...state,
        isOpen: true,
        items: [...state.items, {
          id: cartId,
          menuItemId: product.id,
          name: product.name,
          price: product.price,
          effectivePrice: finalPrice,
          image: product.image,
          quantity,
          notes: '',
          selectedVariant: variant,
          selectedAddons: addons,
        }],
      };
    }
    case 'REMOVE_ITEM':
      return {
        ...state,
        items: state.items.filter(i => i.id !== action.payload),
      };
    case 'UPDATE_QUANTITY':
      if (action.payload.quantity <= 0) {
        return { ...state, items: state.items.filter(i => i.id !== action.payload.id) };
      }
      return {
        ...state,
        items: state.items.map(i =>
          i.id === action.payload.id ? { ...i, quantity: action.payload.quantity } : i
        ),
      };
    case 'UPDATE_NOTES':
      return {
        ...state,
        items: state.items.map(i =>
          i.id === action.payload.id ? { ...i, notes: action.payload.notes } : i
        ),
      };
    case 'CLEAR_CART':
      return { ...state, items: [], isOpen: false };
    case 'OPEN_CART':
      return { ...state, isOpen: true };
    case 'CLOSE_CART':
      return { ...state, isOpen: false };
    case 'TOGGLE_CART':
      return { ...state, isOpen: !state.isOpen };
    case 'LOAD_CART':
      return { ...state, items: action.payload };
    default:
      return state;
  }
}

// ─── Context ────────────────────────────────────────────────

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (
    product: PublicMenuItem, 
    variant?: { name: string; price: number }, 
    addons?: { name: string; price: number }[],
    quantity?: number
  ) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  updateNotes: (id: string, notes: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [], isOpen: false }, (initial) => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return { ...initial, items: parsed };
      }
    } catch (e) {
      console.error('Cart failed to initialize from storage:', e);
    }
    return initial;
  });

  // Persist to localStorage on change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
  }, [state.items]);

  const totalItems = state.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = +state.items.reduce((sum, i) => sum + i.effectivePrice * i.quantity, 0).toFixed(2);

  const value: CartContextType = {
    items: state.items,
    isOpen: state.isOpen,
    addItem: (product, variant, addons, quantity) => {
      dispatch({ 
        type: 'ADD_ITEM', 
        payload: { product, variant, addons, quantity } 
      });
      toast.success(`${product.name} added to order`, {
        icon: '🍳',
        style: {
          background: 'var(--navy)',
          color: 'var(--cream)',
          border: '1px solid var(--gold)',
        },
      });
    },
    removeItem: (id) => dispatch({ type: 'REMOVE_ITEM', payload: id }),
    updateQuantity: (id, quantity) => dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity } }),
    updateNotes: (id, notes) => dispatch({ type: 'UPDATE_NOTES', payload: { id, notes } }),
    clearCart: () => dispatch({ type: 'CLEAR_CART' }),
    openCart: () => dispatch({ type: 'OPEN_CART' }),
    closeCart: () => dispatch({ type: 'CLOSE_CART' }),
    toggleCart: () => dispatch({ type: 'TOGGLE_CART' }),
    totalItems,
    subtotal,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
