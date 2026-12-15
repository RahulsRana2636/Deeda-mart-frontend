import api, { getApiErrorMessage } from '@/lib/api-client';
import type {
  ActiveDealsOverview,
  CreatePromotionPayload,
  ProductActiveOfferSummary,
  Promotion,
  PromotionListResult,
  PromotionScope,
  PromotionStatusFilter,
  PromotionType,
} from '../types/promotion.types';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  summary?: PromotionListResult['summary'];
  pagination?: PromotionListResult['pagination'];
}

export const promotionApi = {
  async getActiveDeals(): Promise<ActiveDealsOverview> {
    try {
      const res = await api.get<ApiEnvelope<ActiveDealsOverview>>('/api/promotions/deals');
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load active deals.'));
    }
  },

  async getActiveCampaigns(): Promise<Promotion[]> {
    try {
      const res = await api.get<ApiEnvelope<Promotion[]>>('/api/promotions/campaigns/active');
      return res.data.data || [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load campaigns.'));
    }
  },

  async getProductOffers(
    productId: string,
  ): Promise<{ productId: string; summary: ProductActiveOfferSummary; promotions: Promotion[] }> {
    try {
      const res = await api.get<
        ApiEnvelope<{ productId: string; summary: ProductActiveOfferSummary; promotions: Promotion[] }>
      >(`/api/promotions/product/${productId}`);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load product offers.'));
    }
  },

  async getShopPromotions(shopId: string): Promise<Promotion[]> {
    try {
      const res = await api.get<ApiEnvelope<Promotion[]>>(`/api/promotions/shop/${shopId}`);
      return res.data.data || [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load shop promotions.'));
    }
  },

  async listPromotions(params?: {
    promoType?: PromotionType | 'all';
    scope?: PromotionScope | 'all';
    shopId?: string;
    status?: PromotionStatusFilter;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PromotionListResult> {
    try {
      const res = await api.get<ApiEnvelope<Promotion[]>>('/api/promotions/manage', { params });
      return {
        promotions: res.data.data || [],
        summary: res.data.summary || {
          total: 0,
          active: 0,
          scheduled: 0,
          expired: 0,
          inactive: 0,
        },
        pagination: res.data.pagination || {
          total: (res.data.data || []).length,
          page: params?.page || 1,
          limit: params?.limit || 20,
          totalPages: 1,
        },
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load promotions.'));
    }
  },

  async createPromotion(payload: CreatePromotionPayload): Promise<Promotion> {
    try {
      const res = await api.post<ApiEnvelope<Promotion>>('/api/promotions/manage', payload);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to create promotion.'));
    }
  },

  async updatePromotion(
    promotionId: string,
    payload: Partial<CreatePromotionPayload>,
  ): Promise<Promotion> {
    try {
      const res = await api.patch<ApiEnvelope<Promotion>>(
        `/api/promotions/manage/${promotionId}`,
        payload,
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update promotion.'));
    }
  },

  async togglePromotionStatus(promotionId: string, isActive: boolean): Promise<Promotion> {
    try {
      const res = await api.patch<ApiEnvelope<Promotion>>(
        `/api/promotions/manage/${promotionId}/status`,
        { isActive },
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to toggle promotion status.'));
    }
  },

  async deletePromotion(promotionId: string): Promise<void> {
    try {
      await api.delete(`/api/promotions/manage/${promotionId}`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to delete promotion.'));
    }
  },
};
