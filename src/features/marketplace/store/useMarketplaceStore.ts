import { create } from 'zustand';
import { getApiErrorMessage } from '@/lib/api-client';
import { productApi } from '../services/productApi';
import type { ProductActiveOfferSummary } from '@/features/promotions/types/promotion.types';

export interface MarketplaceProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  discount_price?: number;
  active_offers?: ProductActiveOfferSummary | null;
  image_url?: string | null;
  image?: string;
  images?: string[] | string;
  imageUrl?: string;
  category: string;
  brand?: string;
  color?: string | string[];
  size?: string | string[];
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  depth?: number;
  availability?: string;
  created_at?: string;
  updated_at?: string;
  quantity?: number;
  reserved_quantity?: number;
  available_quantity?: number;
  low_stock_threshold?: number;
  rating?: number;
  numReviews?: number;
  average_rating?: number;
  review_count?: number;
  rating_breakdown?: Record<string, number>;
  owner_id?: string;
  shop_id?: string;
  shop?: {
    id: string;
    name?: string;
    location?: string;
    category?: string;
    average_rating?: number;
    delivery_rating?: number;
    service_rating?: number;
    review_count?: number;
  };
}

interface FetchOptions {
  force?: boolean;
}

interface MarketplaceState {
  products: MarketplaceProduct[];
  loading: boolean;
  isInitialized: boolean;
  lastFetched: number | null;
  error: string | null;
  fetchProducts: (options?: FetchOptions) => Promise<void>;
  fetchProductById: (id: string, options?: FetchOptions) => Promise<MarketplaceProduct>;
  invalidate: () => void;
  upsertProduct: (product: MarketplaceProduct) => void;
  removeProduct: (id: string) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const MARKETPLACE_CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache TTL
let inFlightFetchPromise: Promise<void> | null = null;

const initialState = {
  products: [],
  loading: false,
  isInitialized: false,
  lastFetched: null,
  error: null,
};

export const useMarketplaceStore = create<MarketplaceState>((set, get) => ({
  ...initialState,

  fetchProducts: async (options?: FetchOptions) => {
    const { isInitialized, lastFetched, products } = get();
    const isCacheValid =
      !options?.force &&
      isInitialized &&
      lastFetched !== null &&
      Date.now() - lastFetched < MARKETPLACE_CACHE_TTL;

    if (isCacheValid) {
      return;
    }

    if (inFlightFetchPromise) {
      return inFlightFetchPromise;
    }

    inFlightFetchPromise = (async () => {
      // Only show full loading state if we have no cached products
      if (products.length === 0) {
        set({ loading: true, error: null });
      } else {
        set({ error: null });
      }

      try {
        const fetchedProducts = await productApi.getAllProducts();
        set({
          products: fetchedProducts,
          isInitialized: true,
          lastFetched: Date.now(),
          loading: false,
          error: null,
        });
      } catch (err) {
        set({
          error: getApiErrorMessage(err, 'Failed to fetch marketplace products'),
          loading: false,
        });
      } finally {
        inFlightFetchPromise = null;
      }
    })();

    return inFlightFetchPromise;
  },

  fetchProductById: async (id: string, options?: FetchOptions): Promise<MarketplaceProduct> => {
    if (!id) {
      throw new Error('Valid product ID is required');
    }

    const { products } = get();
    const existing = products.find((p) => p.id === id);

    // If already in memory with full description and not forced, return cached product
    if (!options?.force && existing && typeof existing.description === 'string' && existing.description.trim()) {
      return existing;
    }

    try {
      const product = await productApi.getProductById(id);
      if (!product) {
        throw new Error('Product not found');
      }
      get().upsertProduct(product);
      return product;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to fetch product details');
      throw new Error(message);
    }
  },

  invalidate: () => {
    set({ lastFetched: null });
  },

  upsertProduct: (product: MarketplaceProduct) => {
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

  removeProduct: (id: string) => {
    set((state) => ({
      products: state.products.filter((p) => p.id !== id),
    }));
  },

  setError: (error) => set({ error }),

  reset: () => {
    inFlightFetchPromise = null;
    set(initialState);
  },
}));
