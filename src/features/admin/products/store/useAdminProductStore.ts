import { create } from 'zustand';
import api, { getApiErrorMessage } from '@/lib/api-client';
import { syncProductCreated, syncProductUpdated, syncProductDeleted } from '@/lib/cache-sync';

export interface AdminProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  image_url?: string | null;
  category: string;
  brand?: string;
  color?: string | string[];
  size?: string | string[];
  weight?: number;
  length?: number;
  width?: number;
  depth?: number;
  discount_price?: number;
  availability?: string;
  created_at?: string;
  quantity?: number;
  rating?: number;
  numReviews?: number;
  average_rating?: number;
  review_count?: number;
  owner_id?: string;
  shop_id?: string;
}

export interface AdminPagination {
  totalProducts: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

interface FetchOptions {
  force?: boolean;
}

interface AdminProductState {
  products: AdminProduct[];
  loading: boolean;
  isInitialized: boolean;
  lastFetched: number | null;
  error: string | null;
  success: string | null;
  submitting: boolean;
  isDeleting: string | null;
  adminPagination: AdminPagination | null;
  fetchAdminProducts: (page?: number, limit?: number, options?: FetchOptions) => Promise<void>;
  createProduct: (productData: Partial<AdminProduct> | FormData) => Promise<AdminProduct | null>;
  updateProduct: (id: string, productData: Partial<AdminProduct> | FormData) => Promise<AdminProduct | null>;
  deleteProduct: (id: string) => Promise<void>;
  upsertProduct: (product: AdminProduct) => void;
  removeProduct: (id: string) => void;
  invalidate: () => void;
  setError: (error: string | null) => void;
  setSuccess: (success: string | null) => void;
  reset: () => void;
}

const ADMIN_PRODUCTS_CACHE_TTL = 3 * 60 * 1000; // 3 minutes cache TTL
const inFlightPromises = new Map<string, Promise<void>>();

const initialState = {
  products: [],
  loading: false,
  isInitialized: false,
  lastFetched: null,
  error: null,
  success: null,
  submitting: false,
  isDeleting: null,
  adminPagination: null,
};

export const useAdminProductStore = create<AdminProductState>((set, get) => ({
  ...initialState,

  fetchAdminProducts: async (page = 1, limit = 10, options?: FetchOptions) => {
    const { isInitialized, lastFetched, products, adminPagination } = get();
    const queryMatches =
      adminPagination?.currentPage === page && adminPagination?.limit === limit;
    const isCacheValid =
      !options?.force &&
      isInitialized &&
      lastFetched !== null &&
      queryMatches &&
      Date.now() - lastFetched < ADMIN_PRODUCTS_CACHE_TTL;

    if (isCacheValid) {
      return;
    }

    const requestKey = `${page}_${limit}`;
    const existingPromise = inFlightPromises.get(requestKey);
    if (existingPromise) {
      return existingPromise;
    }

    const fetchPromise = (async () => {
      if (products.length === 0) {
        set({ loading: true, error: null });
      } else {
        set({ error: null });
      }

      try {
        const response = await api.get(`/api/admin/product/getallproducts?page=${page}&limit=${limit}`);
        set({
          products: response.data.products || response.data.data || [],
          adminPagination: response.data.pagination || {
            totalProducts: (response.data.products || response.data.data || []).length,
            totalPages: 1,
            currentPage: page,
            limit,
          },
          isInitialized: true,
          lastFetched: Date.now(),
          loading: false,
          error: null,
        });
      } catch (err) {
        set({
          error: getApiErrorMessage(err, 'Failed to fetch admin products'),
          loading: false,
        });
      } finally {
        inFlightPromises.delete(requestKey);
      }
    })();

    inFlightPromises.set(requestKey, fetchPromise);
    return fetchPromise;
  },

  createProduct: async (productData) => {
    set({ submitting: true, error: null });
    try {
      const response = await api.post('/api/products/create-product', productData);
      const createdProduct = response.data.data || response.data.product || response.data;

      if (createdProduct && createdProduct.id) {
        syncProductCreated(createdProduct);
      } else {
        get().invalidate();
      }

      set((state) => ({
        success: 'Product created successfully',
        submitting: false,
        adminPagination: state.adminPagination
          ? {
              ...state.adminPagination,
              totalProducts: state.adminPagination.totalProducts + 1,
            }
          : null,
      }));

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

      const mergedProduct: AdminProduct = {
        ...(get().products.find((p) => p.id === id) || {
          id,
          name: '',
          description: '',
          price: 0,
          category: '',
        }),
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
      set((state) => ({
        success: 'Product deleted successfully',
        isDeleting: null,
        adminPagination: state.adminPagination
          ? {
              ...state.adminPagination,
              totalProducts: Math.max(0, state.adminPagination.totalProducts - 1),
            }
          : null,
      }));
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
    inFlightPromises.clear();
    set(initialState);
  },
}));
