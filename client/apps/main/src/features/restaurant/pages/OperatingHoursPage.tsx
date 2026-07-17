import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import toast from 'react-hot-toast';
import { Clock, Calendar, Power, Edit3, X, Save, Store } from 'lucide-react';
import '../RestaurantPages.css';

interface WeeklyDay {
  day: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  lastOrderCutoffMinutes: number;
  is24Hours: boolean;
}

export default function OperatingHoursPage() {
  const queryClient = useQueryClient();

  const { data: config, isLoading } = useQuery({
    queryKey: ['adminOperatingHours'],
    queryFn: async () => {
      const res = await api.get('/admin/operating-hours');
      return res.data.data.operatingHours;
    }
  });

  const { data: status } = useQuery({
    queryKey: ['adminRestaurantStatus'],
    queryFn: async () => {
      const res = await api.get('/operating-hours/status');
      return res.data.data;
    },
    refetchInterval: 30000,
  });

  const updateConfig = useMutation({
    mutationFn: async (payload: any) => api.put('/admin/operating-hours', payload),
    onSuccess: () => {
      toast.success('Operating hours updated');
      queryClient.invalidateQueries({ queryKey: ['adminOperatingHours'] });
    },
    onError: () => toast.error('Failed to update')
  });

  const setOverride = useMutation({
    mutationFn: async (isOpen: boolean) => api.post('/admin/operating-hours/manual-override', { isOpen }),
    onSuccess: () => {
      toast.success('Manual override applied');
      queryClient.invalidateQueries({ queryKey: ['adminRestaurantStatus'] });
    }
  });

  const clearOverride = useMutation({
    mutationFn: async () => api.delete('/admin/operating-hours/manual-override'),
    onSuccess: () => {
      toast.success('Manual override cleared');
      queryClient.invalidateQueries({ queryKey: ['adminRestaurantStatus'] });
    }
  });

  const pauseOrders = useMutation({
    mutationFn: async (payload: { durationMinutes: number; reason: string }) =>
      api.post('/admin/operating-hours/pause', payload),
    onSuccess: () => {
      toast.success('Orders paused');
      queryClient.invalidateQueries({ queryKey: ['adminRestaurantStatus'] });
      queryClient.invalidateQueries({ queryKey: ['adminOperatingHours'] });
    }
  });

  const cancelPause = useMutation({
    mutationFn: async () => api.delete('/admin/operating-hours/pause'),
    onSuccess: () => {
      toast.success('Pause cancelled');
      queryClient.invalidateQueries({ queryKey: ['adminRestaurantStatus'] });
      queryClient.invalidateQueries({ queryKey: ['adminOperatingHours'] });
    }
  });

  const [localSchedule, setLocalSchedule] = useState<WeeklyDay[]>([]);
  const [isEditingSchedule, setIsEditingSchedule] = useState(false);
  const [pauseDuration, setPauseDuration] = useState(15);
  const [pauseReason, setPauseReason] = useState("We're temporarily busy, back soon!");

  useEffect(() => {
    if (config?.weeklySchedule) setLocalSchedule(config.weeklySchedule);
  }, [config]);

  const handleSaveSchedule = () => {
    updateConfig.mutate({ weeklySchedule: localSchedule });
    setIsEditingSchedule(false);
  };

  const handleToggleAutoClose = () => {
    updateConfig.mutate({ autoCloseEnabled: !config.autoCloseEnabled });
  };

  const statusLabel =
    status?.operatingStatus === 'paused' ? 'PAUSED' :
    status?.operatingStatus === 'opening_soon' ? 'OPENING SOON' :
    status?.isOpen ? 'OPEN' : 'CLOSED';

  if (isLoading) {
    return (
      <div className="rp-page">
        <div className="rp-empty-sm">Loading operating hours...</div>
      </div>
    );
  }

  return (
    <div className="rp-page">
      <div className="rp-page-header">
        <div>
          <h1 className="rp-page-title">Operating Hours & Status</h1>
          <p className="rp-page-subtitle">Manage kitchen availability and automated scheduling</p>
        </div>
        <div className="rp-header-actions">
          <div className="rp-header-badges">
            <div className="rp-header-badge">
              <Store size={16} className={status?.isOpen ? 'rp-text-green' : 'rp-text-red'} />
              <span className="rp-header-badge-text">
                Live Status:{' '}
                <span className={status?.isOpen && status?.operatingStatus !== 'paused' ? 'rp-text-green' : 'rp-text-red'}>
                  {statusLabel}
                </span>
              </span>
              {status?.isManualOverride && (
                <span className="rp-tag rp-tag--warning">Manual Override</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="rp-layout-sidebar">
        <div className="rp-stack">
          <div className="rp-card">
            <div className="rp-card-header">
              <h2 className="rp-card-title">
                <Power size={18} className="rp-icon-gold" /> Auto-Scheduler
              </h2>
            </div>
            <div className="rp-card-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
                <div>
                  <p className="rp-text-bold" style={{ color: 'var(--text-primary)', marginBottom: 2 }}>Enable Automation</p>
                  <p className="rp-hint" style={{ fontStyle: 'normal' }}>Automatically open/close based on schedule</p>
                </div>
                <label className="rp-switch">
                  <input
                    type="checkbox"
                    checked={!!config?.autoCloseEnabled}
                    onChange={handleToggleAutoClose}
                  />
                  <span className="rp-slider" />
                </label>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 'var(--space-4)' }}>
                <p className="rp-label" style={{ marginBottom: 'var(--space-3)' }}>Manual Override</p>
                <div className="rp-btn-row">
                  <button className="rp-btn rp-btn--outline" onClick={() => setOverride.mutate(true)}>
                    Force Open
                  </button>
                  <button className="rp-btn rp-btn--outline" onClick={() => setOverride.mutate(false)}>
                    Force Close
                  </button>
                </div>
                {status?.isManualOverride && (
                  <button className="rp-link-btn" onClick={() => clearOverride.mutate()}>
                    Clear Manual Override
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="rp-card">
            <div className="rp-card-header">
              <h2 className="rp-card-title">
                <Clock size={18} className="rp-icon-gold" /> Rush Hour / Pause
              </h2>
            </div>
            <div className="rp-card-body">
              <p className="rp-hint" style={{ marginBottom: 'var(--space-4)', fontStyle: 'normal' }}>
                Temporarily stop accepting new orders
              </p>

              {status?.isTemporarilyPaused ? (
                <div className="rp-dynamic-section">
                  <p className="rp-text-bold" style={{ color: 'var(--gold)', marginBottom: 4 }}>Currently Paused</p>
                  <p className="rp-hint" style={{ marginBottom: 'var(--space-4)', fontStyle: 'normal' }}>
                    Reason: {status.pauseReason}
                  </p>
                  <button className="rp-btn rp-btn--primary" style={{ width: '100%' }} onClick={() => cancelPause.mutate()}>
                    Resume Orders Now
                  </button>
                </div>
              ) : (
                <div className="rp-stack" style={{ gap: 'var(--space-3)' }}>
                  <div className="rp-form-group">
                    <label className="rp-label">Duration (Minutes)</label>
                    <select
                      className="rp-input"
                      value={pauseDuration}
                      onChange={(e) => setPauseDuration(Number(e.target.value))}
                    >
                      <option value={15}>15 Minutes</option>
                      <option value={30}>30 Minutes</option>
                      <option value={60}>1 Hour</option>
                      <option value={120}>2 Hours</option>
                      <option value={999999}>Indefinitely</option>
                    </select>
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Reason shown to customers</label>
                    <input
                      type="text"
                      className="rp-input"
                      value={pauseReason}
                      onChange={(e) => setPauseReason(e.target.value)}
                    />
                  </div>
                  <button
                    className="rp-btn rp-btn--outline"
                    style={{ width: '100%' }}
                    onClick={() => pauseOrders.mutate({ durationMinutes: pauseDuration, reason: pauseReason })}
                  >
                    Pause Orders
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rp-card">
          <div className="rp-card-header">
            <h2 className="rp-card-title">
              <Calendar size={18} className="rp-icon-gold" /> Weekly Schedule
            </h2>
            {isEditingSchedule ? (
              <div className="rp-header-actions">
                <button className="rp-btn rp-btn--ghost rp-btn--sm" onClick={() => setIsEditingSchedule(false)}>
                  <X size={14} /> Cancel
                </button>
                <button className="rp-btn rp-btn--primary rp-btn--sm" onClick={handleSaveSchedule}>
                  <Save size={14} /> Save
                </button>
              </div>
            ) : (
              <button className="rp-btn rp-btn--outline rp-btn--sm" onClick={() => setIsEditingSchedule(true)}>
                <Edit3 size={14} /> Edit
              </button>
            )}
          </div>
          <div className="rp-card-body">
            <div className="rp-schedule-list">
              {localSchedule.map((day, idx) => (
                <div
                  key={day.day}
                  className={`rp-schedule-row ${!day.isOpen ? 'rp-schedule-row--closed' : ''}`}
                >
                  <span className="rp-schedule-day">{day.day}</span>

                  {isEditingSchedule ? (
                    <div className="rp-schedule-fields">
                      <label className="rp-check-label">
                        <input
                          type="checkbox"
                          checked={day.isOpen}
                          onChange={(e) => {
                            const next = [...localSchedule];
                            next[idx].isOpen = e.target.checked;
                            setLocalSchedule(next);
                          }}
                        />
                        Open
                      </label>
                      {day.isOpen && (
                        <>
                          <input
                            type="time"
                            className="rp-input rp-input--sm"
                            value={day.openTime}
                            onChange={(e) => {
                              const next = [...localSchedule];
                              next[idx].openTime = e.target.value;
                              setLocalSchedule(next);
                            }}
                          />
                          <span className="rp-schedule-meta">to</span>
                          <input
                            type="time"
                            className="rp-input rp-input--sm"
                            value={day.closeTime}
                            onChange={(e) => {
                              const next = [...localSchedule];
                              next[idx].closeTime = e.target.value;
                              setLocalSchedule(next);
                            }}
                          />
                          <div className="rp-form-group" style={{ marginLeft: 'auto' }}>
                            <label className="rp-schedule-meta">Cutoff (mins)</label>
                            <input
                              type="number"
                              className="rp-input rp-input--sm"
                              value={day.lastOrderCutoffMinutes}
                              onChange={(e) => {
                                const next = [...localSchedule];
                                next[idx].lastOrderCutoffMinutes = Number(e.target.value);
                                setLocalSchedule(next);
                              }}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="rp-schedule-fields" style={{ justifyContent: 'flex-end' }}>
                      {day.isOpen ? (
                        <>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                            {day.openTime} – {day.closeTime}
                          </span>
                          <span className="rp-schedule-meta">
                            Last order: {day.lastOrderCutoffMinutes}m before
                          </span>
                        </>
                      ) : (
                        <span className="rp-tag rp-tag--cancelled">Closed</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="rp-hint" style={{ marginTop: 'var(--space-4)' }}>
              Changes to the schedule are picked up automatically within 1 minute. Timezone: {config?.timezone || 'Africa/Accra'}.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
