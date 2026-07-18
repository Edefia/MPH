import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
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
  todaySchedule: {
    isOpen: boolean;
    openTime?: string;
    closeTime?: string;
    is24Hours?: boolean;
    isSpecialDate?: boolean;
    label?: string;
  } | null;
}

let statusSocket: Socket | null = null;

function getStatusSocket() {
  if (!statusSocket) {
    const socketUrl = import.meta.env.VITE_API_URL || window.location.origin;
    statusSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });
  }
  return statusSocket;
}

export function useRestaurantStatus() {
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['restaurant-status'],
    queryFn: async () => {
      const res = await api.get('/operating-hours/status');
      return res.data.data as RestaurantStatus;
    },
    staleTime: 60000,
    refetchInterval: 60000,
  });

  useEffect(() => {
    const socket = getStatusSocket();
    const handleStatusChange = (payload: Partial<RestaurantStatus>) => {
      queryClient.setQueryData<RestaurantStatus>(['restaurant-status'], (current) => ({
        ...(current || {
          isOpen: false,
          operatingStatus: 'closed',
          nextChangeAt: null,
          openTime: null,
          closeTime: null,
          lastOrderTime: null,
          isTemporarilyPaused: false,
          pauseResumesAt: null,
          pauseReason: null,
          isManualOverride: false,
          openingMessage: '',
          closingMessage: '',
          todaySchedule: null,
        }),
        ...payload,
        nextChangeAt: payload.nextChangeAt ? new Date(payload.nextChangeAt) : null,
      }));
      queryClient.invalidateQueries({ queryKey: ['restaurant-status'] });
    };

    socket.on('restaurant:status-changed', handleStatusChange);

    return () => {
      socket.off('restaurant:status-changed', handleStatusChange);
    };
  }, [queryClient]);

  return {
    isOpen: data?.isOpen ?? false,
    operatingStatus: data?.operatingStatus ?? 'closed',
    nextChangeAt: data?.nextChangeAt ?? null,
    isTemporarilyPaused: data?.isTemporarilyPaused ?? false,
    pauseResumesAt: data?.pauseResumesAt ?? null,
    pauseReason: data?.pauseReason ?? null,
    openingMessage: data?.openingMessage ?? '',
    closingMessage: data?.closingMessage ?? '',
    isLoading,
    refetch,
    fullData: data
  };
}
