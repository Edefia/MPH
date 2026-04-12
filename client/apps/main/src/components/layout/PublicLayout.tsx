import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import LandingNavbar from '../../pages/landing/sections/LandingNavbar';
import LandingFooter from '../../pages/landing/sections/LandingFooter';

export default function PublicLayout() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="public-layout">
      <LandingNavbar />
      
      {/* Spacer for non-home pages so content isn't hidden under the absolute navbar */}
      {!isHome && (
        <div style={{ height: '72px', background: 'var(--navy, #1A2332)' }} />
      )}
      
      <main>
        <Outlet />
      </main>

      <LandingFooter />
    </div>
  );
}
