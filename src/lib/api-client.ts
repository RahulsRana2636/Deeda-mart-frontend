import axios from 'axios';

type UnauthorizedHandler = (message: string) => void;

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
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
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
