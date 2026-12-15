import { create } from 'zustand';
import api, { getApiErrorMessage } from '@/lib/api-client';
import type { AdminAnalyticsResponse } from '@/features/admin/types/adminMarketplace.types';

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalProducts: number;
  totalShops: number;
  totalWholesalers: number;
}

interface FetchOptions {
  force?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

interface AdminStatsState {
  stats: AdminStats | null;
  analytics: AdminAnalyticsResponse | null;
  loading: boolean;
  isInitialized: boolean;
  lastFetched: number | null;
  error: string | null;
  fetchStats: (options?: FetchOptions) => Promise<void>;
  fetchAnalytics: (options?: FetchOptions) => Promise<void>;
  invalidate: () => void;
  reset: () => void;
}

const ADMIN_STATS_CACHE_TTL = 2 * 60 * 1000;

const initialState = {
  stats: null,
  analytics: null,
  loading: false,
  isInitialized: false,
  lastFetched: null,
  error: null,
};

export const useAdminStatsStore = create<AdminStatsState>((set, get) => ({
  ...initialState,

  fetchAnalytics: async (options?: FetchOptions) => {
    const { isInitialized, lastFetched, analytics } = get();
    const hasCustomRange = Boolean(options?.dateFrom || options?.dateTo);
    const isCacheValid =
      !options?.force &&
      !hasCustomRange &&
      isInitialized &&
      lastFetched !== null &&
      Date.now() - lastFetched < ADMIN_STATS_CACHE_TTL;

    if (isCacheValid && analytics) return;

    if (!analytics) {
      set({ loading: true, error: null });
    } else {
      set({ error: null });
    }

    try {
      const response = await api.get('/api/admin/analytics', {
        params: {
          ...(options?.dateFrom ? { dateFrom: options.dateFrom } : {}),
          ...(options?.dateTo ? { dateTo: options.dateTo } : {}),
        },
      });
      const data = response.data.data as AdminAnalyticsResponse;
      set({
        analytics: data,
        stats: {
          totalUsers: data.summary.totalUsers,
          activeUsers: data.summary.totalCustomers,
          totalProducts: data.summary.totalProducts,
          totalShops: data.summary.totalShops,
          totalWholesalers: data.summary.totalWholesalers,
        },
        isInitialized: true,
        lastFetched: Date.now(),
        loading: false,
        error: null,
      });
    } catch (err) {
      // Fallback to legacy /stats if analytics RPC hasn't been deployed yet
      try {
        const legacyRes = await api.get('/api/admin/stats');
        set({
          stats: legacyRes.data.stats || legacyRes.data,
          isInitialized: true,
          lastFetched: Date.now(),
          loading: false,
          error: getApiErrorMessage(err, 'Analytics RPC unavailable; showing basic stats.'),
        });
      } catch (legacyErr) {
        set({
          error: getApiErrorMessage(legacyErr, 'Failed to fetch dashboard analytics.'),
          loading: false,
        });
      }
    }
  },

  fetchStats: async (options?: FetchOptions) => {
    await get().fetchAnalytics(options);
  },

  invalidate: () => set({ lastFetched: null }),

  reset: () => set(initialState),
}));
