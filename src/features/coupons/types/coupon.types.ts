export type CouponScope = 'platform' | 'shop';
export type CouponFundedBy = 'platform' | 'seller';
export type CouponDiscountType = 'fixed' | 'percentage';
export type CouponRedemptionStatus = 'reserved' | 'redeemed' | 'released';
export type CouponStatusFilter = 'all' | 'active' | 'inactive' | 'expired' | 'scheduled';

export interface CouponAllowedUserSummary {
  userId: string;
  email: string;
  name: string | null;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string | null;
  scope: CouponScope;
  shopId: string | null;
  shopName?: string | null;
  fundedBy: CouponFundedBy;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount: number | null;
  startsAt: string;
  expiresAt: string | null;
  usageLimitTotal: number | null;
  usageLimitPerUser: number | null;
  usageCount: number;
  firstOrderOnly: boolean;
  isUserSpecific: boolean;
  isActive: boolean;
  isPublic: boolean;
  createdBy: string | null;
  createdByRole: 'admin' | 'shopkeeper';
  createdAt: string;
  updatedAt: string;
  allowedUsers?: CouponAllowedUserSummary[];
}

export interface CouponRedemption {
  id: string;
  couponId: string;
  orderId: string;
  orderNumber?: string | null;
  userId: string;
  userEmail?: string | null;
  userName?: string | null;
  couponCodeSnapshot: string;
  scopeSnapshot: CouponScope;
  fundedBySnapshot: CouponFundedBy;
  shopIdSnapshot: string | null;
  discountTypeSnapshot: CouponDiscountType;
  discountValueSnapshot: number;
  eligibleSubtotalAmount: number;
  discountAmount: number;
  status: CouponRedemptionStatus;
  reservedAt: string;
  redeemedAt: string | null;
  releasedAt: string | null;
  releaseReason: string | null;
  createdAt: string;
}

export interface OrderCouponSnapshot {
  couponId: string;
  code: string;
  title: string;
  scope: CouponScope;
  fundedBy: CouponFundedBy;
  shopId: string | null;
  shopName: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount: number | null;
  firstOrderOnly: boolean;
  isUserSpecific: boolean;
  eligibleSubtotal: number;
  discountAmount: number;
  appliedAt: string;
}

export interface SellerOrderCouponSnapshot {
  couponId: string;
  code: string;
  title: string;
  scope: CouponScope;
  fundedBy: CouponFundedBy;
  couponDiscountAllocated: number;
  platformSubsidy: number;
  sellerAbsorbedDiscount: number;
}

export interface AppliedCouponPreview {
  couponId: string;
  code: string;
  title: string;
  description: string | null;
  scope: CouponScope;
  fundedBy: CouponFundedBy;
  shopId: string | null;
  shopName: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount: number | null;
  firstOrderOnly: boolean;
  isUserSpecific: boolean;
  eligibleSubtotal: number;
  discountAmount: number;
}

export interface EligibleCoupon {
  couponId: string;
  code: string;
  title: string;
  description: string | null;
  scope: CouponScope;
  fundedBy: CouponFundedBy;
  shopId: string | null;
  shopName: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount: number | null;
  startsAt: string;
  expiresAt: string | null;
  firstOrderOnly: boolean;
  isUserSpecific: boolean;
  usageLimitPerUser: number | null;
  isEligible: boolean;
  estimatedDiscount: number;
  shortfallAmount?: number;
  ineligibilityReason?: string;
  failureCode?: string;
}

export interface CouponListSummary {
  totalCoupons: number;
  activeCoupons: number;
  totalRedemptions: number;
  expiredCoupons: number;
}

export interface CouponListResult {
  coupons: Coupon[];
  summary: CouponListSummary;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CouponDetailsResult {
  coupon: Coupon;
  recentRedemptions: CouponRedemption[];
  totalDiscountGiven: number;
}

export interface CreateCouponPayload {
  code: string;
  title: string;
  description?: string | null;
  scope: CouponScope;
  shopId?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderValue?: number;
  maxDiscountAmount?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  usageLimitTotal?: number | null;
  usageLimitPerUser?: number | null;
  firstOrderOnly?: boolean;
  isUserSpecific?: boolean;
  allowedUserEmails?: string[];
  allowedUserIds?: string[];
  isActive?: boolean;
  isPublic?: boolean;
}

export interface CustomerCouponHistoryItem {
  redemptionId: string;
  couponId: string;
  orderId: string;
  orderNumber: string | null;
  code: string;
  title: string | null;
  scope: CouponScope;
  fundedBy: CouponFundedBy;
  shopId: string | null;
  shopName: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  eligibleSubtotalAmount: number;
  discountAmount: number;
  status: CouponRedemptionStatus;
  reservedAt: string;
  redeemedAt: string | null;
  releasedAt: string | null;
  releaseReason: string | null;
}

export interface CustomerExpiredCoupon {
  couponId: string;
  code: string;
  title: string;
  description: string | null;
  scope: CouponScope;
  shopId: string | null;
  shopName: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount: number | null;
  firstOrderOnly: boolean;
  isUserSpecific: boolean;
  startsAt: string;
  expiresAt: string;
  userRedemptionCount: number;
}

export interface MyCouponsOverview {
  available: EligibleCoupon[];
  used: CustomerCouponHistoryItem[];
  expired: CustomerExpiredCoupon[];
  summary: {
    availableCount: number;
    usedCount: number;
    expiredCount: number;
    totalSaved: number;
  };
}

export type UpdateCouponPayload = Partial<Omit<CreateCouponPayload, 'code' | 'scope' | 'shopId'>>;
