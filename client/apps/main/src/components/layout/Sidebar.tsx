import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Building2,
  BedDouble,
  Users,
  Wallet,
  Receipt,
  UtensilsCrossed,
  ShoppingCart,
  Bell,
  Calendar,
  Shield,
  BarChart3,
  Wifi,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useThemeStore } from '../../stores/themeStore';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import './Sidebar.css';

interface NavItem {
  label: string;
  icon: React.ReactNode;
  path: string;
  roles?: string[];
  badge?: number;
}

const navGroups: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/dashboard' },
    ],
  },
  {
    title: 'Hostel',
    items: [
      { label: 'Rooms', icon: <BedDouble size={20} />, path: '/rooms', roles: ['admin', 'staff_reception'] },
      { label: 'Tenants', icon: <Users size={20} />, path: '/tenants', roles: ['admin', 'staff_reception', 'staff_security'] },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Payments', icon: <Wallet size={20} />, path: '/payments' },
      { label: 'Invoices', icon: <Receipt size={20} />, path: '/invoices', roles: ['admin', 'staff_reception'] },
    ],
  },
  {
    title: 'Restaurant',
    items: [
      { label: 'Menu', icon: <UtensilsCrossed size={20} />, path: '/menu', roles: ['admin', 'staff_kitchen'] },
      { label: 'Orders', icon: <ShoppingCart size={20} />, path: '/orders' },
    ],
  },
  {
    title: 'Portal',
    items: [
      { label: 'Notifications', icon: <Bell size={20} />, path: '/notifications' },
      { label: 'Events', icon: <Calendar size={20} />, path: '/events' },
    ],
  },
  {
    title: 'Admin',
    items: [
      { label: 'Admin Panel', icon: <Shield size={20} />, path: '/admin', roles: ['admin'] },
      { label: 'Analytics', icon: <BarChart3 size={20} />, path: '/analytics', roles: ['admin'] },
      { label: 'WiFi Control', icon: <Wifi size={20} />, path: '/wifi', roles: ['admin', 'staff_security'] },
      { label: 'Settings', icon: <Settings size={20} />, path: '/settings', roles: ['admin'] },
    ],
  },
];

const Sidebar: React.FC = () => {
  const { user, logout: storeLogout } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar, sidebarMobileOpen, setSidebarMobileOpen } = useThemeStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch { /* silent */ }
    storeLogout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const canAccess = (roles?: string[]) => {
    if (!roles) return true;
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <>
      {/* Mobile Overlay */}
      {sidebarMobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarMobileOpen(false)}
        />
      )}

      <aside
        className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${sidebarMobileOpen ? 'mobile-open' : ''}`}
      >
        {/* Logo */}
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <Building2 size={22} />
            </div>
            {!sidebarCollapsed && (
              <motion.span
                className="sidebar-logo-text"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                Metro Plus
              </motion.span>
            )}
          </div>
          <button
            className="sidebar-toggle"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => canAccess(item.roles));
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title} className="sidebar-group">
                {!sidebarCollapsed && (
                  <span className="sidebar-group-title">{group.title}</span>
                )}
                {visibleItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `sidebar-item ${isActive ? 'active' : ''}`
                    }
                    onClick={() => setSidebarMobileOpen(false)}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <span className="sidebar-item-icon">{item.icon}</span>
                    {!sidebarCollapsed && (
                      <span className="sidebar-item-label">{item.label}</span>
                    )}
                    {item.badge && !sidebarCollapsed && (
                      <span className="sidebar-badge">{item.badge}</span>
                    )}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        {/* User Section */}
        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-user">
              <div className="sidebar-user-avatar">
                {user.firstName.charAt(0)}{user.lastName.charAt(0)}
              </div>
              {!sidebarCollapsed && (
                <div className="sidebar-user-info">
                  <span className="sidebar-user-name">
                    {user.firstName} {user.lastName}
                  </span>
                  <span className="sidebar-user-role">{user.role.replace('_', ' ')}</span>
                </div>
              )}
            </div>
          )}
          <button
            className="sidebar-logout"
            onClick={handleLogout}
            title="Log out"
          >
            <LogOut size={18} />
            {!sidebarCollapsed && <span>Log Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
