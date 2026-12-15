import api from '@/lib/api-client';
import type {
  EngagementProductSnapshot,
  FrequentlyBoughtTogetherProduct,
  GuestRecentEntry,
  ProductAlertStatusSummary,
  ProductAlertSubscription,
  ProductAlertType,
  RecentlyViewedItem,
  RecommendedProduct,
  RelatedProduct,
  WishlistItem,
} from '../types/engagement.types';

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data: T;
}

export const engagementApi = {
  // Wishlist
  async getWishlist(): Promise<WishlistItem[]> {
    const res = await api.get<ApiEnvelope<WishlistItem[]>>('/api/engagement/wishlist');
    return res.data.data || [];
  },

  async getWishlistIds(): Promise<string[]> {
    const res = await api.get<ApiEnvelope<string[]>>('/api/engagement/wishlist/ids');
    return res.data.data || [];
  },

  async addToWishlist(payload: {
    productId: string;
    notifyPriceDrop?: boolean;
    notifyBackInStock?: boolean;
  }): Promise<WishlistItem> {
    const res = await api.post<ApiEnvelope<WishlistItem>>('/api/engagement/wishlist', payload);
    return res.data.data;
  },

  async toggleWishlist(productId: string): Promise<{ wishlisted: boolean; item: WishlistItem | null }> {
    const res = await api.post<ApiEnvelope<{ wishlisted: boolean; item: WishlistItem | null }>>(
      '/api/engagement/wishlist/toggle',
      { productId },
    );
    return res.data.data;
  },

  async updateWishlistPreferences(
    productId: string,
    payload: { notifyPriceDrop?: boolean; notifyBackInStock?: boolean },
  ): Promise<WishlistItem> {
    const res = await api.patch<ApiEnvelope<WishlistItem>>(
      `/api/engagement/wishlist/${encodeURIComponent(productId)}`,
      payload,
    );
    return res.data.data;
  },

  async removeFromWishlist(productId: string): Promise<{ removed: boolean }> {
    const res = await api.delete<ApiEnvelope<{ removed: boolean }>>(
      `/api/engagement/wishlist/${encodeURIComponent(productId)}`,
    );
    return res.data.data;
  },

  // Recently Viewed
  async recordProductView(productId: string): Promise<{ recorded: boolean }> {
    const res = await api.post<ApiEnvelope<{ recorded: boolean }>>(
      '/api/engagement/recently-viewed',
      { productId },
    );
    return res.data.data;
  },

  async getRecentlyViewed(limit = 16): Promise<RecentlyViewedItem[]> {
    const res = await api.get<ApiEnvelope<RecentlyViewedItem[]>>(
      '/api/engagement/recently-viewed',
      { params: { limit } },
    );
    return res.data.data || [];
  },

  async mergeGuestRecentlyViewed(items: GuestRecentEntry[]): Promise<RecentlyViewedItem[]> {
    const res = await api.post<ApiEnvelope<RecentlyViewedItem[]>>(
      '/api/engagement/recently-viewed/merge',
      { items },
    );
    return res.data.data || [];
  },

  async removeRecentlyViewedItem(productId: string): Promise<{ removed: boolean }> {
    const res = await api.delete<ApiEnvelope<{ removed: boolean }>>(
      `/api/engagement/recently-viewed/${encodeURIComponent(productId)}`,
    );
    return res.data.data;
  },

  async clearRecentlyViewed(): Promise<{ cleared: boolean }> {
    const res = await api.delete<ApiEnvelope<{ cleared: boolean }>>(
      '/api/engagement/recently-viewed',
    );
    return res.data.data;
  },

  async hydrateGuestRecentlyViewed(productIds: string[]): Promise<EngagementProductSnapshot[]> {
    const res = await api.post<ApiEnvelope<EngagementProductSnapshot[]>>(
      '/api/engagement/recently-viewed/guest-hydrate',
      { productIds },
    );
    return res.data.data || [];
  },

  // Product Availability & Price Drop Alerts
  async getMyAlerts(): Promise<ProductAlertSubscription[]> {
    const res = await api.get<ApiEnvelope<ProductAlertSubscription[]>>('/api/engagement/alerts');
    return res.data.data || [];
  },

  async getProductAlertStatus(productId: string): Promise<ProductAlertStatusSummary> {
    const res = await api.get<ApiEnvelope<ProductAlertStatusSummary>>(
      `/api/engagement/alerts/product/${encodeURIComponent(productId)}`,
    );
    return res.data.data;
  },

  async subscribeAlert(payload: {
    productId: string;
    alertType: ProductAlertType;
    targetPrice?: number | null;
  }): Promise<ProductAlertSubscription> {
    const res = await api.post<ApiEnvelope<ProductAlertSubscription>>(
      '/api/engagement/alerts',
      payload,
    );
    return res.data.data;
  },

  async unsubscribeAlert(
    productId: string,
    alertType: ProductAlertType,
  ): Promise<{ cancelled: boolean }> {
    const res = await api.delete<ApiEnvelope<{ cancelled: boolean }>>(
      `/api/engagement/alerts/${encodeURIComponent(productId)}/${encodeURIComponent(alertType)}`,
    );
    return res.data.data;
  },

  // Related Products, Frequently Bought Together & Personalized Recommendations
  async getRelatedProducts(productId: string, limit = 8): Promise<RelatedProduct[]> {
    const res = await api.get<ApiEnvelope<RelatedProduct[]>>(
      `/api/engagement/products/${encodeURIComponent(productId)}/related`,
      { params: { limit } },
    );
    return res.data.data || [];
  },

  async getFrequentlyBoughtTogether(
    productId: string,
    limit = 4,
  ): Promise<FrequentlyBoughtTogetherProduct[]> {
    const res = await api.get<ApiEnvelope<FrequentlyBoughtTogetherProduct[]>>(
      `/api/engagement/products/${encodeURIComponent(productId)}/frequently-bought-together`,
      { params: { limit } },
    );
    return res.data.data || [];
  },

  async getRecommendations(params?: {
    limit?: number;
    recentIds?: string[];
    excludeIds?: string[];
  }): Promise<RecommendedProduct[]> {
    const queryParams: Record<string, string | number> = {};
    if (params?.limit) queryParams.limit = params.limit;
    if (params?.recentIds?.length) queryParams.recentIds = params.recentIds.join(',');
    if (params?.excludeIds?.length) queryParams.excludeIds = params.excludeIds.join(',');

    const res = await api.get<ApiEnvelope<RecommendedProduct[]>>(
      '/api/engagement/recommendations',
      { params: queryParams },
    );
    return res.data.data || [];
  },
};

export default engagementApi;
