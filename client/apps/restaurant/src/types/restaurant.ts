// ─── Menu Types ─────────────────────────────────────────────

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  effectivePrice: number;
  image: string;
  isFeatured: boolean;
  isPopular: boolean;
  preparationTime: number;
  spiceLevel: number;
  discountPercent: number;
  allergens: string[];
  tags: string[];
  addons?: { name: string; price: number }[];
  variants?: { name: string; price: number }[];
  averageRating?: number;
  reviewCount?: number;
}

export interface PublicMenuCategory {
  id: string;
  name: string;
  description: string;
  image: string;
  icon: string;
}

export interface PublicMenuSection {
  category: PublicMenuCategory;
  items: PublicMenuItem[];
}

// ─── Cart Types ─────────────────────────────────────────────

export interface CartItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  effectivePrice: number;
  image: string;
  quantity: number;
  notes: string;
  selectedVariant?: { name: string; price: number };
  selectedAddons: { name: string; price: number }[];
}

// ─── Order Types ────────────────────────────────────────────

export interface GuestOrderRequest {
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  items: Array<{
    menuItemId: string;
    quantity: number;
    notes: string;
    selectedVariant?: { name: string; price: number };
    selectedAddons: { name: string; price: number }[];
  }>;
  orderType: 'dine_in' | 'takeaway' | 'delivery';
  deliveryRoom: string;
  notes: string;
  paymentMethod: 'cash' | 'mobile_money' | 'moolre';
  promotionCode?: string;
}

export interface PaymentRequest {
  phoneNumber: string;
  network: 'mtn' | 'telecel' | 'at';
}

/** POST /checkout/momo — guest cart + MoMo payer (order row created only after money clears). */
export type MoolreGuestCheckoutRequest = Omit<GuestOrderRequest, 'paymentMethod'> & {
  paymentMethod: 'moolre';
  phoneNumber: string;
  network: 'mtn' | 'telecel' | 'at';
};

export interface OrderResponse {
  id: string;
  orderNumber: string;
  guestName: string;
  guestPhone: string;
  items: Array<{
    name: string;
    price: number;
    quantity: number;
    total: number;
    notes: string;
  }>;
  subtotal: number;
  tax: number;
  total: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
  paymentStatus: 'unpaid' | 'pending' | 'awaiting_otp' | 'paid' | 'refunded';
  paymentMethod: string;
  paymentReference: string;
  orderType: string;
  deliveryRoom: string;
  notes: string;
  estimatedReadyTime: string;
  createdAt: string;
}

export interface PaymentResponse {
  success: boolean;
  reference: string;
  providerRef?: string;
  status: string;
  message: string;
  requiresOtp?: boolean;
}

export interface TrackOrderResponse {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  items: Array<{ name: string; quantity: number; total: number }>;
  total: number;
  orderType: string;
  estimatedReadyTime: string;
  createdAt: string;
}
