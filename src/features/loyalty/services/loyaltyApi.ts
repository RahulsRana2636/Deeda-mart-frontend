import api, { getApiErrorMessage } from '@/lib/api-client';
import type {
  AdminLoyaltyOverview,
  LoyaltyAccount,
  LoyaltySettings,
  MyLoyaltyOverview,
  ReferralRecord,
} from '../types/loyalty.types';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const loyaltyApi = {
  async getMyOverview(): Promise<MyLoyaltyOverview> {
    try {
      const res = await api.get<ApiEnvelope<MyLoyaltyOverview>>('/api/loyalty/me');
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load loyalty & referral overview.'));
    }
  },

  async validateReferralCode(
    code: string,
  ): Promise<{ valid: boolean; referralCode: string; rewardPoints: number }> {
    try {
      const res = await api.get<
        ApiEnvelope<{ valid: boolean; referralCode: string; rewardPoints: number }>
      >(`/api/loyalty/validate-referral/${encodeURIComponent(code.trim().toUpperCase())}`);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Invalid referral code.'));
    }
  },

  async applyReferralCode(referralCode: string): Promise<ReferralRecord> {
    try {
      const res = await api.post<ApiEnvelope<ReferralRecord>>('/api/loyalty/referrals/apply', {
        referralCode: referralCode.trim().toUpperCase(),
      });
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Could not apply referral code.'));
    }
  },

  async getAdminOverview(): Promise<AdminLoyaltyOverview> {
    try {
      const res = await api.get<ApiEnvelope<AdminLoyaltyOverview>>('/api/loyalty/admin/overview');
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load loyalty admin overview.'));
    }
  },

  async updateAdminSettings(payload: Partial<LoyaltySettings>): Promise<LoyaltySettings> {
    try {
      const res = await api.patch<ApiEnvelope<LoyaltySettings>>(
        '/api/loyalty/admin/settings',
        payload,
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update loyalty settings.'));
    }
  },

  async adjustCustomerPoints(payload: {
    userId: string;
    pointsDelta: number;
    reason: string;
  }): Promise<LoyaltyAccount> {
    try {
      const res = await api.post<ApiEnvelope<LoyaltyAccount>>('/api/loyalty/admin/adjust', payload);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to adjust loyalty points.'));
    }
  },
};
