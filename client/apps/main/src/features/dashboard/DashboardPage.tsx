import { motion } from 'framer-motion';
import {
  Users,
  BedDouble,
  Wallet,
  ShoppingCart,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Wrench,
  ClipboardList,
  CalendarCheck,
  MessageSquare,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { useAuthStore } from '../../stores/authStore';
import './Dashboard.css';

interface KPICardData {
  title: string;
  value: string;
  change: string;
  trend: 'up' | 'down';
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

const kpiData: KPICardData[] = [
  {
    title: 'Total Tenants',
    value: '—',
    change: '—',
    trend: 'up',
    icon: <Users size={20} />,
    color: 'var(--gold)',
    bgColor: 'var(--gold-muted)',
  },
  {
    title: 'Rooms Occupied',
    value: '—',
    change: '—',
    trend: 'up',
    icon: <BedDouble size={20} />,
    color: 'var(--success)',
    bgColor: 'var(--success-bg)',
  },
  {
    title: 'Revenue (Month)',
    value: '—',
    change: '—',
    trend: 'up',
    icon: <Wallet size={20} />,
    color: 'var(--info)',
    bgColor: 'var(--info-bg)',
  },
  {
    title: 'Active Orders',
    value: '—',
    change: '—',
    trend: 'down',
    icon: <ShoppingCart size={20} />,
    color: 'var(--warning)',
    bgColor: 'var(--warning-bg)',
  },
];

interface QuickStatData {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

const quickStats: QuickStatData[] = [
  {
    label: 'Maintenance',
    value: '—',
    icon: <Wrench size={20} />,
    color: 'var(--warning)',
    bgColor: 'var(--warning-bg)',
  },
  {
    label: 'Complaints',
    value: '—',
    icon: <ClipboardList size={20} />,
    color: 'var(--danger)',
    bgColor: 'var(--danger-bg)',
  },
  {
    label: 'Check-ins Today',
    value: '—',
    icon: <CalendarCheck size={20} />,
    color: 'var(--success)',
    bgColor: 'var(--success-bg)',
  },
];

interface ActivityItem {
  text: string;
  time: string;
}

const recentActivity: ActivityItem[] = [
  { text: 'System initialized — awaiting data connection', time: 'Just now' },
  { text: 'Dashboard module loaded successfully', time: '1 min ago' },
  { text: 'Authentication service connected', time: '2 min ago' },
  { text: 'All modules operational', time: '3 min ago' },
];

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.08,
      duration: 0.5,
      ease: 'circOut' as any,
    },
  }),
};

const DashboardPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);

  const { data: smsBalanceData } = useQuery({
    queryKey: ['sms-balance'],
    queryFn: async () => {
      const res = await api.get('/admin/sms/balance');
      return res.data.data.balance;
    },
    refetchInterval: 60000, // Refresh every minute
  });

  const smsBalance = smsBalanceData !== undefined && smsBalanceData !== null ? String(smsBalanceData) : '—';
  const isSmsLow = smsBalanceData !== undefined && smsBalanceData !== null && Number(smsBalanceData) < 100;

  const dynamicQuickStats = [
    ...quickStats,
    {
      label: 'SMS Balance',
      value: smsBalance,
      icon: <MessageSquare size={20} />,
      color: isSmsLow ? 'var(--danger)' : 'var(--info)',
      bgColor: isSmsLow ? 'var(--danger-bg)' : 'var(--info-bg)',
    }
  ];

  return (
    <div className="dashboard">
      {/* Welcome Section */}
      <motion.div
        className="dashboard-welcome"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="dashboard-welcome-text">
          <h1 className="dashboard-greeting">
            Welcome back, <span>{user?.firstName}</span>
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
            className="kpi-card"
            custom={i}
            initial="hidden"
            animate="visible"
            variants={cardVariants}
          >
            <div className="kpi-header">
              <span className="kpi-title">{kpi.title}</span>
              <div
                className="kpi-icon"
                style={{ background: kpi.bgColor, color: kpi.color }}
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

      {/* Quick Stats */}
      <div className="dashboard-quick-stats">
        {dynamicQuickStats.map((stat, i) => (
          <motion.div
            key={stat.label}
            className="quick-stat"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.08, duration: 0.4 }}
          >
            <div
              className="quick-stat-icon"
              style={{ background: stat.bgColor, color: stat.color }}
            >
              {stat.icon}
            </div>
            <div className="quick-stat-info">
              <span className="quick-stat-label">{stat.label}</span>
              <span className="quick-stat-value" style={{ color: stat.label === 'SMS Balance' && isSmsLow ? 'var(--danger)' : 'inherit' }}>{stat.value}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Activity & Charts Section */}
      <div className="dashboard-grid">
        <motion.div
          className="dashboard-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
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
          className="dashboard-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <h3 className="dashboard-card-title">Recent Activity</h3>
          <div className="activity-list">
            {recentActivity.map((item, i) => (
              <div key={i} className="activity-item">
                <div className="activity-dot" />
                <div className="activity-content">
                  <p className="activity-text">{item.text}</p>
                  <span className="activity-time">{item.time}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default DashboardPage;
