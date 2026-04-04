import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';

// Layout
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Auth Pages
import LoginPage from './features/auth/pages/LoginPage';
import RegisterPage from './features/auth/pages/RegisterPage';

// Feature Pages
import DashboardPage from './features/dashboard/DashboardPage';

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
const ComingSoon: React.FC<{ title: string }> = ({ title }) => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    textAlign: 'center',
    gap: '1rem',
  }}>
    <h2 style={{ fontSize: '2rem', fontWeight: 700 }}>{title}</h2>
    <p style={{ color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>
      This module is coming soon. The backend API is ready.
    </p>
  </div>
);

const App: React.FC = () => {
  const theme = useThemeStore((s) => s.theme);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // Apply theme on mount
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route
            path="/login"
            element={
              isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />
            }
          />
          <Route
            path="/register"
            element={
              isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />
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
            <Route path="/rooms" element={<ComingSoon title="🏠 Rooms Management" />} />
            <Route path="/tenants" element={<ComingSoon title="👥 Tenants Management" />} />

            {/* Finance Module */}
            <Route path="/payments" element={<ComingSoon title="💰 Payments" />} />
            <Route path="/invoices" element={<ComingSoon title="📄 Invoices" />} />

            {/* Restaurant Module */}
            <Route path="/menu" element={<ComingSoon title="🍽️ Menu Management" />} />
            <Route path="/orders" element={<ComingSoon title="🛒 Orders" />} />

            {/* Portal Module */}
            <Route path="/notifications" element={<ComingSoon title="🔔 Notifications" />} />
            <Route path="/events" element={<ComingSoon title="📅 Events" />} />

            {/* Admin Module */}
            <Route path="/admin" element={<ComingSoon title="🛡️ Admin Panel" />} />
            <Route path="/analytics" element={<ComingSoon title="📊 Analytics" />} />
            <Route path="/wifi" element={<ComingSoon title="📡 WiFi Control" />} />
            <Route path="/settings" element={<ComingSoon title="⚙️ Settings" />} />
          </Route>

          {/* Catch All */}
          <Route path="/" element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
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
              iconTheme: { primary: '#10B981', secondary: 'white' },
            },
            error: {
              iconTheme: { primary: '#EF4444', secondary: 'white' },
            },
          }}
        />
      </Router>
    </QueryClientProvider>
  );
};

export default App;
