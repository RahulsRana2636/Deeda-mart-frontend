'use client';

import { create } from 'zustand';
import { promotionApi } from '../services/promotionApi';
import type { ActiveDealsOverview, Promotion } from '../types/promotion.types';

interface PromotionStoreState {
  deals: ActiveDealsOverview | null;
  campaigns: Promotion[];
  loadingDeals: boolean;
  error: string | null;
  fetchDeals: () => Promise<void>;
  fetchCampaigns: () => Promise<void>;
}

export const usePromotionStore = create<PromotionStoreState>((set) => ({
  deals: null,
  campaigns: [],
  loadingDeals: false,
  error: null,

  fetchDeals: async () => {
    set({ loadingDeals: true, error: null });
    try {
      const deals = await promotionApi.getActiveDeals();
      set({ deals, campaigns: deals.festivalCampaigns, loadingDeals: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to load deals',
        loadingDeals: false,
      });
    }
  },

  fetchCampaigns: async () => {
    try {
      const campaigns = await promotionApi.getActiveCampaigns();
      set({ campaigns });
    } catch {
      // Non-critical storefront banner
    }
  },
}));
