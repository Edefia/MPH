import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import toast from 'react-hot-toast';
import { Clock, Calendar, Power, Edit3, X, Save } from 'lucide-react';
import './OperatingHoursPage.css';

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
  date: string;
  label: string;
  isOpen: boolean;
  openTime?: string;
  closeTime?: string;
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
    refetchInterval: 30000, // Refresh every 30s
  });

  const updateConfig = useMutation({
    mutationFn: async (payload: any) => {
      return api.put('/admin/operating-hours', payload);
    },
    onSuccess: () => {
      toast.success('Operating hours updated');
      queryClient.invalidateQueries({ queryKey: ['adminOperatingHours'] });
    },
    onError: () => toast.error('Failed to update')
  });

  const setOverride = useMutation({
    mutationFn: async (isOpen: boolean) => {
      return api.post('/admin/operating-hours/manual-override', { isOpen });
    },
    onSuccess: () => {
      toast.success('Manual override applied');
      queryClient.invalidateQueries({ queryKey: ['adminRestaurantStatus'] });
    }
  });

  const clearOverride = useMutation({
    mutationFn: async () => {
      return api.delete('/admin/operating-hours/manual-override');
    },
    onSuccess: () => {
      toast.success('Manual override cleared');
      queryClient.invalidateQueries({ queryKey: ['adminRestaurantStatus'] });
    }
  });

  const pauseOrders = useMutation({
    mutationFn: async (payload: { durationMinutes: number, reason: string }) => {
      return api.post('/admin/operating-hours/pause', payload);
    },
    onSuccess: () => {
      toast.success('Orders paused');
      queryClient.invalidateQueries({ queryKey: ['adminRestaurantStatus'] });
      queryClient.invalidateQueries({ queryKey: ['adminOperatingHours'] });
    }
  });

  const cancelPause = useMutation({
    mutationFn: async () => {
      return api.delete('/admin/operating-hours/pause');
    },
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
    if (config?.weeklySchedule) {
      setLocalSchedule(config.weeklySchedule);
    }
  }, [config]);

  const handleSaveSchedule = () => {
    updateConfig.mutate({ weeklySchedule: localSchedule });
    setIsEditingSchedule(false);
  };

  const handleToggleAutoClose = () => {
    updateConfig.mutate({ autoCloseEnabled: !config.autoCloseEnabled });
  };

  if (isLoading) return <div className="p-8">Loading...</div>;

  return (
    <div className="operating-hours-container p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-serif text-slate-800">Operating Hours & Status</h1>
          <p className="text-slate-500 mt-1">Manage kitchen availability and automated scheduling</p>
        </div>
        
        {/* Live Status Badge */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-xs text-slate-400 uppercase font-semibold">Live Status</span>
            <span className={`font-bold text-lg ${status?.isOpen ? 'text-green-600' : 'text-red-600'}`}>
              {status?.operatingStatus === 'paused' ? 'PAUSED' :
               status?.operatingStatus === 'opening_soon' ? 'OPENING SOON' :
               status?.isOpen ? 'OPEN' : 'CLOSED'}
            </span>
          </div>
          {status?.isManualOverride && (
            <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full font-semibold">
              Manual Override
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Immediate Controls */}
        <div className="space-y-6">
          
          {/* Main Toggle & Override */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Power className="w-5 h-5 text-indigo-500" /> Auto-Scheduler
            </h2>
            
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="font-medium">Enable Automation</p>
                <p className="text-sm text-slate-500">Automatically open/close based on schedule</p>
              </div>
              <button 
                onClick={handleToggleAutoClose}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${config?.autoCloseEnabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${config?.autoCloseEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <p className="font-medium mb-3">Manual Override</p>
              <div className="flex gap-2">
                <button 
                  onClick={() => setOverride.mutate(true)}
                  className="flex-1 bg-green-50 text-green-700 hover:bg-green-100 py-2 rounded-lg font-medium border border-green-200 transition-colors"
                >
                  Force Open
                </button>
                <button 
                  onClick={() => setOverride.mutate(false)}
                  className="flex-1 bg-red-50 text-red-700 hover:bg-red-100 py-2 rounded-lg font-medium border border-red-200 transition-colors"
                >
                  Force Close
                </button>
              </div>
              {status?.isManualOverride && (
                <button 
                  onClick={() => clearOverride.mutate()}
                  className="w-full mt-3 text-sm text-slate-500 hover:text-slate-800 underline"
                >
                  Clear Manual Override
                </button>
              )}
            </div>
          </div>

          {/* Temporary Pause */}
          <div className="bg-white rounded-xl shadow-sm border border-orange-200 p-6">
            <h2 className="text-lg font-semibold mb-2 flex items-center gap-2 text-orange-800">
              <Clock className="w-5 h-5" /> Rush Hour / Pause
            </h2>
            <p className="text-sm text-slate-600 mb-4">Temporarily stop accepting new orders</p>
            
            {status?.isTemporarilyPaused ? (
              <div className="bg-orange-50 rounded-lg p-4 border border-orange-100">
                <p className="font-medium text-orange-800 mb-1">Currently Paused</p>
                <p className="text-sm text-orange-600 mb-3">Reason: {status.pauseReason}</p>
                <button 
                  onClick={() => cancelPause.mutate()}
                  className="w-full bg-orange-600 text-white py-2 rounded-lg font-medium hover:bg-orange-700 transition-colors"
                >
                  Resume Orders Now
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-slate-700">Duration (Minutes)</label>
                  <select 
                    value={pauseDuration} 
                    onChange={e => setPauseDuration(Number(e.target.value))}
                    className="w-full mt-1 border-slate-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                  >
                    <option value={15}>15 Minutes</option>
                    <option value={30}>30 Minutes</option>
                    <option value={60}>1 Hour</option>
                    <option value={120}>2 Hours</option>
                    <option value={999999}>Indefinitely</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Reason shown to customers</label>
                  <input 
                    type="text" 
                    value={pauseReason}
                    onChange={e => setPauseReason(e.target.value)}
                    className="w-full mt-1 border-slate-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                  />
                </div>
                <button 
                  onClick={() => pauseOrders.mutate({ durationMinutes: pauseDuration, reason: pauseReason })}
                  className="w-full bg-orange-100 text-orange-700 hover:bg-orange-200 py-2 rounded-lg font-medium border border-orange-300 transition-colors mt-2"
                >
                  Pause Orders
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Weekly Schedule */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-500" /> Weekly Schedule
              </h2>
              {isEditingSchedule ? (
                <div className="flex gap-2">
                  <button onClick={() => setIsEditingSchedule(false)} className="text-slate-500 hover:text-slate-700 flex items-center gap-1 text-sm"><X className="w-4 h-4"/> Cancel</button>
                  <button onClick={handleSaveSchedule} className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 text-sm font-medium"><Save className="w-4 h-4"/> Save</button>
                </div>
              ) : (
                <button onClick={() => setIsEditingSchedule(true)} className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 text-sm font-medium"><Edit3 className="w-4 h-4"/> Edit</button>
              )}
            </div>

            <div className="space-y-4">
              {localSchedule.map((day, idx) => (
                <div key={day.day} className={`flex items-center justify-between p-3 rounded-lg border ${day.isOpen ? 'border-slate-200 bg-slate-50' : 'border-red-100 bg-red-50/50 opacity-75'}`}>
                  <div className="flex items-center gap-4 w-32">
                    <span className="capitalize font-medium text-slate-700">{day.day}</span>
                  </div>
                  
                  {isEditingSchedule ? (
                    <div className="flex-1 flex items-center gap-4">
                      <label className="flex items-center gap-2 text-sm text-slate-600">
                        <input type="checkbox" checked={day.isOpen} onChange={e => {
                          const newSched = [...localSchedule];
                          newSched[idx].isOpen = e.target.checked;
                          setLocalSchedule(newSched);
                        }} />
                        Open
                      </label>
                      
                      {day.isOpen && (
                        <>
                          <input 
                            type="time" 
                            value={day.openTime} 
                            onChange={e => {
                              const newSched = [...localSchedule];
                              newSched[idx].openTime = e.target.value;
                              setLocalSchedule(newSched);
                            }}
                            className="border border-slate-300 rounded p-1 text-sm"
                          />
                          <span className="text-slate-400">to</span>
                          <input 
                            type="time" 
                            value={day.closeTime} 
                            onChange={e => {
                              const newSched = [...localSchedule];
                              newSched[idx].closeTime = e.target.value;
                              setLocalSchedule(newSched);
                            }}
                            className="border border-slate-300 rounded p-1 text-sm"
                          />
                          <div className="ml-auto flex flex-col">
                            <label className="text-xs text-slate-500">Cutoff (mins)</label>
                            <input 
                              type="number" 
                              value={day.lastOrderCutoffMinutes} 
                              onChange={e => {
                                const newSched = [...localSchedule];
                                newSched[idx].lastOrderCutoffMinutes = Number(e.target.value);
                                setLocalSchedule(newSched);
                              }}
                              className="border border-slate-300 rounded p-1 text-sm w-16"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-end gap-6 text-sm text-slate-600">
                      {day.isOpen ? (
                        <>
                          <span>{day.openTime} - {day.closeTime}</span>
                          <span className="text-slate-400 text-xs text-right w-24">Last order: {day.lastOrderCutoffMinutes}m before</span>
                        </>
                      ) : (
                        <span className="text-red-500 font-medium italic">Closed</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            
            <p className="text-xs text-slate-500 mt-4 italic">
              Changes to the schedule are picked up automatically within 1 minute. Timezone: {config?.timezone || 'Africa/Accra'}.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
