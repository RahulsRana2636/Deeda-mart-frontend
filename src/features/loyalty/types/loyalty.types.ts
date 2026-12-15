export type LoyaltyTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface LoyaltySettings {
  isEnabled: boolean;
  pointsPer100Inr: number;
  pointValueInr: number;
  minRedeemPoints: number;
  maxRedemptionPercent: number;
  pointsExpiryDays: number | null;
  referralEnabled: boolean;
  referralMinOrderAmount: number;
  referrerRewardPoints: number;
  refereeRewardPoints: number;
}

export interface LoyaltyAccount {
  userId: string;
  referralCode: string;
  availablePoints: number;
  pendingPoints: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  tier: LoyaltyTier;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltyLedgerEntry {
  id: string;
  userId: string;
  orderId: string | null;
  referralId: string | null;
  entryType: string;
  pointsDelta: number;
  balanceAfter: number;
  inrValue: number;
  status: 'pending' | 'completed' | 'voided';
  description: string;
  createdAt: string;
}

export interface ReferralRecord {
  id: string;
  referrerUserId: string;
  refereeUserId: string;
  refereeName?: string | null;
  refereeEmail?: string | null;
  referralCodeUsed: string;
  status: 'pending' | 'qualified' | 'rewarded' | 'voided';
  qualifyingOrderId: string | null;
  referrerRewardPoints: number;
  refereeRewardPoints: number;
  qualifiedAt: string | null;
  rewardedAt: string | null;
  createdAt: string;
}

export interface MyLoyaltyOverview {
  account: LoyaltyAccount;
  settings: LoyaltySettings;
  referrals: ReferralRecord[];
  referralSummary: {
    totalInvited: number;
    rewardedCount: number;
    pendingCount: number;
    totalBonusPointsEarned: number;
  };
  referredBy: {
    referralCodeUsed: string;
    status: string;
    refereeRewardPoints: number;
  } | null;
  ledger: LoyaltyLedgerEntry[];
}

export interface AdminLoyaltyOverview {
  settings: LoyaltySettings;
  stats: {
    totalAccounts: number;
    totalAvailablePoints: number;
    totalPendingPoints: number;
    totalLifetimeEarned: number;
    totalLifetimeRedeemed: number;
    totalReferrals: number;
    rewardedReferrals: number;
  };
  recentReferrals: ReferralRecord[];
  recentLedger: LoyaltyLedgerEntry[];
}

export interface CheckoutLoyaltyPreview {
  isEnabled: boolean;
  availablePoints: number;
  pendingPoints: number;
  pointValueInr: number;
  minRedeemPoints: number;
  maxRedemptionPercent: number;
  maxRedeemablePoints: number;
  pointsToRedeem: number;
  loyaltyDiscountAmount: number;
  pointsEarnedPending: number;
  error?: string | null;
}
