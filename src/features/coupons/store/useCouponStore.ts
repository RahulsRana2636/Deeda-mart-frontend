import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { couponApi } from '../services/couponApi';
import type { AppliedCouponPreview, EligibleCoupon } from '../types/coupon.types';

interface CouponStoreState {
  appliedCouponCode: string | null;
  appliedCoupon: AppliedCouponPreview | null;
  eligibleCoupons: EligibleCoupon[];
  loadingEligible: boolean;
  validating: boolean;
  couponError: string | null;

  fetchEligibleCoupons: () => Promise<void>;
  applyCoupon: (code: string) => Promise<AppliedCouponPreview>;
  revalidateAppliedCoupon: () => Promise<void>;
  removeCoupon: () => void;
  clearError: () => void;
}

export const useCouponStore = create<CouponStoreState>()(
  persist(
    (set, get) => ({
      appliedCouponCode: null,
      appliedCoupon: null,
      eligibleCoupons: [],
      loadingEligible: false,
      validating: false,
      couponError: null,

      fetchEligibleCoupons: async () => {
        set({ loadingEligible: true });
        try {
          const coupons = await couponApi.getEligibleCoupons();
          set({ eligibleCoupons: coupons, loadingEligible: false });
        } catch {
          set({ loadingEligible: false });
        }
      },

      applyCoupon: async (code: string) => {
        const normalized = code.trim().toUpperCase();
        set({ validating: true, couponError: null });
        try {
          const result = await couponApi.validateCoupon(normalized);
          set({
            appliedCouponCode: result.code,
            appliedCoupon: result,
            validating: false,
            couponError: null,
          });
          return result;
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Coupon could not be applied.';
          set({ validating: false, couponError: message });
          throw new Error(message);
        }
      },

      revalidateAppliedCoupon: async () => {
        const code = get().appliedCouponCode;
        if (!code) {
          set({ appliedCoupon: null, couponError: null });
          return;
        }
        try {
          const result = await couponApi.validateCoupon(code);
          set({
            appliedCouponCode: result.code,
            appliedCoupon: result,
            couponError: null,
          });
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Applied coupon is no longer eligible.';
          set({
            appliedCouponCode: null,
            appliedCoupon: null,
            couponError: message,
          });
        }
      },

      removeCoupon: () => {
        set({
          appliedCouponCode: null,
          appliedCoupon: null,
          couponError: null,
        });
      },

      clearError: () => set({ couponError: null }),
    }),
    {
      name: 'deeda-mart-coupon-state',
      partialize: (state) => ({
        appliedCouponCode: state.appliedCouponCode,
      }),
    },
  ),
);
