import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import toast from 'react-hot-toast';
import {
  Calendar,
  Clock,
  Edit3,
  Plus,
  Power,
  Save,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import '../RestaurantPages.css';

interface WeeklyDay {
  day: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  lastOrderCutoffMinutes: number;
  is24Hours: boolean;
}

interface SpecialDate {
  id?: string;
  _id?: string;
  date: string;
  label: string;
  isOpen: boolean;
  openTime?: string;
  closeTime?: string;
}

const DAY_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const GHANA_HOLIDAYS = [
  { label: 'Independence Day', month: 3, day: 6 },
  { label: 'Republic Day', month: 7, day: 1 },
  { label: 'Christmas Day', month: 12, day: 25 },
  { label: 'Boxing Day', month: 12, day: 26 },
];

const emptySpecialForm = {
  date: '',
  label: '',
  isOpen: false,
  openTime: '08:00',
  closeTime: '22:00',
};

function formatCountdown(target?: string | Date | null, nowMs = Date.now()) {
  if (!target) return '—';
  const diff = new Date(target).getTime() - nowMs;
  if (diff <= 0) return 'now';
  const totalMinutes = Math.floor(diff / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

function formatRelative(date?: string | Date | null, nowMs = Date.now()) {
  if (!date) return 'Never';
  const diff = nowMs - new Date(date).getTime();
  if (diff < 60000) return 'Just now';
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(date).toLocaleString();
}

export default function OperatingHoursPage() {
  const queryClient = useQueryClient();
  const [localSchedule, setLocalSchedule] = useState<WeeklyDay[] | null>(null);
  const [isEditingSchedule, setIsEditingSchedule] = useState(false);
  const [threshold, setThreshold] = useState<number | null>(null);
  const [pauseDuration, setPauseDuration] = useState(15);
  const [customPauseMinutes, setCustomPauseMinutes] = useState(45);
  const [pauseReason, setPauseReason] = useState("We are temporarily busy, back soon!");
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [showSpecialModal, setShowSpecialModal] = useState(false);
  const [editingSpecialId, setEditingSpecialId] = useState<string | null>(null);
  const [specialForm, setSpecialForm] = useState(emptySpecialForm);
  const [showPastSpecials, setShowPastSpecials] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const { data: config, isLoading } = useQuery({
    queryKey: ['adminOperatingHours'],
    queryFn: async () => {
      const res = await api.get('/restaurant/admin/operating-hours');
      return res.data.data.operatingHours;
    },
  });

  const { data: status } = useQuery({
    queryKey: ['adminRestaurantStatus'],
    queryFn: async () => {
      const res = await api.get('/restaurant/public/operating-hours/status');
      return res.data.data;
    },
    refetchInterval: 15000,
  });

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const sortedSchedule = useMemo(() => {
    if (!config?.weeklySchedule?.length) return [];
    return [...config.weeklySchedule].sort(
      (a: WeeklyDay, b: WeeklyDay) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day)
    );
  }, [config]);

  const schedule = isEditingSchedule && localSchedule ? localSchedule : sortedSchedule;
  const openingSoonThreshold = threshold ?? config?.openingSoonThresholdMinutes ?? 30;

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['adminOperatingHours'] });
    queryClient.invalidateQueries({ queryKey: ['adminRestaurantStatus'] });
  };

  const updateConfig = useMutation({
    mutationFn: async (payload: Record<string, unknown>) =>
      api.put('/restaurant/admin/operating-hours', payload),
    onSuccess: () => {
      toast.success('Schedule saved. Changes take effect immediately.');
      invalidateAll();
      setIsEditingSchedule(false);
      setLocalSchedule(null);
      setThreshold(null);
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to update schedule');
    },
  });

  const setOverride = useMutation({
    mutationFn: async (isOpen: boolean) =>
      api.post('/restaurant/admin/operating-hours/manual-override', { isOpen }),
    onSuccess: () => {
      toast.success('Manual override applied');
      invalidateAll();
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to apply override');
    },
  });

  const clearOverride = useMutation({
    mutationFn: async () => api.delete('/restaurant/admin/operating-hours/manual-override'),
    onSuccess: () => {
      toast.success('Returned to automatic schedule');
      invalidateAll();
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to clear override');
    },
  });

  const pauseOrders = useMutation({
    mutationFn: async (payload: { durationMinutes: number; reason: string }) =>
      api.post('/restaurant/admin/operating-hours/pause', payload),
    onSuccess: () => {
      toast.success('Orders paused');
      setShowPauseModal(false);
      invalidateAll();
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to pause orders');
    },
  });

  const cancelPause = useMutation({
    mutationFn: async () => api.delete('/restaurant/admin/operating-hours/pause'),
    onSuccess: () => {
      toast.success('Orders resumed');
      invalidateAll();
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to resume orders');
    },
  });

  const saveSpecialDate = useMutation({
    mutationFn: async () => {
      const payload = {
        date: specialForm.date,
        label: specialForm.label,
        isOpen: specialForm.isOpen,
        openTime: specialForm.isOpen ? specialForm.openTime : undefined,
        closeTime: specialForm.isOpen ? specialForm.closeTime : undefined,
      };
      if (editingSpecialId) {
        return api.put(`/restaurant/admin/operating-hours/special-dates/${editingSpecialId}`, payload);
      }
      return api.post('/restaurant/admin/operating-hours/special-dates', payload);
    },
    onSuccess: () => {
      toast.success(editingSpecialId ? 'Special date updated' : 'Special date added');
      setShowSpecialModal(false);
      setEditingSpecialId(null);
      setSpecialForm(emptySpecialForm);
      invalidateAll();
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to save special date');
    },
  });

  const deleteSpecialDate = useMutation({
    mutationFn: async (dateId: string) =>
      api.delete(`/restaurant/admin/operating-hours/special-dates/${dateId}`),
    onSuccess: () => {
      toast.success('Special date removed');
      invalidateAll();
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to delete special date');
    },
  });

  const specialDates = useMemo(() => {
    const list = (config?.specialDates || []).map((entry: SpecialDate) => ({
      ...entry,
      id: entry.id || entry._id,
    }));
    return list.sort(
      (a: SpecialDate, b: SpecialDate) =>
        new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [config]);

  const upcomingSpecials = specialDates.filter(
    (entry: SpecialDate) => new Date(entry.date).getTime() >= new Date().setHours(0, 0, 0, 0)
  );
  const pastSpecials = specialDates.filter(
    (entry: SpecialDate) => new Date(entry.date).getTime() < new Date().setHours(0, 0, 0, 0)
  );

  const statusLabel =
    status?.operatingStatus === 'paused'
      ? 'PAUSED'
      : status?.operatingStatus === 'opening_soon'
        ? 'OPENING SOON'
        : status?.isOpen
          ? 'OPEN'
          : 'CLOSED';

  const statusClass =
    status?.operatingStatus === 'paused'
      ? 'rp-tag--warning'
      : status?.operatingStatus === 'opening_soon'
        ? 'rp-tag--pending'
        : status?.isOpen
          ? 'rp-tag--confirmed'
          : 'rp-tag--cancelled';

  const pauseProgress = (() => {
    if (!status?.isTemporarilyPaused || !status.pauseResumesAt || !config?.temporaryPause?.pausedAt) {
      return 0;
    }
    const start = new Date(config.temporaryPause.pausedAt).getTime();
    const end = new Date(status.pauseResumesAt).getTime();
    if (end <= start) return 100;
    return Math.min(100, Math.max(0, ((nowMs - start) / (end - start)) * 100));
  })();

  const todayPreview = status?.todaySchedule;

  const updateDay = (idx: number, patch: Partial<WeeklyDay>) => {
    setLocalSchedule((prev) => {
      const base = prev || sortedSchedule;
      return base.map((day, dayIdx) => (dayIdx === idx ? { ...day, ...patch } : day));
    });
  };

  const beginEditingSchedule = () => {
    setLocalSchedule(sortedSchedule.map((day) => ({ ...day })));
    setIsEditingSchedule(true);
  };

  const cancelEditingSchedule = () => {
    setIsEditingSchedule(false);
    setLocalSchedule(null);
  };

  const openSpecialModal = (entry?: SpecialDate) => {
    if (entry) {
      setEditingSpecialId(entry.id || entry._id || null);
      setSpecialForm({
        date: new Date(entry.date).toISOString().slice(0, 10),
        label: entry.label,
        isOpen: entry.isOpen,
        openTime: entry.openTime || '08:00',
        closeTime: entry.closeTime || '22:00',
      });
    } else {
      setEditingSpecialId(null);
      setSpecialForm(emptySpecialForm);
    }
    setShowSpecialModal(true);
  };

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
                Live Status: <span className={`rp-tag ${statusClass}`}>{statusLabel}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="rp-stats-grid">
        <div className="rp-stat-card">
          <div className={`rp-stat-icon ${status?.isOpen ? 'rp-accent--green' : 'rp-accent--orange'}`}>
            <Store size={20} />
          </div>
          <div className="rp-stat-info">
            <span className="rp-stat-label">Current Status</span>
            <span className="rp-stat-value">{statusLabel}</span>
          </div>
        </div>
        <div className="rp-stat-card">
          <div className="rp-stat-icon rp-accent--gold">
            <Clock size={20} />
          </div>
          <div className="rp-stat-info">
            <span className="rp-stat-label">Next Change</span>
            <span className="rp-stat-value">{formatCountdown(status?.nextChangeAt, nowMs)}</span>
          </div>
        </div>
        <div className="rp-stat-card">
          <div className="rp-stat-icon rp-accent--blue">
            <Power size={20} />
          </div>
          <div className="rp-stat-info">
            <span className="rp-stat-label">Last Auto Update</span>
            <span className="rp-stat-value" style={{ fontSize: '1.1rem' }}>
              {formatRelative(config?.lastAutoUpdate, nowMs)}
            </span>
          </div>
        </div>
      </div>

      <div className="rp-layout-sidebar">
        <div className="rp-stack">
          <div className="rp-card">
            <div className="rp-card-header">
              <h2 className="rp-card-title">
                <Power size={18} className="rp-icon-gold" /> Automatic Schedule Management
              </h2>
            </div>
            <div className="rp-card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 16 }}>
                <div>
                  <p className="rp-text-bold" style={{ color: 'var(--text-primary)' }}>
                    Enable Automation
                  </p>
                  <p className="rp-hint" style={{ fontStyle: 'normal' }}>
                    When enabled, the system opens and closes the kitchen from the schedule below.
                  </p>
                </div>
                <label className="rp-switch">
                  <input
                    type="checkbox"
                    checked={!!config?.autoCloseEnabled}
                    onChange={() =>
                      updateConfig.mutate({ autoCloseEnabled: !config?.autoCloseEnabled })
                    }
                  />
                  <span className="rp-slider" />
                </label>
              </div>

              {!config?.autoCloseEnabled && (
                <div className="rp-dynamic-section" style={{ marginBottom: 16 }}>
                  <p className="rp-text-bold" style={{ marginBottom: 8 }}>
                    You are in manual mode
                  </p>
                  <p className="rp-hint" style={{ fontStyle: 'normal', marginBottom: 12 }}>
                    Remember to open and close the restaurant yourself.
                  </p>
                  <div className="rp-btn-row">
                    <button className="rp-btn rp-btn--primary" onClick={() => setOverride.mutate(true)}>
                      OPEN NOW
                    </button>
                    <button className="rp-btn rp-btn--outline" onClick={() => setOverride.mutate(false)}>
                      CLOSE NOW
                    </button>
                  </div>
                </div>
              )}

              {config?.autoCloseEnabled && (
                <>
                  <p className="rp-label" style={{ marginBottom: 8 }}>
                    Manual Override
                  </p>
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
                </>
              )}
            </div>
          </div>

          <div className="rp-card">
            <div className="rp-card-header">
              <h2 className="rp-card-title">
                <Clock size={18} className="rp-icon-gold" /> Temporary Order Pause
              </h2>
            </div>
            <div className="rp-card-body">
              {status?.isTemporarilyPaused ? (
                <div className="rp-dynamic-section">
                  <p className="rp-text-bold" style={{ color: 'var(--gold)', marginBottom: 4 }}>
                    Orders are paused
                  </p>
                  {status.pauseReason && (
                    <p className="rp-hint" style={{ fontStyle: 'normal', marginBottom: 8 }}>
                      {status.pauseReason}
                    </p>
                  )}
                  <p className="rp-hint" style={{ fontStyle: 'normal', marginBottom: 12 }}>
                    Resumes automatically in {formatCountdown(status.pauseResumesAt, nowMs)}
                  </p>
                  <div
                    style={{
                      height: 8,
                      background: 'var(--border)',
                      marginBottom: 16,
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ width: `${pauseProgress}%`, height: '100%', background: 'var(--gold)' }} />
                  </div>
                  <button className="rp-btn rp-btn--primary" style={{ width: '100%' }} onClick={() => cancelPause.mutate()}>
                    Resume Now
                  </button>
                </div>
              ) : (
                <>
                  <p className="rp-hint" style={{ fontStyle: 'normal', marginBottom: 16 }}>
                    Pause new orders when the kitchen is overwhelmed or during a rush.
                  </p>
                  <button className="rp-btn rp-btn--outline" style={{ width: '100%' }} onClick={() => setShowPauseModal(true)}>
                    Pause Orders
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="rp-card">
            <div className="rp-card-header">
              <h2 className="rp-card-title">
                <Clock size={18} className="rp-icon-gold" /> Opening Soon Threshold
              </h2>
            </div>
            <div className="rp-card-body">
              <div className="rp-form-group">
                <label className="rp-label">Minutes before open</label>
                <input
                  type="number"
                  min={0}
                  max={240}
                  className="rp-input"
                  value={openingSoonThreshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                />
                <p className="rp-hint">Customers see “Opening Soon” this many minutes before open time.</p>
              </div>
              <button
                className="rp-btn rp-btn--primary"
                style={{ marginTop: 12 }}
                onClick={() => updateConfig.mutate({ openingSoonThresholdMinutes: openingSoonThreshold })}
              >
                Save Threshold
              </button>
            </div>
          </div>
        </div>

        <div className="rp-stack">
          <div className="rp-card">
            <div className="rp-card-header">
              <h2 className="rp-card-title">
                <Calendar size={18} className="rp-icon-gold" /> Regular Operating Hours
              </h2>
              {isEditingSchedule ? (
                <div className="rp-header-actions">
                  <button className="rp-btn rp-btn--ghost rp-btn--sm" onClick={cancelEditingSchedule}>
                    <X size={14} /> Cancel
                  </button>
                  <button
                    className="rp-btn rp-btn--primary rp-btn--sm"
                    onClick={() => updateConfig.mutate({ weeklySchedule: schedule })}
                  >
                    <Save size={14} /> Save Schedule
                  </button>
                </div>
              ) : (
                <button className="rp-btn rp-btn--outline rp-btn--sm" onClick={beginEditingSchedule}>
                  <Edit3 size={14} /> Edit
                </button>
              )}
            </div>
            <div className="rp-card-body">
              <div className="rp-schedule-list">
                {schedule.map((day, idx) => (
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
                            onChange={(e) => updateDay(idx, { isOpen: e.target.checked })}
                          />
                          Open
                        </label>
                        <label className="rp-check-label">
                          <input
                            type="checkbox"
                            checked={day.is24Hours}
                            disabled={!day.isOpen}
                            onChange={(e) => updateDay(idx, { is24Hours: e.target.checked })}
                          />
                          24 Hours
                        </label>
                        {day.isOpen && !day.is24Hours && (
                          <>
                            <input
                              type="time"
                              className="rp-input rp-input--sm"
                              value={day.openTime}
                              onChange={(e) => updateDay(idx, { openTime: e.target.value })}
                            />
                            <span className="rp-schedule-meta">to</span>
                            <input
                              type="time"
                              className="rp-input rp-input--sm"
                              value={day.closeTime}
                              onChange={(e) => updateDay(idx, { closeTime: e.target.value })}
                            />
                            <div className="rp-form-group">
                              <label className="rp-schedule-meta">Cutoff (mins)</label>
                              <input
                                type="number"
                                min={0}
                                max={120}
                                className="rp-input rp-input--sm"
                                value={day.lastOrderCutoffMinutes}
                                onChange={(e) =>
                                  updateDay(idx, { lastOrderCutoffMinutes: Number(e.target.value) })
                                }
                              />
                            </div>
                          </>
                        )}
                        {day.isOpen && day.is24Hours && <span className="rp-tag rp-tag--confirmed">All Day</span>}
                      </div>
                    ) : (
                      <div className="rp-schedule-fields" style={{ justifyContent: 'flex-end' }}>
                        {!day.isOpen ? (
                          <span className="rp-tag rp-tag--cancelled">Closed</span>
                        ) : day.is24Hours ? (
                          <span className="rp-tag rp-tag--confirmed">Open 24 Hours</span>
                        ) : (
                          <>
                            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                              {day.openTime} – {day.closeTime}
                            </span>
                            <span className="rp-schedule-meta">
                              Last order: {day.lastOrderCutoffMinutes}m before
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <p className="rp-hint" style={{ marginTop: 16 }}>
                Timezone: {config?.timezone || 'Africa/Accra'}
              </p>
            </div>
          </div>

          <div className="rp-card">
            <div className="rp-card-header">
              <h2 className="rp-card-title">
                <Calendar size={18} className="rp-icon-gold" /> Holiday & Special Date Overrides
              </h2>
              <button className="rp-btn rp-btn--primary rp-btn--sm" onClick={() => openSpecialModal()}>
                <Plus size={14} /> Add Special Date
              </button>
            </div>
            <div className="rp-card-body">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {GHANA_HOLIDAYS.map((holiday) => {
                  const year = new Date().getFullYear();
                  const date = `${year}-${String(holiday.month).padStart(2, '0')}-${String(holiday.day).padStart(2, '0')}`;
                  return (
                    <button
                      key={holiday.label}
                      className="rp-btn rp-btn--outline rp-btn--sm"
                      onClick={() => {
                        setEditingSpecialId(null);
                        setSpecialForm({
                          date,
                          label: holiday.label,
                          isOpen: false,
                          openTime: '08:00',
                          closeTime: '22:00',
                        });
                        setShowSpecialModal(true);
                      }}
                    >
                      {holiday.label}
                    </button>
                  );
                })}
              </div>

              {upcomingSpecials.length === 0 ? (
                <div className="rp-empty-sm">No upcoming special dates.</div>
              ) : (
                <div className="rp-stack" style={{ gap: 12 }}>
                  {upcomingSpecials.map((entry: SpecialDate) => (
                    <div key={entry.id} className="rp-schedule-row">
                      <div>
                        <div className="rp-text-bold" style={{ color: 'var(--text-primary)' }}>
                          {entry.label}
                        </div>
                        <div className="rp-hint" style={{ fontStyle: 'normal' }}>
                          {new Date(entry.date).toLocaleDateString()} ·{' '}
                          {entry.isOpen
                            ? `${entry.openTime || '08:00'} – ${entry.closeTime || '22:00'}`
                            : 'Closed'}
                        </div>
                      </div>
                      <div className="rp-action-group">
                        <span className={`rp-tag ${entry.isOpen ? 'rp-tag--confirmed' : 'rp-tag--cancelled'}`}>
                          {entry.isOpen ? 'Open' : 'Closed'}
                        </span>
                        <button className="rp-icon-btn" onClick={() => openSpecialModal(entry)}>
                          <Edit3 size={14} />
                        </button>
                        <button
                          className="rp-icon-btn rp-icon-btn--danger"
                          onClick={() => entry.id && deleteSpecialDate.mutate(entry.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {pastSpecials.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <button className="rp-link-btn" onClick={() => setShowPastSpecials((value) => !value)}>
                    {showPastSpecials ? 'Hide' : 'Show'} {pastSpecials.length} past dates
                  </button>
                  {showPastSpecials && (
                    <div className="rp-stack" style={{ gap: 8, marginTop: 12 }}>
                      {pastSpecials.map((entry: SpecialDate) => (
                        <div key={entry.id} className="rp-schedule-row rp-schedule-row--closed">
                          <div>
                            <div className="rp-text-bold">{entry.label}</div>
                            <div className="rp-hint" style={{ fontStyle: 'normal' }}>
                              {new Date(entry.date).toLocaleDateString()}
                            </div>
                          </div>
                          <button
                            className="rp-icon-btn rp-icon-btn--danger"
                            onClick={() => entry.id && deleteSpecialDate.mutate(entry.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="rp-card">
            <div className="rp-card-header">
              <h2 className="rp-card-title">
                <Clock size={18} className="rp-icon-gold" /> Today's Schedule Preview
              </h2>
            </div>
            <div className="rp-card-body">
              {todayPreview?.isSpecialDate && (
                <p className="rp-hint" style={{ fontStyle: 'normal', marginBottom: 12 }}>
                  Special date override active: {todayPreview.label}
                </p>
              )}
              {!todayPreview?.isOpen ? (
                <div className="rp-empty-sm">Closed today</div>
              ) : todayPreview?.is24Hours ? (
                <div className="rp-empty-sm">Open all day</div>
              ) : (
                <div className="rp-dynamic-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <span>Open {status?.openTime || todayPreview.openTime}</span>
                    <span>Last orders {status?.lastOrderTime || '—'}</span>
                    <span>Close {status?.closeTime || todayPreview.closeTime}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showPauseModal && (
        <div className="rp-modal-overlay" onClick={() => setShowPauseModal(false)}>
          <div className="rp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rp-modal-header">
              <h2 className="rp-modal-title">How long do you need?</h2>
              <button className="rp-icon-btn" onClick={() => setShowPauseModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="rp-modal-body">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {[15, 30, 60, 90].map((mins) => (
                  <button
                    key={mins}
                    className={`rp-btn rp-btn--sm ${pauseDuration === mins ? 'rp-btn--primary' : 'rp-btn--outline'}`}
                    onClick={() => setPauseDuration(mins)}
                  >
                    {mins} min
                  </button>
                ))}
                <button
                  className={`rp-btn rp-btn--sm ${pauseDuration === -1 ? 'rp-btn--primary' : 'rp-btn--outline'}`}
                  onClick={() => setPauseDuration(-1)}
                >
                  Custom
                </button>
              </div>
              {pauseDuration === -1 && (
                <div className="rp-form-group">
                  <label className="rp-label">Custom minutes</label>
                  <input
                    type="number"
                    min={1}
                    max={480}
                    className="rp-input"
                    value={customPauseMinutes}
                    onChange={(e) => setCustomPauseMinutes(Number(e.target.value))}
                  />
                </div>
              )}
              <div className="rp-form-group">
                <label className="rp-label">Reason (shown to customers)</label>
                <input
                  type="text"
                  className="rp-input"
                  value={pauseReason}
                  onChange={(e) => setPauseReason(e.target.value)}
                />
              </div>
            </div>
            <div className="rp-modal-footer">
              <button className="rp-btn rp-btn--ghost" onClick={() => setShowPauseModal(false)}>
                Cancel
              </button>
              <button
                className="rp-btn rp-btn--primary"
                onClick={() =>
                  pauseOrders.mutate({
                    durationMinutes: pauseDuration === -1 ? customPauseMinutes : pauseDuration,
                    reason: pauseReason,
                  })
                }
              >
                Pause Orders for {pauseDuration === -1 ? customPauseMinutes : pauseDuration} minutes
              </button>
            </div>
          </div>
        </div>
      )}

      {showSpecialModal && (
        <div className="rp-modal-overlay" onClick={() => setShowSpecialModal(false)}>
          <div className="rp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rp-modal-header">
              <h2 className="rp-modal-title">
                {editingSpecialId ? 'Edit Special Date' : 'Add Special Date'}
              </h2>
              <button className="rp-icon-btn" onClick={() => setShowSpecialModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="rp-modal-body">
              <div className="rp-form-group">
                <label className="rp-label">Date</label>
                <input
                  type="date"
                  className="rp-input"
                  value={specialForm.date}
                  onChange={(e) => setSpecialForm((prev) => ({ ...prev, date: e.target.value }))}
                />
              </div>
              <div className="rp-form-group">
                <label className="rp-label">Label</label>
                <input
                  type="text"
                  className="rp-input"
                  value={specialForm.label}
                  onChange={(e) => setSpecialForm((prev) => ({ ...prev, label: e.target.value }))}
                  placeholder="Christmas Day"
                />
              </div>
              <label className="rp-check-label">
                <input
                  type="checkbox"
                  checked={specialForm.isOpen}
                  onChange={(e) => setSpecialForm((prev) => ({ ...prev, isOpen: e.target.checked }))}
                />
                Open on this date
              </label>
              {specialForm.isOpen && (
                <div className="rp-form-row">
                  <div className="rp-form-group">
                    <label className="rp-label">Open Time</label>
                    <input
                      type="time"
                      className="rp-input"
                      value={specialForm.openTime}
                      onChange={(e) => setSpecialForm((prev) => ({ ...prev, openTime: e.target.value }))}
                    />
                  </div>
                  <div className="rp-form-group">
                    <label className="rp-label">Close Time</label>
                    <input
                      type="time"
                      className="rp-input"
                      value={specialForm.closeTime}
                      onChange={(e) => setSpecialForm((prev) => ({ ...prev, closeTime: e.target.value }))}
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="rp-modal-footer">
              <button className="rp-btn rp-btn--ghost" onClick={() => setShowSpecialModal(false)}>
                Cancel
              </button>
              <button className="rp-btn rp-btn--primary" onClick={() => saveSpecialDate.mutate()}>
                Save Special Date
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
