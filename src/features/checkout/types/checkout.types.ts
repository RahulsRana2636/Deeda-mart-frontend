import type { AppliedCouponPreview } from '@/features/coupons/types/coupon.types';
import type { AppliedPromotionBreakdown } from '@/features/promotions/types/promotion.types';
import type { CheckoutLoyaltyPreview } from '@/features/loyalty/types/loyalty.types';

export interface CheckoutItem {
  productId: string;
  shopId?: string;
  shopName?: string | null;
  category?: string | null;
  name: string;
  imageUrl: string | null;
  quantity: number;
  originalUnitPrice: number;
  unitPrice: number;
  subtotal: number;
  discount: number;
  promotionDiscount?: number;
  promotionLabel?: string | null;
  availability?: "In Stock" | "Out of Stock" | string;
}

export interface CheckoutAddress {
  id: string;
  recipientName: string;
  phone: string;
  houseBuilding: string;
  street: string | null;
  landmark: string | null;
  locality: string | null;
  village: string | null;
  city: string;
  district: string | null;
  state: string;
  postalCode: string;
  country: string;
}

export interface CheckoutSummary {
  originalSubtotal: number;
  productDiscount?: number;
  promotionDiscount?: number;
  couponDiscount?: number;
  loyaltyDiscount?: number;
  discount: number;
  itemTotal: number;
  deliveryCharge: number;
  total: number;
  appliedCoupon?: AppliedCouponPreview | null;
  appliedPromotions?: AppliedPromotionBreakdown[];
  loyalty?: CheckoutLoyaltyPreview | null;
  couponError?: string | null;
}

export interface CheckoutPreview {
  items: CheckoutItem[];
  address: CheckoutAddress;
  summary: CheckoutSummary;
}

export interface CheckoutApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export type PaymentMethod = "cod" | "upi" | "card" | "netbanking";
