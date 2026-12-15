export type PromotionType =
  | 'flash_sale'
  | 'festival_campaign'
  | 'shop_promotion'
  | 'product_offer'
  | 'bulk_discount';

export type PromotionScope = 'platform' | 'shop';
export type PromotionFundedBy = 'platform' | 'seller';
export type PromotionTargetType = 'all' | 'categories' | 'shops' | 'products';
export type PromotionDiscountType = 'percentage' | 'fixed' | 'buy_x_get_y' | 'tiered';
export type BulkTierDiscountType = 'percentage' | 'fixed_per_unit' | 'fixed_total';
export type PromotionStatusFilter = 'all' | 'active' | 'scheduled' | 'expired' | 'inactive';

export interface PromotionProductTarget {
  id?: string;
  productId: string;
  productName?: string | null;
  overrideDiscountType?: 'percentage' | 'fixed' | null;
  overrideDiscountValue?: number | null;
  flashStockLimit?: number | null;
  flashSoldCount?: number;
}

export interface PromotionBulkTier {
  id?: string;
  minQuantity: number;
  discountType: BulkTierDiscountType;
  discountValue: number;
}

export interface Promotion {
  id: string;
  title: string;
  slug: string | null;
  description: string | null;
  badgeText: string | null;
  promoType: PromotionType;
  scope: PromotionScope;
  shopId: string | null;
  shopName?: string | null;
  fundedBy: PromotionFundedBy;
  targetType: PromotionTargetType;
  discountType: PromotionDiscountType;
  discountValue: number | null;
  minOrderValue: number;
  maxDiscountAmount: number | null;
  buyQuantity: number | null;
  getQuantity: number | null;
  getDiscountPercent: number | null;
  maxQtyPerUser: number | null;
  isStackable: boolean;
  allowCouponStacking: boolean;
  priority: number;
  startsAt: string;
  expiresAt: string | null;
  isActive: boolean;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
  bannerImageUrl: string | null;
  themeColor: string | null;
  createdAt: string;
  updatedAt: string;
  productTargets?: PromotionProductTarget[];
  categoryNames?: string[];
  shopIds?: string[];
  bulkTiers?: PromotionBulkTier[];
}

export interface AppliedPromotionBreakdown {
  promotionId: string;
  promoType: PromotionType;
  title: string;
  badgeText: string | null;
  scope: PromotionScope;
  fundedBy: PromotionFundedBy;
  shopId: string | null;
  discountType: string;
  eligibleSubtotal: number;
  discountAmount: number;
  allowCouponStacking: boolean;
}

export interface ProductActiveOfferSummary {
  bestOfferPrice: number | null;
  bestDiscountPercent: number;
  flashSale: {
    promotionId: string;
    title: string;
    badgeText: string | null;
    expiresAt: string | null;
    flashStockLimit: number | null;
    flashSoldCount: number;
    remainingStock: number | null;
    offerPrice: number;
  } | null;
  productOffer: {
    promotionId: string;
    title: string;
    badgeText: string | null;
    discountType: PromotionDiscountType;
    discountValue: number | null;
    buyQuantity: number | null;
    getQuantity: number | null;
    getDiscountPercent: number | null;
    expiresAt: string | null;
    offerPrice: number | null;
  } | null;
  bulkTiers: Array<{
    promotionId: string;
    title: string;
    minQuantity: number;
    discountType: BulkTierDiscountType;
    discountValue: number;
    effectiveUnitPrice: number;
  }>;
  campaigns: Array<{
    promotionId: string;
    promoType: 'festival_campaign' | 'shop_promotion';
    title: string;
    badgeText: string | null;
    discountType: PromotionDiscountType;
    discountValue: number | null;
    minOrderValue: number;
    expiresAt: string | null;
  }>;
}

export interface FlashSaleProductCard {
  promotionId: string;
  promotionTitle: string;
  badgeText: string | null;
  expiresAt: string | null;
  flashStockLimit: number | null;
  flashSoldCount: number;
  remainingStock: number | null;
  productId: string;
  productName: string;
  productImageUrl: string | null;
  shopId: string;
  shopName: string | null;
  originalPrice: number;
  sellingPrice: number;
  offerPrice: number;
  discountPercent: number;
}

export interface ActiveDealsOverview {
  flashSales: Array<{
    promotion: Promotion;
    items: FlashSaleProductCard[];
  }>;
  festivalCampaigns: Promotion[];
  shopPromotions: Promotion[];
  productOffers: Promotion[];
  bulkDiscounts: Promotion[];
}

export interface PromotionListSummary {
  total: number;
  active: number;
  scheduled: number;
  expired: number;
  inactive: number;
}

export interface PromotionListResult {
  promotions: Promotion[];
  summary: PromotionListSummary;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreatePromotionPayload {
  title: string;
  description?: string | null;
  badgeText?: string | null;
  promoType: PromotionType;
  scope: PromotionScope;
  shopId?: string | null;
  targetType: PromotionTargetType;
  discountType: PromotionDiscountType;
  discountValue?: number | null;
  minOrderValue?: number;
  maxDiscountAmount?: number | null;
  buyQuantity?: number | null;
  getQuantity?: number | null;
  getDiscountPercent?: number | null;
  maxQtyPerUser?: number | null;
  isStackable?: boolean;
  allowCouponStacking?: boolean;
  priority?: number;
  startsAt?: string;
  expiresAt?: string | null;
  isActive?: boolean;
  bannerTitle?: string | null;
  bannerSubtitle?: string | null;
  bannerImageUrl?: string | null;
  themeColor?: string | null;
  productTargets?: Array<{
    productId: string;
    overrideDiscountType?: 'percentage' | 'fixed' | null;
    overrideDiscountValue?: number | null;
    flashStockLimit?: number | null;
  }>;
  categoryNames?: string[];
  shopIds?: string[];
  bulkTiers?: PromotionBulkTier[];
}
