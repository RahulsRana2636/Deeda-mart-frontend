import api, { getApiErrorMessage } from '@/lib/api-client';
import type {
  AppliedCouponPreview,
  Coupon,
  CouponDetailsResult,
  CouponListResult,
  CouponScope,
  CouponStatusFilter,
  CreateCouponPayload,
  EligibleCoupon,
  MyCouponsOverview,
  UpdateCouponPayload,
} from '../types/coupon.types';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  summary?: CouponListResult['summary'];
  pagination?: CouponListResult['pagination'];
}

export const couponApi = {
  async getMyCoupons(): Promise<MyCouponsOverview> {
    try {
      const res = await api.get<ApiEnvelope<MyCouponsOverview>>('/api/coupons/my-coupons');
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load your coupons.'));
    }
  },

  async getEligibleCoupons(): Promise<EligibleCoupon[]> {
    try {
      const res = await api.get<ApiEnvelope<EligibleCoupon[]>>('/api/coupons/eligible');
      return res.data.data || [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load available coupons.'));
    }
  },

  async validateCoupon(code: string): Promise<AppliedCouponPreview> {
    try {
      const res = await api.post<ApiEnvelope<AppliedCouponPreview>>('/api/coupons/validate', {
        code: code.trim().toUpperCase(),
      });
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Coupon could not be applied.'));
    }
  },

  async listCoupons(params?: {
    scope?: CouponScope | 'all';
    shopId?: string;
    status?: CouponStatusFilter;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<CouponListResult> {
    try {
      const res = await api.get<ApiEnvelope<Coupon[]>>('/api/coupons/manage', { params });
      return {
        coupons: res.data.data || [],
        summary: res.data.summary || {
          totalCoupons: 0,
          activeCoupons: 0,
          totalRedemptions: 0,
          expiredCoupons: 0,
        },
        pagination: res.data.pagination || {
          total: (res.data.data || []).length,
          page: params?.page || 1,
          limit: params?.limit || 20,
          totalPages: 1,
        },
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch coupons.'));
    }
  },

  async getCouponById(couponId: string): Promise<CouponDetailsResult> {
    try {
      const res = await api.get<ApiEnvelope<CouponDetailsResult>>(
        `/api/coupons/manage/${encodeURIComponent(couponId)}`,
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch coupon details.'));
    }
  },

  async createCoupon(payload: CreateCouponPayload): Promise<Coupon> {
    try {
      const res = await api.post<ApiEnvelope<Coupon>>('/api/coupons/manage', payload);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to create coupon.'));
    }
  },

  async updateCoupon(couponId: string, payload: UpdateCouponPayload): Promise<Coupon> {
    try {
      const res = await api.patch<ApiEnvelope<Coupon>>(
        `/api/coupons/manage/${encodeURIComponent(couponId)}`,
        payload,
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update coupon.'));
    }
  },

  async toggleCouponStatus(couponId: string, isActive: boolean): Promise<Coupon> {
    try {
      const res = await api.patch<ApiEnvelope<Coupon>>(
        `/api/coupons/manage/${encodeURIComponent(couponId)}/status`,
        { isActive },
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update coupon status.'));
    }
  },

  async deleteCoupon(couponId: string): Promise<void> {
    try {
      await api.delete(`/api/coupons/manage/${encodeURIComponent(couponId)}`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to delete coupon.'));
    }
  },
};
