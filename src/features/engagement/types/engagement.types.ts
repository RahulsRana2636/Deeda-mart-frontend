export type ProductAlertType = 'back_in_stock' | 'price_drop';
export type ProductAlertStatusValue = 'active' | 'notified' | 'cancelled';

export type RelationReason =
  | 'frequently_bought_together'
  | 'same_category'
  | 'same_brand'
  | 'similar_price'
  | 'top_rated';

export type RecommendationReason =
  | 'based_on_activity'
  | 'trending'
  | 'top_rated';

export interface EngagementProductSnapshot {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  discount_price?: number | null;
  effectivePrice: number;
  image_url?: string | null;
  category?: string | null;
  brand?: string | null;
  quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  low_stock_threshold: number;
  availability: 'In Stock' | 'Out of Stock';
  average_rating: number;
  review_count: number;
  shop_id?: string | null;
  shop?: {
    id: string;
    name?: string | null;
  } | null;
}

export interface WishlistItem {
  id: string;
  userId: string;
  productId: string;
  addedPrice: number;
  notifyPriceDrop: boolean;
  notifyBackInStock: boolean;
  createdAt: string;
  updatedAt: string;
  priceDropAmount: number;
  priceDropPercent: number;
  product: EngagementProductSnapshot;
}

export interface RecentlyViewedItem {
  id?: string;
  userId?: string;
  productId: string;
  viewCount: number;
  viewedAt: string;
  product: EngagementProductSnapshot;
}

export interface ProductAlertSubscription {
  id: string;
  userId: string;
  productId: string;
  alertType: ProductAlertType;
  targetPrice: number | null;
  baselinePrice: number | null;
  status: ProductAlertStatusValue;
  lastNotifiedAt: string | null;
  lastNotifiedPrice: number | null;
  createdAt: string;
  updatedAt: string;
  product?: EngagementProductSnapshot | null;
}

export interface ProductAlertStatusSummary {
  productId: string;
  backInStockSubscribed: boolean;
  backInStockSubscription: ProductAlertSubscription | null;
  priceDropSubscribed: boolean;
  priceDropSubscription: ProductAlertSubscription | null;
}

export interface RelatedProduct extends EngagementProductSnapshot {
  relationReason: RelationReason;
  score: number;
}

export interface RecommendedProduct extends EngagementProductSnapshot {
  recommendationReason: RecommendationReason;
  score: number;
}

export interface FrequentlyBoughtTogetherProduct extends EngagementProductSnapshot {
  coPurchaseCount: number;
  confidenceScore: number;
  isComplementaryFallback: boolean;
}

export interface GuestRecentEntry {
  productId: string;
  viewedAt: string;
}
