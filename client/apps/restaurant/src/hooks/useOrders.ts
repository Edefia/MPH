import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type {
  GuestOrderRequest,
  MoolreGuestCheckoutRequest,
  PaymentRequest,
  OrderResponse,
  PaymentResponse,
  TrackOrderResponse,
} from '@/types/restaurant';

export interface MoolreCheckoutStatusData {
  payment: PaymentResponse;
  order: OrderResponse | null;
}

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

export function useSubmitPaymentOtp() {
  return useMutation({
    mutationFn: async ({ orderId, otp }: { orderId: string; otp: string }) => {
      const res = await api.post<{ data: { order: OrderResponse; payment: PaymentResponse } }>(
        `/orders/${orderId}/pay/otp`,
        { otp }
      );
      return res.data.data;
    },
  });
}

/** MoMo: payment before order — kitchen notified only after funds clear */
export function useStartMoolreCheckout() {
  return useMutation({
    mutationFn: async (data: MoolreGuestCheckoutRequest) => {
      const res = await api.post<{ data: { order: OrderResponse | null; payment: PaymentResponse } }>(
        '/checkout/momo',
        data
      );
      return res.data.data;
    },
  });
}

export function useSubmitMoolreCheckoutOtp() {
  return useMutation({
    mutationFn: async ({ paymentRef, otp }: { paymentRef: string; otp: string }) => {
      const res = await api.post<{ data: { order: null; payment: PaymentResponse } }>(
        `/checkout/momo/${encodeURIComponent(paymentRef)}/otp`,
        { otp }
      );
      return res.data.data;
    },
  });
}

export function useMoolreCheckoutStatus(paymentRef: string | null) {
  return useQuery({
    queryKey: ['moolre-checkout', paymentRef],
    queryFn: async () => {
      const res = await api.get<{ data: MoolreCheckoutStatusData }>(
        `/checkout/momo/${encodeURIComponent(paymentRef!)}`
      );
      return res.data.data;
    },
    enabled: !!paymentRef,
    refetchInterval: (query) => {
      const d = query.state.data;
      if (!d) return 3000;
      if (d.payment?.status === 'failed') return false;
      if (d.order) {
        if (d.order.status === 'delivered' || d.order.status === 'cancelled') return false;
        return 5000;
      }
      if (d.payment?.status === 'completed') return false;
      return 3000;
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
    refetchInterval: (query) => {
      const order = query.state.data?.order;
      if (!order) return 5000;
      if (order.status === 'delivered' || order.status === 'cancelled') return false;
      return 5000;
    },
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
