const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api/v1/captive`
  : '/api/v1/captive';

interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}

async function request<T>(url: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

// ─── Public Portal API ──────────────────────────────────────

export const captiveApi = {
  getPlans: () =>
    request<{ plans: Plan[] }>('/plans'),

  login: (body: { phone: string; code: string; clientMac: string; apMac: string; ssidName: string }) =>
    request<LoginResult>('/portal/login', { method: 'POST', body: JSON.stringify(body) }),

  validate: (body: { clientMac: string }) =>
    request<{ authorized: boolean }>('/portal/validate', { method: 'POST', body: JSON.stringify(body) }),

  logout: (body: { phone: string; clientMac: string }) =>
    request('/portal/logout', { method: 'POST', body: JSON.stringify(body) }),

  purchase: (body: { phone: string; planId: string; network: string }) =>
    request<PurchaseResult>('/portal/purchase', { method: 'POST', body: JSON.stringify(body) }),

  verifyPayment: (ref: string) =>
    request<VerifyPaymentResult>(`/portal/payment/${ref}`, { method: 'GET' }),

  activateVoucher: (body: { code: string; phone: string }) =>
    request<ActivateResult>('/portal/activate', { method: 'POST', body: JSON.stringify(body) }),
};

// ─── Types ──────────────────────────────────────────────────

export interface Plan {
  id: string;
  name: string;
  tier: 'basic' | 'standard' | 'premium';
  duration: number;
  price: number;
  deviceLimit: number;
  description: string;
}

export interface LoginResult {
  session: {
    id: string;
    phone: string;
    macAddress: string;
    expiresAt: string;
    plan: string;
    tier: string;
  };
  subscription: {
    startTime: string;
    endTime: string;
    remainingMinutes: number;
  };
}

export interface PurchaseResult {
  reference: string;
  status: string;
  message: string;
}

export interface VerifyPaymentResult {
  success: boolean;
  reference: string;
  status: string;
  message: string;
  voucherCode?: string;
}

export interface ActivateResult {
  subscription: {
    id: string;
    plan: string;
    tier: string;
    startTime: string;
    endTime: string;
    durationText: string;
  };
  message: string;
}
