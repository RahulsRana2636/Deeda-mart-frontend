import { create } from 'zustand';
import api, { getApiErrorMessage } from '@/lib/api-client';
import { syncProductCreated, syncProductUpdated, syncProductDeleted } from '@/lib/cache-sync';

export interface ShopkeeperProduct {
  id: string;
  name: string;
  description?: string;
  price: number;
  discount_price?: number;
  quantity?: number;
  category?: string;
  brand?: string;
  color?: string | string[];
  size?: string | string[];
  image_url?: string | null;
  created_at?: string;
  availability?: string;
  owner_id?: string;
  shop_id?: string;
}

interface FetchOptions {
  force?: boolean;
}

interface ShopkeeperProductState {
  products: ShopkeeperProduct[];
  loading: boolean;
  isInitialized: boolean;
  lastFetched: number | null;
  error: string | null;
  success: string | null;
  submitting: boolean;
  isDeleting: string | null;
  fetchShopkeeperProducts: (options?: FetchOptions) => Promise<void>;
  createProduct: (productData: Partial<ShopkeeperProduct> | FormData) => Promise<ShopkeeperProduct | null>;
  updateProduct: (id: string, productData: Partial<ShopkeeperProduct> | FormData) => Promise<ShopkeeperProduct | null>;
  deleteProduct: (id: string) => Promise<void>;
  upsertProduct: (product: ShopkeeperProduct) => void;
  removeProduct: (id: string) => void;
  invalidate: () => void;
  setError: (error: string | null) => void;
  setSuccess: (success: string | null) => void;
  reset: () => void;
}

const SHOPKEEPER_PRODUCTS_CACHE_TTL = 3 * 60 * 1000; // 3 minutes cache TTL
let inFlightFetchPromise: Promise<void> | null = null;

const initialState = {
  products: [],
  loading: false,
  isInitialized: false,
  lastFetched: null,
  error: null,
  success: null,
  submitting: false,
  isDeleting: null,
};

export const useShopkeeperProductStore = create<ShopkeeperProductState>((set, get) => ({
  ...initialState,

  fetchShopkeeperProducts: async (options?: FetchOptions) => {
    const { isInitialized, lastFetched, products } = get();
    const isCacheValid =
      !options?.force &&
      isInitialized &&
      lastFetched !== null &&
      Date.now() - lastFetched < SHOPKEEPER_PRODUCTS_CACHE_TTL;

    if (isCacheValid) {
      return;
    }

    if (inFlightFetchPromise) {
      return inFlightFetchPromise;
    }

    inFlightFetchPromise = (async () => {
      if (products.length === 0) {
        set({ loading: true, error: null });
      } else {
        set({ error: null });
      }

      try {
        const response = await api.get('/api/shops/products');
        const productsData = response.data.products || response.data.data || [];
        set({
          products: productsData,
          isInitialized: true,
          lastFetched: Date.now(),
          loading: false,
          error: null,
        });
      } catch (err) {
        set({
          error: getApiErrorMessage(err, 'Failed to fetch shopkeeper products'),
          loading: false,
        });
      } finally {
        inFlightFetchPromise = null;
      }
    })();

    return inFlightFetchPromise;
  },

  createProduct: async (productData) => {
    set({ submitting: true, error: null });
    try {
      const response = await api.post('/api/products/create-product', productData);
      const createdProduct = response.data.data || response.data.product || response.data;
      
      if (createdProduct && createdProduct.id) {
        syncProductCreated(createdProduct);
      } else {
        // Fallback if structure is unknown: invalidate to refetch on next view
        get().invalidate();
      }

      set({ success: 'Product listed successfully', submitting: false });
      setTimeout(() => set({ success: null }), 3000);
      return createdProduct;
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to create product'),
        submitting: false,
      });
      return null;
    }
  },

  updateProduct: async (id, productData) => {
    set({ submitting: true, error: null });
    try {
      const response = await api.put(`/api/products/update-product/${id}`, productData);
      const updatedData = response.data.data || response.data.product || response.data;
      
      const mergedProduct: ShopkeeperProduct = {
        ...(get().products.find((p) => p.id === id) || { id, name: '', price: 0 }),
        ...(typeof productData === 'object' && !(productData instanceof FormData) ? productData : {}),
        ...(updatedData && typeof updatedData === 'object' ? updatedData : {}),
        id,
      };

      syncProductUpdated(mergedProduct);
      set({ success: 'Product updated successfully', submitting: false });
      setTimeout(() => set({ success: null }), 3000);
      return mergedProduct;
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to update product'),
        submitting: false,
      });
      return null;
    }
  },

  deleteProduct: async (id) => {
    set({ isDeleting: id });
    try {
      await api.delete(`/api/products/delete-product/${id}`);
      syncProductDeleted(id);
      set({
        success: 'Product deleted successfully',
        isDeleting: null,
      });
      setTimeout(() => set({ success: null }), 3000);
    } catch (err) {
      set({
        error: getApiErrorMessage(err, 'Failed to delete product'),
        isDeleting: null,
      });
    }
  },

  upsertProduct: (product) => {
    set((state) => {
      const index = state.products.findIndex((p) => p.id === product.id);
      if (index >= 0) {
        const updated = [...state.products];
        updated[index] = { ...updated[index], ...product };
        return { products: updated };
      }
      return { products: [product, ...state.products] };
    });
  },

  removeProduct: (id) => {
    set((state) => ({
      products: state.products.filter((p) => p.id !== id),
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
