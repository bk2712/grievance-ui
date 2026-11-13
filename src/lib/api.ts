import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { clearToken, getToken } from './auth';
import type {
  AnalyticsOverview,
  DepartmentResponse,
  GrievanceRemarkRequest,
  GrievanceResponse,
  GrievanceStatusUpdateRequest,
  GrievanceSubmitRequest,
  GrievanceSummary,
  LoginRequest,
  LoginResponse,
  PageResponse,
  RegisterRequest,
  RemarkResponse,
  ResetPasswordRequest,
  StatusHistoryEntry,
  UserResponse,
  VerifyOtpRequest,
} from '@/types/api';

/**
 * Axios instance aligned with the Spring backend at /api/v1/*.
 *  - Request interceptor: attaches bearer token, strips Content-Type for FormData.
 *  - Response interceptor: handles 401 (clear + redirect), 429 (log), 5xx (toast).
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getToken();
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    // WHY: the browser must set the multipart boundary itself for FormData.
    if (config.data instanceof FormData) {
      config.headers.delete('Content-Type');
    }
    return config;
  },
  (error) => Promise.reject(error),
);

type ApiErrorHandler = (message: string) => void;
let errorHandler: ApiErrorHandler | null = null;

export function setApiErrorHandler(handler: ApiErrorHandler | null): void {
  errorHandler = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status as number | undefined;
    const data = error?.response?.data;
    const message =
      (data?.detail as string | undefined) ??
      (data?.message as string | undefined) ??
      (error?.message as string | undefined) ??
      'Request failed';

    if (status === 401) {
      clearToken();
      const path = window.location.pathname;
      // WHY: the actual route is /login (see src/app/router.tsx). An earlier bug redirected
      // to /auth/login which doesn't exist — causing a reload loop as the SPA fell through to
      // a route that fired another unauthenticated call.
      if (!path.startsWith('/login')) {
        window.location.href = '/login';
      }
    } else if (status === 429) {
      const retryAfter = error?.response?.headers?.['retry-after'];
      // eslint-disable-next-line no-console
      console.warn('[api] rate limited; retry-after =', retryAfter);
      errorHandler?.('Too many requests. Please slow down.');
    } else if (status && status >= 500) {
      errorHandler?.(`Server error (${status}). Please try again shortly.`);
    } else if (status && status >= 400 && status !== 401) {
      errorHandler?.(message);
    }

    return Promise.reject(error);
  },
);

async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.get<T>(url, config);
  return res.data;
}
async function post<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.post<T>(url, body, config);
  return res.data;
}
async function patch<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await api.patch<T>(url, body, config);
  return res.data;
}

// =====================================================================
//  AUTH  —  backend prefix: /api/v1/user
// =====================================================================
export const authApi = {
  login: (payload: LoginRequest) =>
    post<LoginResponse, LoginRequest>('/api/v1/user/login', payload),

  register: (payload: RegisterRequest) =>
    post<{ message: string }, RegisterRequest>('/api/v1/user/register', payload),

  verifyEmail: (token: string) =>
    get<{ message: string }>('/api/v1/user/verify-email', { params: { token } }),

  /** Request an OTP for password reset. */
  forgotPassword: (email: string) =>
    post<{ message: string }>('/api/v1/user/share-otp', { email }),

  verifyOtp: (payload: VerifyOtpRequest) =>
    post<{ message: string }, VerifyOtpRequest>('/api/v1/user/verify-otp', payload),

  resetPassword: (payload: ResetPasswordRequest) =>
    post<{ message: string }, ResetPasswordRequest>(
      '/api/v1/user/set-new-password',
      // Backend expects {email, newPassword}; the schema uses `newPassword` field.
      payload,
    ),

  logout: () => post<{ message: string }>('/api/v1/user/logout'),

  /**
   * The backend has no dedicated /me endpoint; user info is embedded in the login response
   * and the JWT itself. Pages that call `me()` should migrate to `useAuth()`.
   */
  me: (): Promise<UserResponse> =>
    Promise.reject(new Error('authApi.me is not implemented — read user from useAuth()')),

  resendVerification: (_email: string): Promise<{ message: string }> =>
    Promise.reject(new Error('resendVerification endpoint not implemented on backend')),
};

// =====================================================================
//  GRIEVANCE  —  backend prefix: /api/v1/grievance  (citizen-facing)
// =====================================================================
export const grievanceApi = {
  /** Submit a grievance with optional file attachments (multipart). */
  submit: (payload: GrievanceSubmitRequest, documents?: File[]) => {
    const form = new FormData();
    form.append(
      'grievance',
      new Blob([JSON.stringify(payload)], { type: 'application/json' }),
    );
    documents?.forEach((f) => form.append('documents', f));
    // WHY: Cloudinary uploads run synchronously inside the backend's submit() method —
    // 2-3 images can push total request time past the default 15 s axios timeout, which
    // leaves the user stuck on the form page even though the backend finished saving.
    return post<GrievanceResponse>('/api/v1/grievance/submit', form, { timeout: 60_000 });
  },

  /** Backward-compat alias — some pages import `create`. */
  create: (payload: GrievanceSubmitRequest, documents?: File[]) =>
    grievanceApi.submit(payload, documents),

  getById: (id: string) => get<GrievanceResponse>(`/api/v1/grievance/${id}`),

  listMine: (params?: { page?: number; size?: number; sort?: string }) =>
    get<PageResponse<GrievanceSummary>>('/api/v1/grievance', { params }),

  listHistory: (id: string) =>
    get<StatusHistoryEntry[]>(`/api/v1/grievance/${id}/history`),

  // WHY the field mapping: the backend DTO calls the comment field `body`; the frontend's
  // UI + schema use `message`. Mapping here keeps a single boundary for the mismatch.
  listRemarks: async (id: string): Promise<RemarkResponse[]> => {
    const raw = await get<Array<RemarkResponse & { body?: string }>>(
      `/api/v1/grievance/${id}/remarks`,
    );
    return raw.map((r) => ({ ...r, message: r.message ?? r.body ?? '' }));
  },

  addRemark: async (
    id: string,
    body: GrievanceRemarkRequest & { message?: string },
  ): Promise<RemarkResponse> => {
    const payload = { body: body.message ?? (body as unknown as { body: string }).body, internal: body.internal };
    const res = await post<RemarkResponse & { body?: string }, { body: string; internal?: boolean }>(
      `/api/v1/grievance/${id}/remarks`,
      payload,
    );
    return { ...res, message: res.message ?? res.body ?? '' };
  },

  search: (params?: {
    status?: string;
    priority?: string;
    departmentId?: number;
    search?: string;
    page?: number;
    size?: number;
  }) =>
    get<PageResponse<GrievanceSummary>>('/api/v1/grievance/search', { params }),

  // --- Backward-compat stubs (map to real endpoints where sensible) ---
  getByTracking: (_tracking: string): Promise<GrievanceResponse> =>
    Promise.reject(new Error('getByTracking not implemented on backend')),

  /** Reopen is a status transition; use updateStatus on the officer side instead. */
  reopen: (_id: string, _note?: string): Promise<GrievanceResponse> =>
    Promise.reject(new Error('reopen not implemented — use officer updateStatus with REOPENED')),

  /** The main submit() handles attachments; this stub exists for pages that upload after create. */
  uploadAttachment: (_id: string, _file: File): Promise<GrievanceResponse> =>
    Promise.reject(new Error('uploadAttachment not implemented — pass files to submit()')),
};

// =====================================================================
//  OFFICER  —  backend prefix: /api/v1/officer
// =====================================================================
export const officerApi = {
  /** Grievances assigned to the authenticated officer. */
  queue: (params?: { page?: number; size?: number }) =>
    get<PageResponse<GrievanceSummary>>('/api/v1/officer/grievances/assigned', { params }),

  /** Unassigned grievances in the officer's own department — the pool to pick up from. */
  openQueue: (params?: { page?: number; size?: number }) =>
    get<PageResponse<GrievanceSummary>>('/api/v1/officer/grievances/open', { params }),

  updateStatus: (id: string, body: GrievanceStatusUpdateRequest) =>
    patch<GrievanceResponse, GrievanceStatusUpdateRequest>(
      `/api/v1/officer/grievances/${id}/status`,
      body,
    ),

  /** Assign a grievance to a specific officer (or to self by passing own id). */
  assign: (id: string, officerId: string, remarks?: string) =>
    post<GrievanceResponse>(`/api/v1/officer/grievances/${id}/assign`, {
      officerId,
      remarks,
    }),

  /** Convenience: officer picks up a grievance. Reads own id from localStorage-stored user. */
  assignToSelf: (id: string) => {
    const raw = localStorage.getItem('ggs.user');
    const user = raw ? (JSON.parse(raw) as { id: string }) : null;
    if (!user?.id) return Promise.reject(new Error('No logged-in user; please sign in again.'));
    return officerApi.assign(id, user.id);
  },
};

// =====================================================================
//  ADMIN  —  backend prefix: /api/v1/admin
// =====================================================================

/** Payload for admin-provisioned staff (OFFICER or ADMIN) — bypasses citizen signup. */
export interface CreateStaffRequest {
  email: string;
  firstname: string;
  lastname: string;
  phone?: string;
  role: 'OFFICER' | 'ADMIN';
  departmentId?: number;
  designation?: string;
  temporaryPassword: string;
}

export const adminApi = {
  listUsers: (params?: { role?: string; page?: number; size?: number }) =>
    get<PageResponse<UserResponse>>('/api/v1/admin/users', { params }),

  createStaff: (payload: CreateStaffRequest) =>
    post<UserResponse, CreateStaffRequest>('/api/v1/admin/users', payload),

  /** Admin oversight of all grievances across the system. */
  listGrievances: (params?: {
    status?: string;
    priority?: string;
    departmentId?: number;
    search?: string;
    page?: number;
    size?: number;
  }) =>
    get<PageResponse<GrievanceSummary>>('/api/v1/admin/grievances', { params }),

  /** Full grievance detail (admin view — can see internal remarks). */
  getGrievance: (id: string) =>
    get<GrievanceResponse>(`/api/v1/admin/grievances/${id}`),

  updateUserRole: (
    id: string,
    body: { role: string; departmentId?: number; designation?: string },
  ) => patch<UserResponse>(`/api/v1/admin/users/${id}/role`, body),

  setUserEnabled: (id: string, enabled: boolean) =>
    patch<UserResponse>(`/api/v1/admin/users/${id}/enabled`, undefined, {
      params: { enabled },
    }),

  listDepartments: () => get<DepartmentResponse[]>('/api/v1/admin/departments'),

  // --- Backward-compat stubs ---
  getUser: (_id: string): Promise<UserResponse> =>
    Promise.reject(new Error('adminApi.getUser not implemented')),

  assignGrievance: (grievanceId: string, officerId: string) =>
    post<GrievanceResponse>(`/api/v1/officer/grievances/${grievanceId}/assign`, {
      officerId,
    }),

  escalate: (_grievanceId: string, _note?: string): Promise<GrievanceResponse> =>
    Promise.reject(new Error('escalate not implemented — use officer updateStatus with ESCALATED')),

  deleteUser: (_id: string): Promise<void> =>
    Promise.reject(new Error('deleteUser not implemented — use setUserEnabled(false)')),
};

// =====================================================================
//  ANALYTICS  —  backend prefix: /api/v1/analytics
// =====================================================================
export const analyticsApi = {
  overview: () => get<AnalyticsOverview>('/api/v1/analytics/overview'),

  trend: (days = 30) =>
    get<{ date: string; count: number }[]>('/api/v1/analytics/trend', {
      params: { days },
    }),
};

// =====================================================================
//  DEPARTMENTS  —  convenience alias (admin endpoint exposes them)
// =====================================================================
export const departmentApi = {
  // WHY: use the general /api/v1/departments endpoint (any authenticated role)
  // so citizens on the submit page can read the list — not just admins.
  list: () => get<DepartmentResponse[]>('/api/v1/departments'),

  // --- Backward-compat stubs (no backend endpoints yet) ---
  getById: (_id: string): Promise<DepartmentResponse> =>
    Promise.reject(new Error('departmentApi.getById not implemented')),
  create: (_payload: Partial<DepartmentResponse>): Promise<DepartmentResponse> =>
    Promise.reject(new Error('departmentApi.create not implemented')),
  update: (_id: string, _payload: Partial<DepartmentResponse>): Promise<DepartmentResponse> =>
    Promise.reject(new Error('departmentApi.update not implemented')),
};

// =====================================================================
//  PAYMENT  —  Stripe Checkout + receipt
// =====================================================================
export interface StripeCheckoutResponse {
  status: string;
  message: string;
  sessionId: string;
  sessionUrl: string;
}

export interface PaymentStatus {
  paid: boolean;
  grievanceId: string;
}

export const paymentApi = {
  /** Create a Stripe Checkout session for this grievance, returning the hosted URL to redirect to. */
  initiateCheckout: (grievanceId: string) =>
    post<StripeCheckoutResponse, { grievanceId: string }>('/api/v1/checkout', { grievanceId }),

  /** Has this grievance been paid? Used to pick between "Pay now" and "Download receipt" on the detail page. */
  getPaymentStatus: (grievanceId: string) =>
    get<PaymentStatus>(`/api/v1/grievance/${grievanceId}/payment-status`),

  /**
   * Download the JasperReports PDF receipt as a Blob the browser can save.
   * Caller is responsible for creating an object URL and triggering the download.
   */
  downloadReceipt: async (grievanceId: string): Promise<Blob> => {
    const res = await api.get(`/api/v1/${grievanceId}/receipt`, { responseType: 'blob' });
    return res.data as Blob;
  },
};

export default api;
