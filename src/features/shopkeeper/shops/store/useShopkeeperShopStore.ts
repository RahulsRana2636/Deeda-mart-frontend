import { create } from 'zustand';
import api, { getApiErrorMessage } from '@/lib/api-client';
import { syncShopCreated, syncShopUpdated, syncShopDeleted } from '@/lib/cache-sync';

export interface ShopkeeperShop {
  id: string;
  name: string;
  location: string;
  category: string;
  banner_url?: string;
  is_active?: boolean;
  owner_id: string;
  created_at?: string;
}

interface FetchOptions {
  force?: boolean;
}

interface ShopkeeperShopState {
  shops: ShopkeeperShop[];
  loading: boolean;
  isInitialized: boolean;
  lastFetched: number | null;
  error: string | null;
  success: string | null;
  submitting: boolean;
  isDeleting: string | null;
  fetchShopkeeperShops: (options?: FetchOptions) => Promise<void>;
  createShop: (shopData: Partial<ShopkeeperShop>) => Promise<ShopkeeperShop | null>;
  updateShop: (id: string, shopData: Partial<ShopkeeperShop>) => Promise<ShopkeeperShop | null>;
  deleteShop: (id: string) => Promise<void>;
  upsertShop: (shop: ShopkeeperShop) => void;
  removeShop: (id: string) => void;
  invalidate: () => void;
  setError: (error: string | null) => void;
  setSuccess: (success: string | null) => void;
  reset: () => void;
}

const SHOPKEEPER_SHOPS_CACHE_TTL = 3 * 60 * 1000; // 3 minutes cache TTL
let inFlightFetchPromise: Promise<void> | null = null;

const initialState = {
  shops: [],
  loading: false,
  isInitialized: false,
  lastFetched: null,
  error: null,
  success: null,
  submitting: false,
  isDeleting: null,
};

export const useShopkeeperShopStore = create<ShopkeeperShopState>((set, get) => ({
  ...initialState,

  fetchShopkeeperShops: async (options?: FetchOptions) => {
    const { isInitialized, lastFetched, shops } = get();
    const isCacheValid =
      !options?.force &&
      isInitialized &&
      lastFetched !== null &&
      Date.now() - lastFetched < SHOPKEEPER_SHOPS_CACHE_TTL;

    if (isCacheValid) {
      return;
    }

    if (inFlightFetchPromise) {
      return inFlightFetchPromise;
    }

    inFlightFetchPromise = (async () => {
      if (shops.length === 0) {
        set({ loading: true, error: null });
      } else {
        set({ error: null });
      }

      try {
        const response = await api.get('/api/shops/shops');
        const shopsData = response.data.shops || response.data.data || [];
        set({
          shops: shopsData,
          isInitialized: true,
          lastFetched: Date.now(),
          loading: false,
          error: null,
        });
      } catch (err) {
        set({
          error: getApiErrorMessage(err, 'Failed to fetch shopkeeper shops'),
          loading: false,
        });
      } finally {
        inFlightFetchPromise = null;
      }
    })();

    return inFlightFetchPromise;
  },

  createShop: async (shopData) => {
    set({ submitting: true, error: null });
    try {
      const response = await api.post('/api/shops/create-shop', shopData);
      const createdShop = response.data.shop || response.data.data || response.data;

      if (createdShop && createdShop.id) {
        syncShopCreated(createdShop);
      } else {
        get().invalidate();
      }

      set({ success: 'Storefront created successfully', submitting: false });
      setTimeout(() => set({ success: null }), 3000);
      return createdShop;
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to create storefront'),
        submitting: false,
      });
      return null;
    }
  },

  updateShop: async (id, shopData) => {
    set({ submitting: true, error: null });
    try {
      const response = await api.put(`/api/shops/update-shop/${id}`, shopData);
      const updatedData = response.data.shop || response.data.data || response.data;

      const mergedShop: ShopkeeperShop = {
        ...(get().shops.find((s) => s.id === id) || { id, name: '', location: '', category: '', owner_id: '' }),
        ...shopData,
        ...(updatedData && typeof updatedData === 'object' ? updatedData : {}),
        id,
      };

      syncShopUpdated(mergedShop);
      set({ success: 'Storefront updated successfully', submitting: false });
      setTimeout(() => set({ success: null }), 3000);
      return mergedShop;
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to update storefront'),
        submitting: false,
      });
      return null;
    }
  },

  deleteShop: async (id) => {
    set({ isDeleting: id });
    try {
      await api.delete(`/api/shops/delete-shop/${id}`);
      syncShopDeleted(id);
      set({
        success: 'Storefront deleted successfully',
        isDeleting: null,
      });
      setTimeout(() => set({ success: null }), 3000);
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to delete storefront'),
        isDeleting: null,
      });
    }
  },

  upsertShop: (shop) => {
    set((state) => {
      const index = state.shops.findIndex((s) => s.id === shop.id);
      if (index >= 0) {
        const updated = [...state.shops];
        updated[index] = { ...updated[index], ...shop };
        return { shops: updated };
      }
      return { shops: [shop, ...state.shops] };
    });
  },

  removeShop: (id) => {
    set((state) => ({
      shops: state.shops.filter((s) => s.id !== id),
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
