import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ChefHat,
  ClipboardList,
  Store,
  Calendar,
} from 'lucide-react';
import RestaurantStats from './components/RestaurantStats';
import MenuManager from './components/MenuManager';
import OrderManager from './components/OrderManager';
import KitchenView from './components/KitchenView';
import ReservationManager from './components/ReservationManager';
import './AdminRestaurant.css';

export default function AdminRestaurant() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'menu' | 'orders' | 'kitchen' | 'reservations'>('dashboard');

  const { data: stats, isLoading } = useQuery({
    queryKey: ['restaurant-stats'],
    queryFn: async () => {
      const res = await api.get('/restaurant/stats');
      return res.data.data.stats;
    },
    refetchInterval: 60000,
  });

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <RestaurantStats stats={stats} isLoading={isLoading} />;
      case 'menu':
        return <MenuManager />;
      case 'orders':
        return <OrderManager />;
      case 'kitchen':
        return <KitchenView />;
      case 'reservations':
        return <ReservationManager />;
      default:
        return null;
    }
  };

  return (
    <div className="rest-dashboard">
      <div className="rest-header">
        <h1 className="rest-header__title">
          <Store className="rest-header__icon h-7 w-7" />
          Restaurant Management
        </h1>
        <p className="rest-header__subtitle">Manage menus, live orders, and kitchen queue in real-time.</p>
      </div>

      <div className="rest-tabs-wrapper">
        <nav className="rest-tabs">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`rest-tab ${activeTab === 'dashboard' ? 'rest-tab--active' : ''}`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard Overview
          </button>
          <button
            onClick={() => setActiveTab('menu')}
            className={`rest-tab ${activeTab === 'menu' ? 'rest-tab--active' : ''}`}
          >
            <UtensilsCrossed className="h-4 w-4" />
            Menu Management
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`rest-tab ${activeTab === 'orders' ? 'rest-tab--active' : ''}`}
          >
            <ClipboardList className="h-4 w-4" />
            Live Orders
          </button>
          <button
            onClick={() => setActiveTab('kitchen')}
            className={`rest-tab ${activeTab === 'kitchen' ? 'rest-tab--active' : ''}`}
          >
            <ChefHat className="h-4 w-4" />
            Kitchen Queue
          </button>
          <button
            onClick={() => setActiveTab('reservations')}
            className={`rest-tab ${activeTab === 'reservations' ? 'rest-tab--active' : ''}`}
          >
            <Calendar className="h-4 w-4" />
            Reservations
          </button>
        </nav>
      </div>

      <div className="rest-content">
        {renderTab()}
      </div>
    </div>
  );
}
