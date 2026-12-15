import { create } from 'zustand';
import { reviewApi } from '../services/reviewApi';
import type {
  CustomerMyReviews,
  PaginatedProductReviews,
  ProductReviewSortBy,
} from '../types/review.types';

interface ReviewState {
  productReviewsMap: Record<string, PaginatedProductReviews>;
  myReviews: CustomerMyReviews | null;
  loadingMyReviews: boolean;
  fetchProductReviews: (
    productId: string,
    params?: {
      rating?: number;
      withPhotos?: boolean;
      sortBy?: ProductReviewSortBy;
      page?: number;
      limit?: number;
    },
  ) => Promise<PaginatedProductReviews>;
  fetchMyReviews: (force?: boolean) => Promise<CustomerMyReviews>;
  invalidateProduct: (productId: string) => void;
  reset: () => void;
}

export const useReviewStore = create<ReviewState>((set, get) => ({
  productReviewsMap: {},
  myReviews: null,
  loadingMyReviews: false,

  fetchProductReviews: async (productId, params) => {
    const data = await reviewApi.getProductReviews(productId, params);
    set((state) => ({
      productReviewsMap: {
        ...state.productReviewsMap,
        [productId]: data,
      },
    }));
    return data;
  },

  fetchMyReviews: async (force = false) => {
    const existing = get().myReviews;
    if (existing && !force) return existing;

    set({ loadingMyReviews: true });
    try {
      const data = await reviewApi.getMyReviews();
      set({ myReviews: data, loadingMyReviews: false });
      return data;
    } catch (err) {
      set({ loadingMyReviews: false });
      throw err;
    }
  },

  invalidateProduct: (productId) => {
    set((state) => {
      const next = { ...state.productReviewsMap };
      delete next[productId];
      return { productReviewsMap: next };
    });
  },

  reset: () => set({ productReviewsMap: {}, myReviews: null, loadingMyReviews: false }),
}));
