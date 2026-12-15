'use client';

import { create } from 'zustand';
import { loyaltyApi } from '../services/loyaltyApi';
import type { MyLoyaltyOverview } from '../types/loyalty.types';

interface LoyaltyStoreState {
  overview: MyLoyaltyOverview | null;
  loading: boolean;
  error: string | null;
  redeemAtCheckout: boolean;
  requestedPoints: number | null;
  fetchOverview: () => Promise<void>;
  setRedeemAtCheckout: (redeem: boolean, points?: number | null) => void;
  resetCheckoutRedemption: () => void;
  reset: () => void;
}

export const useLoyaltyStore = create<LoyaltyStoreState>((set) => ({
  overview: null,
  loading: false,
  error: null,
  redeemAtCheckout: false,
  requestedPoints: null,

  fetchOverview: async () => {
    set({ loading: true, error: null });
    try {
      const overview = await loyaltyApi.getMyOverview();
      set({ overview, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to load rewards',
        loading: false,
      });
    }
  },

  setRedeemAtCheckout: (redeem, points = null) =>
    set({ redeemAtCheckout: redeem, requestedPoints: redeem ? points : null }),

  resetCheckoutRedemption: () => set({ redeemAtCheckout: false, requestedPoints: null }),

  reset: () =>
    set({
      overview: null,
      loading: false,
      error: null,
      redeemAtCheckout: false,
      requestedPoints: null,
    }),
}));
