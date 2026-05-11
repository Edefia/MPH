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
import { Toaster } from 'react-hot-toast';
import ScrollToTop from '@/components/utils/ScrollToTop';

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
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </QueryClientProvider>
  );
}

export default App;
