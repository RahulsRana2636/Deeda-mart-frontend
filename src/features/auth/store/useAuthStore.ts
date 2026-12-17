import { create } from 'zustand';
import { toast } from 'react-toastify';
import api, {
  clearAuthToken,
  getApiErrorMessage,
  registerUnauthorizedHandler,
  setAuthToken,
} from '@/lib/api-client';
import { resetAllDomainStores } from '@/lib/cache-sync';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  phone_number?: string | null;
  address?: string | null;
  avatar_url?: string | null;
}

export interface LoginCredentials {
  email?: string;
  password?: string;
  [key: string]: unknown;
}

export interface RegisterData {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
  [key: string]: unknown;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  isInitialized: boolean;
  isLoggingOut: boolean;
  error: string | null;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  login: (data: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  handleUnauthorized: (message?: string) => void;
  checkAuth: () => Promise<void>;
  setUser: (user: User | null) => void;
}

type AuthNavigator = (path: string) => void;

let inFlightCheckAuthPromise: Promise<void> | null = null;
let authNavigator: AuthNavigator | null = null;
let isHandlingUnauthorized = false;

export function registerAuthNavigator(navigator: AuthNavigator | null): void {
  authNavigator = navigator;
}

function navigateToAuthPath(path: string): void {
  if (authNavigator) {
    authNavigator(path);
    return;
  }
  if (typeof window !== 'undefined') {
    window.location.replace(path);
  }
}

function clearLocalAddressSelection(currentUserId?: string): void {
  if (typeof window === 'undefined') return;
  if (currentUserId) {
    localStorage.removeItem(`deedamart_selected_address_id:${currentUserId}`);
  }
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith('deedamart_selected_address_id')) {
      localStorage.removeItem(key);
    }
  });
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: false,
  isInitialized: false,
  isLoggingOut: false,
  error: null,
  isAuthModalOpen: false,

  openAuthModal: () => set({ isAuthModalOpen: true }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),
  setUser: (user) => set({ user }),

  login: async (credentials) => {
    isHandlingUnauthorized = false;
    set({ loading: true, error: null, isLoggingOut: false });
    try {
      const response = await api.post('/api/auth/login', credentials);
      const { user, token } = response.data;
      if (token) {
        setAuthToken(token);
      }
      // If logging in as a different user or new session, reset prior cached state
      resetAllDomainStores();
      set({ user, loading: false, isInitialized: true, isLoggingOut: false });
      toast.success(`Welcome back, ${user.name || 'shopper'}!`);
    } catch (err) {
      const message = getApiErrorMessage(err, 'Login failed');
      set({
        error: message,
        loading: false,
      });
      toast.error(message);
    }
  },

  register: async (userData) => {
    isHandlingUnauthorized = false;
    set({ loading: true, error: null, isLoggingOut: false });
    try {
      const response = await api.post('/api/auth/register', userData);
      const { user } = response.data;
      resetAllDomainStores();
      set({ user, loading: false, isInitialized: true, isLoggingOut: false });
      toast.success('Account created successfully!');
    } catch (err) {
      const message = getApiErrorMessage(err, 'Registration failed');
      set({
        error: message,
        loading: false,
      });
      toast.error(message);
    }
  },

  checkAuth: async () => {
    // Deduplicate in-flight checkAuth calls
    if (inFlightCheckAuthPromise) {
      return inFlightCheckAuthPromise;
    }

    if (get().isInitialized && get().user !== null) {
      return;
    }

    inFlightCheckAuthPromise = (async () => {
      set({ loading: true });
      try {
        const response = await api.get('/api/auth/me');
        set({ user: response.data.user, loading: false, isInitialized: true });
      } catch {
        set({ user: null, loading: false, isInitialized: true });
      } finally {
        inFlightCheckAuthPromise = null;
      }
    })();

    return inFlightCheckAuthPromise;
  },

  handleUnauthorized: (message) => {
    const currentUserId = get().user?.id;
    clearAuthToken();
    clearLocalAddressSelection(currentUserId);
    inFlightCheckAuthPromise = null;
    resetAllDomainStores();
    set({ user: null, loading: false, isInitialized: true, isAuthModalOpen: false });

    if (isHandlingUnauthorized || get().isLoggingOut) {
      return;
    }

    isHandlingUnauthorized = true;
    setTimeout(() => {
      isHandlingUnauthorized = false;
    }, 1500);

    toast.error(message || 'You are not logged in. Please log in.', {
      toastId: 'auth-session-expired',
    });

    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      const currentPath = `${window.location.pathname}${window.location.search}`;
      const loginUrl =
        currentPath && currentPath !== '/'
          ? `/login?redirect=${encodeURIComponent(currentPath)}`
          : '/login';
      navigateToAuthPath(loginUrl);
    }
  },

  logout: async () => {
    const currentUserId = get().user?.id;
    set({ isLoggingOut: true });
    try {
      await api.post('/api/auth/logout');
    } catch (err) {
      console.error('Logout error', err);
    } finally {
      clearAuthToken();
      clearLocalAddressSelection(currentUserId);
      inFlightCheckAuthPromise = null;
      resetAllDomainStores();
      set({ user: null, error: null, isAuthModalOpen: false, isInitialized: true });
      toast.success('Signed out successfully.', { toastId: 'auth-signed-out' });
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        navigateToAuthPath('/login');
      }
      setTimeout(() => {
        useAuthStore.setState({ isLoggingOut: false });
      }, 300);
    }
  },
}));

registerUnauthorizedHandler((message) => {
  useAuthStore.getState().handleUnauthorized(message);
});
