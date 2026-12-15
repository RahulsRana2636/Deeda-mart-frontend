import { create } from 'zustand';
import api, { getApiErrorMessage } from '@/lib/api-client';
import { syncUserCreated, syncUserUpdated, syncUserDeleted } from '@/lib/cache-sync';

export interface AdminUser {
  id: string;
  name: string | null;
  email: string | null;
  password?: string;
  phone_number?: string | null;
  address?: string | null;
  confirmPassword?: string;
  role: 'admin' | 'shopkeeper' | 'wholesaler' | 'user' | string | null;
  status?: 'active' | 'suspended' | 'banned';
  suspended_reason?: string | null;
  last_login_at?: string | null;
  avatar_url?: string | null;
  created_at?: string | null;
}

interface FetchOptions {
  force?: boolean;
}

interface AdminUserState {
  users: AdminUser[];
  loading: boolean;
  isInitialized: boolean;
  lastFetched: number | null;
  error: string | null;
  success: string | null;
  submitting: boolean;
  isDeleting: string | null;
  fetchAdminUsers: (options?: FetchOptions) => Promise<void>;
  createUser: (userData: Partial<AdminUser>) => Promise<AdminUser | null>;
  updateUser: (id: string, userData: Partial<AdminUser>) => Promise<AdminUser | null>;
  deleteUser: (id: string) => Promise<void>;
  upsertUser: (user: AdminUser) => void;
  removeUser: (id: string) => void;
  invalidate: () => void;
  setError: (error: string | null) => void;
  setSuccess: (success: string | null) => void;
  reset: () => void;
}

const ADMIN_USERS_CACHE_TTL = 3 * 60 * 1000; // 3 minutes cache TTL
let inFlightFetchPromise: Promise<void> | null = null;

const initialState = {
  users: [],
  loading: false,
  isInitialized: false,
  lastFetched: null,
  error: null,
  success: null,
  submitting: false,
  isDeleting: null,
};

export const useAdminUserStore = create<AdminUserState>((set, get) => ({
  ...initialState,

  fetchAdminUsers: async (options?: FetchOptions) => {
    const { isInitialized, lastFetched, users } = get();
    const isCacheValid =
      !options?.force &&
      isInitialized &&
      lastFetched !== null &&
      Date.now() - lastFetched < ADMIN_USERS_CACHE_TTL;

    if (isCacheValid) {
      return;
    }

    if (inFlightFetchPromise) {
      return inFlightFetchPromise;
    }

    inFlightFetchPromise = (async () => {
      if (users.length === 0) {
        set({ loading: true, error: null });
      } else {
        set({ error: null });
      }

      try {
        const response = await api.get('/api/admin/users');
        const usersData = response.data.users || response.data.data || [];
        set({
          users: usersData,
          isInitialized: true,
          lastFetched: Date.now(),
          loading: false,
          error: null,
        });
      } catch (err) {
        set({
          error: getApiErrorMessage(err, 'Failed to fetch users. Ensure backend route exists.'),
          loading: false,
        });
      } finally {
        inFlightFetchPromise = null;
      }
    })();

    return inFlightFetchPromise;
  },

  createUser: async (userData) => {
    set({ submitting: true, error: null });
    try {
      const response = await api.post('/api/admin/users', userData);
      const createdUser = response.data.user || response.data.data || response.data;

      if (createdUser && createdUser.id) {
        syncUserCreated(createdUser);
      } else {
        get().invalidate();
      }

      set({ success: 'User created successfully', submitting: false });
      setTimeout(() => set({ success: null }), 3000);
      return createdUser;
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to create user'),
        submitting: false,
      });
      return null;
    }
  },

  updateUser: async (id, userData) => {
    set({ submitting: true, error: null });
    try {
      const response = await api.put(`/api/admin/users/${id}`, userData);
      const updatedData = response.data.user || response.data.data || response.data;

      const mergedUser: AdminUser = {
        ...(get().users.find((u) => u.id === id) || {
          id,
          name: '',
          email: '',
          role: 'user',
        }),
        ...userData,
        ...(updatedData && typeof updatedData === 'object' ? updatedData : {}),
        id,
      };

      syncUserUpdated(mergedUser);
      set({ success: 'User updated successfully', submitting: false });
      setTimeout(() => set({ success: null }), 3000);
      return mergedUser;
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to update user'),
        submitting: false,
      });
      return null;
    }
  },

  deleteUser: async (id) => {
    set({ isDeleting: id });
    try {
      await api.delete(`/api/admin/users/${id}`);
      syncUserDeleted(id);
      set({
        success: 'User deleted successfully',
        isDeleting: null,
      });
      setTimeout(() => set({ success: null }), 3000);
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to delete user'),
        isDeleting: null,
      });
    }
  },

  upsertUser: (user) => {
    set((state) => {
      const index = state.users.findIndex((u) => u.id === user.id);
      if (index >= 0) {
        const updated = [...state.users];
        updated[index] = { ...updated[index], ...user };
        return { users: updated };
      }
      return { users: [user, ...state.users] };
    });
  },

  removeUser: (id) => {
    set((state) => ({
      users: state.users.filter((u) => u.id !== id),
    }));
  },

  invalidate: () => {
    set({ lastFetched: null });
  },

  setError: (error) => set({ error }),
  setSuccess: (success) => set({ success }),

  reset: () => {
    inFlightFetchPromise = null;
    set(initialState);
  },
}));
