import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Users, 
  Clock, 
  Search, 
  CheckCircle, 
  XCircle, 
  Mail, 
  Phone,
  Filter,
  MoreVertical,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import api from '@/lib/api';
import './ReservationManager.css';

interface Reservation {
  id: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  specialRequests: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  venue: {
    name: string;
  };
  createdAt: string;
}

export default function ReservationManager() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'confirmed' | 'cancelled'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchReservations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/restaurant/admin/reservations');
      if (res.data.success) {
        setReservations(res.data.data.reservations);
      }
    } catch (error) {
      console.error('Failed to fetch reservations:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const handleUpdateStatus = async (id: string, status: 'confirmed' | 'cancelled') => {
    try {
      const res = await api.patch(`/restaurant/admin/reservations/${id}/status`, { status });
      if (res.status === 200) {
        fetchReservations();
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const filteredReservations = reservations.filter(res => {
    const matchesStatus = filterStatus === 'all' || res.status === filterStatus;
    const matchesSearch = res.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         res.phone.includes(searchTerm);
    return matchesStatus && matchesSearch;
  });

  const stats = {
    total: reservations.length,
    pending: reservations.filter(r => r.status === 'pending').length,
    today: reservations.filter(r => new Date(r.date).toDateString() === new Date().toDateString()).length
  };

  return (
    <div className="res-manager">
      <div className="res-manager__header">
        <div className="res-manager__title-area">
          <h1 className="res-manager__title">Reservations</h1>
          <p className="res-manager__subtitle">Manage guest bookings and table availability</p>
        </div>
        <div className="res-manager__actions">
          <button 
            className={`res-manager__refresh ${refreshing ? 'spinning' : ''}`}
            onClick={() => { setRefreshing(true); fetchReservations(); }}
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      <div className="res-manager__stats">
        <div className="res-card">
          <div className="res-card__icon res-card__icon--blue"><Users size={20} /></div>
          <div className="res-card__content">
            <span className="res-card__label">Total Bookings</span>
            <span className="res-card__value">{stats.total}</span>
          </div>
        </div>
        <div className="res-card">
          <div className="res-card__icon res-card__icon--orange"><Clock size={20} /></div>
          <div className="res-card__content">
            <span className="res-card__label">Pending Requests</span>
            <span className="res-card__value">{stats.pending}</span>
          </div>
        </div>
        <div className="res-card">
          <div className="res-card__icon res-card__icon--green"><Calendar size={20} /></div>
          <div className="res-card__content">
            <span className="res-card__label">Expected Today</span>
            <span className="res-card__value">{stats.today}</span>
          </div>
        </div>
      </div>

      <div className="res-manager__filters">
        <div className="res-tabs">
          {['all', 'pending', 'confirmed', 'cancelled'].map(status => (
            <button 
              key={status}
              className={`res-tab ${filterStatus === status ? 'active' : ''}`}
              onClick={() => setFilterStatus(status as any)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
        <div className="res-search">
          <Search size={18} className="res-search__icon" />
          <input 
            type="text" 
            placeholder="Search name or phone..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="res-manager__table-wrap">
        {loading ? (
          <div className="res-loading">Loading reservations...</div>
        ) : filteredReservations.length === 0 ? (
          <div className="res-empty">No reservations found matching your filters.</div>
        ) : (
          <table className="res-table">
            <thead>
              <tr>
                <th>Guest</th>
                <th>Booking Details</th>
                <th>Party Size</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReservations.map((res) => (
                <tr key={res.id}>
                  <td>
                    <div className="res-guest">
                      <div className="res-guest__name">{res.name}</div>
                      <div className="res-guest__contact">
                        <Phone size={12} /> {res.phone}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="res-details">
                      <div className="res-details__date">
                        {new Date(res.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </div>
                      <div className="res-details__time">{res.time}</div>
                    </div>
                  </td>
                  <td>
                    <div className="res-party">
                      <Users size={14} /> {res.guests} people
                    </div>
                  </td>
                  <td>
                    <span className={`res-status res-status--${res.status}`}>
                      {res.status}
                    </span>
                  </td>
                  <td>
                    <div className="res-actions">
                      {res.status === 'pending' && (
                        <button 
                          className="res-action-btn res-action-btn--confirm"
                          onClick={() => handleUpdateStatus(res.id, 'confirmed')}
                          title="Confirm Reservation"
                        >
                          <CheckCircle size={18} />
                        </button>
                      )}
                      {res.status !== 'cancelled' && (
                        <button 
                          className="res-action-btn res-action-btn--cancel"
                          onClick={() => handleUpdateStatus(res.id, 'cancelled')}
                          title="Cancel Reservation"
                        >
                          <XCircle size={18} />
                        </button>
                      )}
                      <button className="res-action-btn res-action-btn--more">
                        <MoreVertical size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
