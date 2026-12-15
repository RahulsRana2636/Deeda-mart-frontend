import api from '@/lib/api-client';
import type {
  GuestSearchHistoryEntry,
  ProductSearchResult,
  SearchAnalyticsSummary,
  SearchFacets,
  SearchFilterState,
  SearchHistoryEntry,
  SearchSuggestionsResult,
} from '../types/search.types';

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data: T;
}

const buildSearchParams = (
  filters: Partial<SearchFilterState>,
  trackAnalytics = true,
): Record<string, string | number> => {
  const params: Record<string, string | number> = {};
  if (filters.query && filters.query.trim()) params.q = filters.query.trim();
  if (filters.categories?.length) params.categories = filters.categories.join(',');
  if (filters.categoryIds?.length) params.categoryIds = filters.categoryIds.join(',');
  if (filters.brands?.length) params.brands = filters.brands.join(',');
  if (filters.brandIds?.length) params.brandIds = filters.brandIds.join(',');
  if (filters.shopIds?.length) params.shopIds = filters.shopIds.join(',');
  if (filters.minPrice !== null && filters.minPrice !== undefined) params.minPrice = filters.minPrice;
  if (filters.maxPrice !== null && filters.maxPrice !== undefined) params.maxPrice = filters.maxPrice;
  if (filters.minRating !== null && filters.minRating !== undefined) params.minRating = filters.minRating;
  if (filters.availability) params.availability = filters.availability;
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;
  params.track = trackAnalytics ? 'true' : 'false';
  return params;
};

export const searchApi = {
  async searchProducts(
    filters: Partial<SearchFilterState>,
    options?: { sessionId?: string | null; trackAnalytics?: boolean },
  ): Promise<ProductSearchResult> {
    const params = buildSearchParams(filters, options?.trackAnalytics ?? true);
    const headers: Record<string, string> = {};
    if (options?.sessionId) {
      headers['x-search-session'] = options.sessionId;
    }

    const res = await api.get<ApiEnvelope<ProductSearchResult>>('/api/search/products', {
      params,
      headers,
    });
    return res.data.data;
  },

  async getSuggestions(query: string, limit = 10): Promise<SearchSuggestionsResult> {
    const res = await api.get<ApiEnvelope<SearchSuggestionsResult>>('/api/search/suggestions', {
      params: { q: query, limit },
    });
    return res.data.data;
  },

  async getFacets(filters?: Partial<SearchFilterState>): Promise<SearchFacets> {
    const params = filters ? buildSearchParams(filters, false) : {};
    const res = await api.get<ApiEnvelope<SearchFacets>>('/api/search/facets', { params });
    return res.data.data;
  },

  async getTrending(limit = 8): Promise<Array<{ query: string; searchCount: number }>> {
    const res = await api.get<ApiEnvelope<Array<{ query: string; searchCount: number }>>>(
      '/api/search/trending',
      { params: { limit } },
    );
    return res.data.data || [];
  },

  async getHistory(limit = 15): Promise<SearchHistoryEntry[]> {
    const res = await api.get<ApiEnvelope<SearchHistoryEntry[]>>('/api/search/history', {
      params: { limit },
    });
    return res.data.data || [];
  },

  async recordHistory(payload: {
    query: string;
    sessionId?: string | null;
    filters?: Record<string, unknown>;
    sortBy?: string;
    resultsCount?: number;
  }): Promise<{ eventId: string | null }> {
    const res = await api.post<ApiEnvelope<{ eventId: string | null }>>(
      '/api/search/history',
      payload,
    );
    return res.data.data;
  },

  async mergeGuestHistory(items: GuestSearchHistoryEntry[]): Promise<SearchHistoryEntry[]> {
    const res = await api.post<ApiEnvelope<SearchHistoryEntry[]>>(
      '/api/search/history/merge',
      { items },
    );
    return res.data.data || [];
  },

  async deleteHistoryItem(id: string): Promise<{ deleted: boolean }> {
    const res = await api.delete<ApiEnvelope<{ deleted: boolean }>>(
      `/api/search/history/${encodeURIComponent(id)}`,
    );
    return res.data.data;
  },

  async clearHistory(): Promise<{ cleared: boolean }> {
    const res = await api.delete<ApiEnvelope<{ cleared: boolean }>>('/api/search/history');
    return res.data.data;
  },

  async recordClick(payload: {
    eventId?: string | null;
    query?: string;
    productId: string;
    position?: number;
  }): Promise<{ recorded: boolean }> {
    const res = await api.post<ApiEnvelope<{ recorded: boolean }>>(
      '/api/search/analytics/click',
      payload,
    );
    return res.data.data;
  },

  async getAdminAnalytics(days = 30): Promise<SearchAnalyticsSummary> {
    const res = await api.get<ApiEnvelope<SearchAnalyticsSummary>>(
      '/api/search/admin/analytics',
      { params: { days } },
    );
    return res.data.data;
  },
};

export default searchApi;
