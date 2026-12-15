import { create } from 'zustand';
import api, { getApiErrorMessage } from '@/lib/api-client';
import { syncWholesalerCreated, syncWholesalerUpdated, syncWholesalerDeleted } from '@/lib/cache-sync';

export interface AdminWholesaler {
  id: string;
  business_name: string;
  location: string;
  category: string;
  gst_number?: string;
  banner_url?: string;
  owner_id?: string;
  owner_name?: string;
  created_at?: string;
}

interface FetchOptions {
  force?: boolean;
}

interface AdminWholesalerState {
  wholesalers: AdminWholesaler[];
  loading: boolean;
  isInitialized: boolean;
  lastFetched: number | null;
  error: string | null;
  success: string | null;
  submitting: boolean;
  isDeleting: string | null;
  fetchAdminWholesalers: (options?: FetchOptions) => Promise<void>;
  createWholesaler: (wholesalerData: Partial<AdminWholesaler>) => Promise<AdminWholesaler | null>;
  updateWholesaler: (id: string, wholesalerData: Partial<AdminWholesaler>) => Promise<AdminWholesaler | null>;
  deleteWholesaler: (id: string) => Promise<void>;
  upsertWholesaler: (wholesaler: AdminWholesaler) => void;
  removeWholesaler: (id: string) => void;
  invalidate: () => void;
  setError: (error: string | null) => void;
  setSuccess: (success: string | null) => void;
  reset: () => void;
}

const ADMIN_WHOLESALERS_CACHE_TTL = 3 * 60 * 1000; // 3 minutes cache TTL
let inFlightFetchPromise: Promise<void> | null = null;

const initialState = {
  wholesalers: [],
  loading: false,
  isInitialized: false,
  lastFetched: null,
  error: null,
  success: null,
  submitting: false,
  isDeleting: null,
};

export const useAdminWholesalerStore = create<AdminWholesalerState>((set, get) => ({
  ...initialState,

  fetchAdminWholesalers: async (options?: FetchOptions) => {
    const { isInitialized, lastFetched, wholesalers } = get();
    const isCacheValid =
      !options?.force &&
      isInitialized &&
      lastFetched !== null &&
      Date.now() - lastFetched < ADMIN_WHOLESALERS_CACHE_TTL;

    if (isCacheValid) {
      return;
    }

    if (inFlightFetchPromise) {
      return inFlightFetchPromise;
    }

    inFlightFetchPromise = (async () => {
      if (wholesalers.length === 0) {
        set({ loading: true, error: null });
      } else {
        set({ error: null });
      }

      try {
        const response = await api.get('/api/wholesale/get-all-wholesalers');
        const wholesalersData = response.data.wholesalers || response.data.data || [];
        set({
          wholesalers: wholesalersData,
          isInitialized: true,
          lastFetched: Date.now(),
          loading: false,
          error: null,
        });
      } catch (err) {
        set({
          error: getApiErrorMessage(err, 'Failed to fetch wholesalers. Ensure backend route exists.'),
          loading: false,
        });
      } finally {
        inFlightFetchPromise = null;
      }
    })();

    return inFlightFetchPromise;
  },

  createWholesaler: async (wholesalerData) => {
    set({ submitting: true, error: null });
    try {
      const response = await api.post('/api/wholesale/create-wholesale', wholesalerData);
      const createdWholesaler = response.data.wholesale || response.data.data || response.data;

      if (createdWholesaler && createdWholesaler.id) {
        syncWholesalerCreated(createdWholesaler);
      } else {
        get().invalidate();
      }

      set({ success: 'Wholesaler created successfully', submitting: false });
      setTimeout(() => set({ success: null }), 3000);
      return createdWholesaler;
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to create wholesaler'),
        submitting: false,
      });
      return null;
    }
  },

  updateWholesaler: async (id, wholesalerData) => {
    set({ submitting: true, error: null });
    try {
      const response = await api.put(`/api/wholesale/update-wholesaler/${id}`, wholesalerData);
      const updatedData = response.data.wholesale || response.data.data || response.data;

      const mergedWholesaler: AdminWholesaler = {
        ...(get().wholesalers.find((w) => w.id === id) || {
          id,
          business_name: '',
          location: '',
          category: '',
        }),
        ...wholesalerData,
        ...(updatedData && typeof updatedData === 'object' ? updatedData : {}),
        id,
      };

      syncWholesalerUpdated(mergedWholesaler);
      set({ success: 'Wholesaler updated successfully', submitting: false });
      setTimeout(() => set({ success: null }), 3000);
      return mergedWholesaler;
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to update wholesaler'),
        submitting: false,
      });
      return null;
    }
  },

  deleteWholesaler: async (id) => {
    set({ isDeleting: id });
    try {
      await api.delete(`/api/wholesale/delete-wholesaler/${id}`);
      syncWholesalerDeleted(id);
      set({
        success: 'Wholesaler deleted successfully',
        isDeleting: null,
      });
      setTimeout(() => set({ success: null }), 3000);
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to delete wholesaler'),
        isDeleting: null,
      });
    }
  },

  upsertWholesaler: (wholesaler) => {
    set((state) => {
      const index = state.wholesalers.findIndex((w) => w.id === wholesaler.id);
      if (index >= 0) {
        const updated = [...state.wholesalers];
        updated[index] = { ...updated[index], ...wholesaler };
        return { wholesalers: updated };
      }
      return { wholesalers: [wholesaler, ...state.wholesalers] };
    });
  },

  removeWholesaler: (id) => {
    set((state) => ({
      wholesalers: state.wholesalers.filter((w) => w.id !== id),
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
