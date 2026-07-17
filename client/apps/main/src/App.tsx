import React, { useEffect, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';

// Layout
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import ProtectedRoute from './components/auth/ProtectedRoute';

import LoginPage from './features/auth/pages/LoginPage';
// import RegisterPage from './features/auth/pages/RegisterPage';
import ForgotPasswordPage from './features/auth/pages/ForgotPasswordPage';
import ResetPasswordPage from './features/auth/pages/ResetPasswordPage';

// Feature Pages
import DashboardPage from './features/dashboard/DashboardPage';
import WifiDashboard from './features/wifi/WifiDashboard';

// Restaurant Pages (lazy-loaded)
const RestaurantDashboardPage = React.lazy(() => import('./features/restaurant/pages/RestaurantDashboardPage'));
const MenuManagementPage = React.lazy(() => import('./features/restaurant/pages/MenuManagementPage'));
const OrdersPage = React.lazy(() => import('./features/restaurant/pages/OrdersPage'));
const KitchenQueuePage = React.lazy(() => import('./features/restaurant/pages/KitchenQueuePage'));
const ReservationsPage = React.lazy(() => import('./features/restaurant/pages/ReservationsPage'));
const CustomersPage = React.lazy(() => import('./features/restaurant/pages/CustomersPage'));
const PaymentManagementPage = React.lazy(() => import('./features/restaurant/pages/PaymentManagementPage'));
const OperatingHoursPage = React.lazy(() => import('./features/restaurant/pages/OperatingHoursPage'));
const LocationSettingsPage = React.lazy(() => import('./features/restaurant/pages/LocationSettingsPage'));
const ReviewsManagementPage = React.lazy(() => import('./features/restaurant/pages/ReviewsManagementPage'));
const PromotionsManagementPage = React.lazy(() => import('./features/restaurant/pages/PromotionsManagementPage'));

// Admin Pages (lazy-loaded)
const UserManagementPage = React.lazy(() => import('./features/admin/pages/UserManagementPage'));

// Landing Page
import LandingPage from './pages/landing/LandingPage';

import PublicLayout from './components/layout/PublicLayout';
import AboutPage from './pages/public/AboutPage';
import FacilitiesPage from './pages/public/FacilitiesPage';
import RoomsPage from './pages/public/RoomsPage';
import GalleryPage from './pages/public/GalleryPage';
import ContactPage from './pages/public/ContactPage';
import AgreementPage from './pages/public/AgreementPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Stores
import { useThemeStore } from './stores/themeStore';
import { useAuthStore } from './stores/authStore';

// React Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

/**
 * Authenticated Layout — Sidebar + Header + Content
 */
const AuthenticatedLayout: React.FC = () => {
  const sidebarCollapsed = useThemeStore((s) => s.sidebarCollapsed);

  return (
    <div className="app-layout">
      <Sidebar />
      <div className={`app-main ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Header />
        <main className="app-content">
          <AnimatePresence mode="wait">
            <Outlet />
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

/**
 * Placeholder page for modules not yet built
 */
const ComingSoon: React.FC<{ title: string; description?: string }> = ({ title, description }) => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    textAlign: 'center',
    gap: '1rem',
    padding: '2rem',
  }}>
    <div style={{
      width: '64px',
      height: '64px',
      borderRadius: '12px',
      background: 'var(--gold-muted)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '24px',
      marginBottom: '0.5rem',
    }}>
      ✦
    </div>
    <h2 style={{
      fontFamily: 'var(--font-serif)',
      fontSize: '1.5rem',
      fontWeight: 400,
      color: 'var(--text-primary)',
      letterSpacing: '0.3px',
    }}>
      {title}
    </h2>
    <p style={{
      color: 'var(--text-tertiary)',
      fontSize: '0.875rem',
      fontWeight: 300,
      maxWidth: '360px',
      lineHeight: 1.7,
    }}>
      {description || 'This module is being crafted. The backend API is ready and awaiting frontend integration.'}
    </p>
    <div style={{
      width: '40px',
      height: '1px',
      background: 'var(--gold-muted)',
      marginTop: '0.5rem',
    }} />
  </div>
);

const App: React.FC = () => {
  const theme = useThemeStore((s) => s.theme);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userRole = useAuthStore((s) => s.user?.role);

  // Determine where to redirect authenticated users based on role
  const getDefaultRoute = () => {
    if (userRole === 'admin' || userRole === 'staff_kitchen') {
      return '/restaurant/dashboard';
    }
    return '/dashboard';
  };

  // Apply theme on mount
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          {/* Public Website Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/facilities" element={<FacilitiesPage />} />
            <Route path="/rooms" element={<RoomsPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/agreement" element={<AgreementPage />} />
          </Route>

          {/* Auth Routes */}
          <Route
            path="/login"
            element={
              isAuthenticated ? <Navigate to={getDefaultRoute()} replace /> : <LoginPage />
            }
          />
          {/* <Route
            path="/register"
            element={
              isAuthenticated ? <Navigate to={getDefaultRoute()} replace /> : <RegisterPage />
            }
          /> */}
          <Route
            path="/forgot-password"
            element={
              isAuthenticated ? <Navigate to={getDefaultRoute()} replace /> : <ForgotPasswordPage />
            }
          />
          <Route
            path="/reset-password"
            element={
              isAuthenticated ? <Navigate to={getDefaultRoute()} replace /> : <ResetPasswordPage />
            }
          />

          {/* Protected Routes */}
          <Route
            element={
              <ProtectedRoute>
                <AuthenticatedLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Hostel Module */}
            <Route path="/room" element={<ComingSoon title="Rooms & Beds" description="Manage room inventory, bed assignments, and occupancy status across all floors." />} />
            <Route path="/tenants" element={<ComingSoon title="Tenants Directory" description="View and manage tenant records, allocations, check-ins, and check-outs." />} />
            <Route path="/maintenance" element={<ComingSoon title="Maintenance Requests" description="Track and resolve maintenance issues across all rooms and facilities." />} />
            <Route path="/complaints" element={<ComingSoon title="Complaints Management" description="Handle resident complaints with categorized tracking and resolution workflows." />} />

            {/* Finance Module */}
            <Route path="/payments" element={<ComingSoon title="Payment" description="Manage payment transactions, receipts, and financial records." />} />
            <Route path="/invoices" element={<ComingSoon title="Invoices" description="Generate and manage invoices for rent, utilities, and services." />} />

            {/* Restaurant Module */}
            <Route path="/restaurant" element={<Navigate to="/restaurant/dashboard" replace />} />
            <Route path="/restaurant/dashboard" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><RestaurantDashboardPage /></Suspense>} />
            <Route path="/restaurant/menu" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><MenuManagementPage /></Suspense>} />
            <Route path="/restaurant/orders" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><OrdersPage /></Suspense>} />
            <Route path="/restaurant/kitchen" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><KitchenQueuePage /></Suspense>} />
            <Route path="/restaurant/reservations" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><ReservationsPage /></Suspense>} />
            <Route path="/restaurant/customers" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><CustomersPage /></Suspense>} />
            <Route path="/restaurant/payments" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><PaymentManagementPage /></Suspense>} />
            <Route path="/restaurant/hours" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><OperatingHoursPage /></Suspense>} />
            <Route path="/restaurant/location" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><LocationSettingsPage /></Suspense>} />
            <Route path="/restaurant/reviews" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><ReviewsManagementPage /></Suspense>} />
            <Route path="/restaurant/promotions" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><PromotionsManagementPage /></Suspense>} />

            {/* Portal Module */}
            <Route path="/notifications" element={<ComingSoon title="Notifications" description="Broadcast announcements and alerts to residents and staff." />} />
            <Route path="/events" element={<ComingSoon title="Events" description="Schedule and manage community events and activities." />} />

            {/* Admin Module */}
            <Route path="/admin" element={<Navigate to="/admin/users" replace />} />
            <Route path="/admin/users" element={<Suspense fallback={<div className="animate-pulse" style={{ padding: '2rem' }}>Loading...</div>}><UserManagementPage /></Suspense>} />
            <Route path="/analytics" element={<ComingSoon title="Analytics" description="Business intelligence dashboards with occupancy, revenue, and operational insights." />} />
            <Route path="/wifi" element={<WifiDashboard />} />
            <Route path="/settings" element={<ComingSoon title="Settings" description="Configure system preferences, integrations, and organizational details." />} />
          </Route>

          {/* Catch All */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>

        {/* Toast Notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              fontSize: '0.875rem',
              fontFamily: 'var(--font-sans)',
              boxShadow: 'var(--shadow-lg)',
            },
            success: {
              iconTheme: { primary: '#2D8B6F', secondary: 'white' },
            },
            error: {
              iconTheme: { primary: '#C45353', secondary: 'white' },
            },
          }}
        />
      </Router>
    </QueryClientProvider>
  );
};

export default App;
