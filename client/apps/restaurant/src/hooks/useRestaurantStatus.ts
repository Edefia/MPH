import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import api from '@/lib/api';

interface RestaurantStatus {
  isOpen: boolean;
  operatingStatus: 'open' | 'closed' | 'paused' | 'opening_soon';
  nextChangeAt: Date | null;
  openTime: string | null;
  closeTime: string | null;
  lastOrderTime: string | null;
  isTemporarilyPaused: boolean;
  pauseResumesAt: Date | null;
  pauseReason: string | null;
  isManualOverride: boolean;
  openingMessage: string;
  closingMessage: string;
  todaySchedule: any;
}

export function useRestaurantStatus() {
  const queryClient = useQueryClient();
  const [liveStatus, setLiveStatus] = useState<Partial<RestaurantStatus> | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['restaurantStatus'],
    queryFn: async () => {
      const res = await api.get('/operating-hours/status');
      return res.data.data as RestaurantStatus;
    },
    staleTime: 60000,
    refetchInterval: 60000,
  });

  useEffect(() => {
    // Determine the socket URL based on your environment
    const socketUrl = import.meta.env.VITE_API_URL || '';
    const socketInstance = io(socketUrl, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      // Pass a dummy token if needed, or let server handle anonymous connections
    });

    socketInstance.on('connect', () => {
      console.log('Connected to socket for live restaurant status');
      // If we have venue IDs in the future, we could emit 'join-restaurant'
      // socket.emit('join-restaurant', venueId);
    });

    socketInstance.on('operating-hours-updated', (payload: any) => {
      console.log('Received restaurant status change:', payload);
      // Immediately update local state for fast UI response
      setLiveStatus({
        isOpen: payload.isOpen,
        operatingStatus: payload.operatingStatus,
        nextChangeAt: payload.nextChangeAt ? new Date(payload.nextChangeAt) : null,
      });
      // Invalidate the query to fetch the full fresh status from the backend
      queryClient.invalidateQueries({ queryKey: ['restaurantStatus'] });
    });

    return () => {
      socketInstance.disconnect();
    };
  }, [queryClient]);

  const effectiveData = data ? { ...data, ...liveStatus } : null;

  return {
    isOpen: effectiveData?.isOpen ?? false,
    operatingStatus: effectiveData?.operatingStatus ?? 'closed',
    nextChangeAt: effectiveData?.nextChangeAt ?? null,
    isTemporarilyPaused: effectiveData?.isTemporarilyPaused ?? false,
    pauseResumesAt: effectiveData?.pauseResumesAt ?? null,
    pauseReason: effectiveData?.pauseReason ?? null,
    openingMessage: effectiveData?.openingMessage ?? '',
    closingMessage: effectiveData?.closingMessage ?? '',
    isLoading,
    refetch,
    fullData: effectiveData
  };
}
