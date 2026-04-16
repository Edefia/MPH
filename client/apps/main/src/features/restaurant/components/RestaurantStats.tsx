import { TrendingUp, Clock, CheckCircle2, ShoppingBag } from 'lucide-react';

interface StatsProps {
  stats?: {
    todayOrders: number;
    todayRevenue: number;
    pendingOrders: number;
    activeItems: number;
  };
  isLoading: boolean;
}

export default function RestaurantStats({ stats, isLoading }: StatsProps) {
  if (isLoading) {
    return (
      <div className="rest-stats-grid">
        <div className="rest-stat-widget rest-stat-widget--skeleton"></div>
        <div className="rest-stat-widget rest-stat-widget--skeleton"></div>
        <div className="rest-stat-widget rest-stat-widget--skeleton"></div>
        <div className="rest-stat-widget rest-stat-widget--skeleton"></div>
      </div>
    );
  }

  const cards = [
    {
      name: "Today's Revenue",
      value: `GHS ${stats?.todayRevenue?.toFixed(2) || '0.00'}`,
      icon: TrendingUp,
      colorClass: 'rest-stat-widget__icon-wrap--green'
    },
    {
      name: "Today's Orders",
      value: stats?.todayOrders || 0,
      icon: ShoppingBag,
      colorClass: 'rest-stat-widget__icon-wrap--gold'
    },
    {
      name: 'Pending / Preparing',
      value: stats?.pendingOrders || 0,
      icon: Clock,
      colorClass: 'rest-stat-widget__icon-wrap--orange'
    },
    {
      name: 'Active Menu Items',
      value: stats?.activeItems || 0,
      icon: CheckCircle2,
      colorClass: 'rest-stat-widget__icon-wrap--blue'
    },
  ];

  return (
    <div className="rest-stats-grid">
      {cards.map((card) => (
        <div key={card.name} className="rest-stat-widget">
          <div className={`rest-stat-widget__icon-wrap ${card.colorClass}`}>
            <card.icon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="rest-stat-widget__info">
            <h3 className="rest-stat-widget__title">{card.name}</h3>
            <div className="rest-stat-widget__value">{card.value}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
