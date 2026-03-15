// src/lib/http.ts
import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { useAuthStore } from '@/store/auth';
import type { ApiResponse, RefreshTokenResponse } from '@/types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const AUTH_BYPASS_ENDPOINTS = ['/login', '/register', '/users/token/refresh', '/users/logout'];
const FORCE_LOGOUT_ENDPOINTS = ['/users/token/refresh', '/users/logout'];

const http: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;
let isRedirectingToLogin = false;

function getStoredAccessToken(): string | null {
  return localStorage.getItem('accessToken') || useAuthStore.getState().accessToken;
}

function getStoredRefreshToken(): string | null {
  return localStorage.getItem('refreshToken') || useAuthStore.getState().refreshToken;
}

function isSuccessCode(code?: number): boolean {
  return code === 200 || code === 0;
}

function shouldBypassRefresh(config?: InternalAxiosRequestConfig): boolean {
  const url = config?.url || '';
  return AUTH_BYPASS_ENDPOINTS.some((endpoint) => url.includes(endpoint));
}

function shouldForceLogout(config?: InternalAxiosRequestConfig): boolean {
  const url = config?.url || '';
  return FORCE_LOGOUT_ENDPOINTS.some((endpoint) => url.includes(endpoint));
}

function clearAuthAndRedirect(): void {
  useAuthStore.getState().clearAuth();

  if (typeof window === 'undefined') return;
  if (window.location.pathname === '/login') return;
  if (isRedirectingToLogin) return;

  isRedirectingToLogin = true;
  window.location.replace('/login');
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await axios.post<ApiResponse<RefreshTokenResponse>>(
      `${API_BASE_URL}/users/token/refresh`,
      { refreshToken },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000,
      }
    );

    const payload = response.data?.data;
    if (!isSuccessCode(response.data?.code) || !payload?.accessToken || !payload?.refreshToken) {
      return null;
    }

    useAuthStore.getState().setTokens(payload.accessToken, payload.refreshToken);
    return payload.accessToken;
  } catch {
    return null;
  }
}

function getRefreshPromise(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getStoredAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

function toCamelCase(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map((v) => toCamelCase(v));
  }

  if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj as Record<string, unknown>).reduce((result, key) => {
      const camelKey = key.replace(/_([a-z])/g, (_m, char: string) => char.toUpperCase());
      (result as Record<string, unknown>)[camelKey] = toCamelCase((obj as Record<string, unknown>)[key]);
      return result;
    }, {} as Record<string, unknown>);
  }

  return obj;
}

http.interceptors.response.use(
  (response: AxiosResponse) => {
    if (response.data && typeof response.data === 'object') {
      response.data = toCamelCase(response.data);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    // Skip refresh for auth endpoints themselves to prevent recursive loops.
    if (shouldBypassRefresh(originalRequest)) {
      if (shouldForceLogout(originalRequest)) {
        clearAuthAndRedirect();
      }
      return Promise.reject(error);
    }

    if (originalRequest._retry) {
      clearAuthAndRedirect();
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const newAccessToken = await getRefreshPromise();

    if (!newAccessToken) {
      clearAuthAndRedirect();
      return Promise.reject(error);
    }

    originalRequest.headers = originalRequest.headers ?? {};
    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
    return http(originalRequest);
  }
);

export default http;
