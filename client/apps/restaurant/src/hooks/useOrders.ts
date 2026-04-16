import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type { GuestOrderRequest, PaymentRequest, OrderResponse, PaymentResponse, TrackOrderResponse } from '@/types/restaurant';

export function useCreateGuestOrder() {
  return useMutation({
    mutationFn: async (data: GuestOrderRequest) => {
      const res = await api.post<{ data: { order: OrderResponse } }>('/orders', data);
      return res.data.data.order;
    },
  });
}

export function useInitiatePayment() {
  return useMutation({
    mutationFn: async ({ orderId, payment }: { orderId: string; payment: PaymentRequest }) => {
      const res = await api.post<{ data: { order: OrderResponse; payment: PaymentResponse } }>(
        `/orders/${orderId}/pay`,
        payment
      );
      return res.data.data;
    },
  });
}

export function useVerifyPayment(orderId: string | null) {
  return useQuery({
    queryKey: ['payment-status', orderId],
    queryFn: async () => {
      const res = await api.get<{ data: { order: OrderResponse; payment: PaymentResponse } }>(
        `/orders/${orderId}/payment-status`
      );
      return res.data.data;
    },
    enabled: !!orderId,
    refetchInterval: 5000,
  });
}

export function useTrackOrder(orderNumber: string | null, phone: string | null) {
  return useQuery({
    queryKey: ['track-order', orderNumber, phone],
    queryFn: async () => {
      const res = await api.get<{ data: { order: TrackOrderResponse } }>(
        `/orders/track?orderNumber=${orderNumber}&phone=${phone}`
      );
      return res.data.data.order;
    },
    enabled: !!orderNumber && !!phone,
    refetchInterval: 10000,
  });
}
