import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { CartProvider } from '@/hooks/useCart';
import HomePage from '@/pages/HomePage';
import MenuPage from '@/pages/MenuPage';
import CheckoutPage from '@/pages/CheckoutPage';
import OrderConfirmation from '@/pages/OrderConfirmation';
import OrderTracker from '@/pages/OrderTracker';
import { NotFoundPage } from '@/pages/NotFoundPage';
import CartDrawer from '@/components/ui/CartDrawer';
import AboutPage from '@/pages/AboutPage';
import ContactPage from '@/pages/ContactPage';
import CareersPage from '@/pages/CareersPage';
import SustainabilityPage from '@/pages/SustainabilityPage';
import DeliveryInfoPage from '@/pages/DeliveryInfoPage';
import GuaranteePage from '@/pages/GuaranteePage';
import ShopPage from '@/pages/ShopPage';
import AppPage from '@/pages/AppPage';
import LegalPage from '@/pages/LegalPage';
import PrivacyPage from '@/pages/PrivacyPage';
import { Toaster } from 'react-hot-toast';
import ScrollToTop from '@/components/utils/ScrollToTop';
import ReviewsPage from '@/pages/ReviewsPage';
import ReviewSubmissionPage from '@/pages/ReviewSubmissionPage';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Toaster 
            position="bottom-center"
            toastOptions={{
              duration: 3000,
              className: 'luxury-toast',
            }}
          />
          <CartDrawer />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order/confirm" element={<OrderConfirmation />} />
            <Route path="/order/:id" element={<OrderConfirmation />} />
            <Route path="/track" element={<OrderTracker />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/review" element={<ReviewSubmissionPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/careers" element={<CareersPage />} />
            <Route path="/sustainability" element={<SustainabilityPage />} />
            <Route path="/delivery-info" element={<DeliveryInfoPage />} />
            <Route path="/guarantee" element={<GuaranteePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/app" element={<AppPage />} />
            <Route path="/legal" element={<LegalPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </QueryClientProvider>
  );
}

export default App;
