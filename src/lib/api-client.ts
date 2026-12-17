import axios from 'axios';
import { getApiBaseUrl } from './env';

type UnauthorizedHandler = (message: string) => void;

const AUTH_TOKEN_STORAGE_KEY = 'deedamart_auth_token';
let inMemoryAuthToken: string | null = null;

export function setAuthToken(token?: string | null): void {
  const clean = typeof token === 'string' && token.trim() ? token.trim() : null;
  inMemoryAuthToken = clean;
  if (typeof window !== 'undefined') {
    try {
      if (clean) {
        sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, clean);
      } else {
        sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }
}

export function getAuthToken(): string | null {
  if (inMemoryAuthToken) return inMemoryAuthToken;
  if (typeof window !== 'undefined') {
    try {
      const stored = sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
      if (stored && stored.trim()) {
        inMemoryAuthToken = stored.trim();
        return inMemoryAuthToken;
      }
    } catch {
      // Ignore storage access restrictions
    }
  }
  return null;
}

export function clearAuthToken(): void {
  setAuthToken(null);
}

const AUTH_EXEMPT_401_PATHS = [
  '/api/auth/me',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',
];

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

function isAuthExempt401Url(url?: string): boolean {
  if (!url) return false;
  return AUTH_EXEMPT_401_PATHS.some((path) => url.includes(path));
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const requestUrl = error.config?.url;
      if (!isAuthExempt401Url(requestUrl)) {
        const rawMessage = error.response?.data?.message;
        const message =
          typeof rawMessage === 'string' &&
          rawMessage.trim() &&
          rawMessage !== 'No token provided' &&
          rawMessage !== 'Invalid token'
            ? rawMessage
            : rawMessage === 'Invalid token'
              ? 'Your session has expired. Please log in again.'
              : 'You are not logged in. Please log in.';

        error.message = message;
        if (error.response?.data && typeof error.response.data === 'object') {
          error.response.data.message = message;
        }
        if (unauthorizedHandler) {
          unauthorizedHandler(message);
        }
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error: unknown, defaultMessage: string = 'An unexpected error occurred'): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || error.response?.data?.error || error.message || defaultMessage;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return defaultMessage;
}

export default api;
