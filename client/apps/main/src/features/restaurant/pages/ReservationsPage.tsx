import { useState, useEffect } from 'react';
import { Calendar, Users, Clock, Search, CheckCircle, XCircle, Phone, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import '../RestaurantPages.css';

interface Reservation {
  id: string; name: string; email: string; phone: string; date: string; time: string;
  guests: number; specialRequests: string; status: 'pending' | 'confirmed' | 'cancelled';
  venue: { name: string }; createdAt: string;
}

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'cancelled'>('all');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try { const r = await api.get('/restaurant/admin/reservations'); if (r.data.success) setReservations(r.data.data.reservations); }
    catch (e) { console.error(e); } finally { setLoading(false); setRefreshing(false); }
  };
  useEffect(() => { fetch(); }, []);

  const updateStatus = async (id: string, status: 'confirmed' | 'cancelled') => {
    try { await api.patch(`/restaurant/admin/reservations/${id}/status`, { status }); fetch(); } catch (e) { console.error(e); }
  };

  const filtered = reservations.filter(r => {
    const matchStatus = filter === 'all' || r.status === filter;
    const matchSearch = r.name.toLowerCase().includes(search.toLowerCase()) || r.phone.includes(search);
    return matchStatus && matchSearch;
  });

  const stats = {
    total: reservations.length,
    pending: reservations.filter(r => r.status === 'pending').length,
    today: reservations.filter(r => new Date(r.date).toDateString() === new Date().toDateString()).length,
  };

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Reservations</h1>
          <p className="rp-page-subtitle">Manage guest bookings and table availability</p>
        </div>
        <button className={`rp-icon-btn ${refreshing ? 'animate-spin' : ''}`} onClick={() => { setRefreshing(true); fetch(); }}>
          <RefreshCw size={18} />
        </button>
      </div>

      {/* Stats */}
      <div className="rp-stats-grid rp-stats-grid--3">
        <div className="rp-stat-card">
          <div className="rp-stat-icon rp-accent--blue"><Users size={20} /></div>
          <div className="rp-stat-info"><span className="rp-stat-label">Total Bookings</span><span className="rp-stat-value">{stats.total}</span></div>
        </div>
        <div className="rp-stat-card">
          <div className="rp-stat-icon rp-accent--orange"><Clock size={20} /></div>
          <div className="rp-stat-info"><span className="rp-stat-label">Pending</span><span className="rp-stat-value">{stats.pending}</span></div>
        </div>
        <div className="rp-stat-card">
          <div className="rp-stat-icon rp-accent--green"><Calendar size={20} /></div>
          <div className="rp-stat-info"><span className="rp-stat-label">Expected Today</span><span className="rp-stat-value">{stats.today}</span></div>
        </div>
      </div>

      {/* Filters */}
      <div className="rp-card">
        <div className="rp-toolbar">
          <div className="rp-filter-group">
            {(['all', 'pending', 'confirmed', 'cancelled'] as const).map(s => (
              <button key={s} className={`rp-filter-btn ${filter === s ? 'rp-filter-btn--active' : ''}`} onClick={() => setFilter(s)}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
          <div className="rp-search-box">
            <Search size={16} />
            <input type="text" placeholder="Search name or phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="rp-table-wrap">
          {loading ? <div className="rp-text-center rp-py-8">Loading reservations...</div>
          : !filtered.length ? <div className="rp-text-center rp-py-8">No reservations found.</div>
          : (
            <table className="rp-table">
              <thead><tr><th>Guest</th><th>Date & Time</th><th>Party</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.id}>
                    <td>
                      <span className="rp-item-name">{r.name}</span>
                      <div className="rp-item-meta"><Phone size={12} /> {r.phone}</div>
                    </td>
                    <td>
                      <span>{new Date(r.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                      <div className="rp-item-meta">{r.time}</div>
                    </td>
                    <td><span className="rp-party"><Users size={14} /> {r.guests} people</span></td>
                    <td><span className={`rp-tag rp-tag--${r.status}`}>{r.status}</span></td>
                    <td>
                      <div className="rp-action-group">
                        {r.status === 'pending' && (
                          <button className="rp-icon-btn rp-icon-btn--success" onClick={() => updateStatus(r.id, 'confirmed')} title="Confirm">
                            <CheckCircle size={16} />
                          </button>
                        )}
                        {r.status !== 'cancelled' && (
                          <button className="rp-icon-btn rp-icon-btn--danger" onClick={() => updateStatus(r.id, 'cancelled')} title="Cancel">
                            <XCircle size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
