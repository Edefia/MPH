import React from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  BedDouble,
  Wallet,
  ShoppingCart,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import './Dashboard.css';

interface KPICardData {
  title: string;
  value: string;
  change: string;
  trend: 'up' | 'down';
  icon: React.ReactNode;
  color: string;
}

const kpiData: KPICardData[] = [
  {
    title: 'Total Tenants',
    value: '—',
    change: '—',
    trend: 'up',
    icon: <Users size={22} />,
    color: 'var(--primary)',
  },
  {
    title: 'Rooms Occupied',
    value: '—',
    change: '—',
    trend: 'up',
    icon: <BedDouble size={22} />,
    color: 'var(--success)',
  },
  {
    title: 'Revenue (Month)',
    value: '—',
    change: '—',
    trend: 'up',
    icon: <Wallet size={22} />,
    color: 'var(--secondary)',
  },
  {
    title: 'Active Orders',
    value: '—',
    change: '—',
    trend: 'down',
    icon: <ShoppingCart size={22} />,
    color: 'var(--info)',
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.1,
      duration: 0.4,
      ease: 'easeOut',
    },
  }),
};

const DashboardPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="dashboard">
      {/* Welcome Section */}
      <motion.div
        className="dashboard-welcome"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div>
          <h1 className="dashboard-greeting">
            Welcome back, {user?.firstName}! 👋
          </h1>
          <p className="dashboard-date">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
        <div className="dashboard-status">
          <Activity size={14} />
          <span>System operational</span>
        </div>
      </motion.div>

      {/* KPI Cards */}
      <div className="dashboard-kpis">
        {kpiData.map((kpi, i) => (
          <motion.div
            key={kpi.title}
            className="kpi-card glass"
            custom={i}
            initial="hidden"
            animate="visible"
            variants={cardVariants}
          >
            <div className="kpi-header">
              <span className="kpi-title">{kpi.title}</span>
              <div
                className="kpi-icon"
                style={{ background: `${kpi.color}15`, color: kpi.color }}
              >
                {kpi.icon}
              </div>
            </div>
            <div className="kpi-value">{kpi.value}</div>
            <div className={`kpi-change ${kpi.trend}`}>
              {kpi.trend === 'up' ? (
                <ArrowUpRight size={14} />
              ) : (
                <ArrowDownRight size={14} />
              )}
              <span>{kpi.change}</span>
              <span className="kpi-period">vs last month</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Activity & Charts Section */}
      <div className="dashboard-grid">
        <motion.div
          className="dashboard-card glass"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h3 className="dashboard-card-title">Occupancy Overview</h3>
          <div className="dashboard-placeholder">
            <p>Charts will populate once data is available</p>
            <p className="dashboard-placeholder-sub">
              Connect your MongoDB database to see real-time analytics
            </p>
          </div>
        </motion.div>

        <motion.div
          className="dashboard-card glass"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <h3 className="dashboard-card-title">Recent Activity</h3>
          <div className="dashboard-placeholder">
            <p>Activity feed will appear here</p>
            <p className="dashboard-placeholder-sub">
              All user actions and system events are tracked
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default DashboardPage;
