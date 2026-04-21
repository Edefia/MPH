import React from 'react';
import { Menu, Bell, Search, Sun, Moon } from 'lucide-react';
import { useThemeStore } from '../../stores/themeStore';
import { useAuthStore } from '../../stores/authStore';
import './Header.css';

const Header: React.FC = () => {
  const { theme, toggleTheme, setSidebarMobileOpen } = useThemeStore();
  const user = useAuthStore((s) => s.user);

  return (
    <header className="header">
      <div className="header-left">
        <button
          className="header-menu-btn"
          onClick={() => setSidebarMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div className="header-brand">
          <span className="header-brand-logo">✦</span>
          <span className="header-brand-text">METRO HOSTEL</span>
        </div>

        <div className="header-search">
          <Search size={16} className="header-search-icon" />
          <input
            type="text"
            placeholder="Search anything... (⌘K)"
            className="header-search-input"
          />
        </div>
      </div>

      <div className="header-right">
        <button
          className="header-icon-btn"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <button className="header-icon-btn header-notif-btn hide-mobile" aria-label="Notifications">
          <Bell size={18} />
          <span className="header-notif-dot" />
        </button>

        <div className="header-user">
          <div className="header-user-avatar">
            {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
          </div>
          <div className="header-user-info">
            <span className="header-user-name">{user?.firstName}</span>
            <span className="header-user-role hide-mobile">{user?.role?.replace('_', ' ')}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
