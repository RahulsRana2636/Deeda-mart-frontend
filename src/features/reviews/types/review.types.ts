export type ModerationStatus = 'published' | 'flagged' | 'hidden' | 'rejected';

export type ReviewTargetType = 'product' | 'shop';

export type ReviewReportReason =
  | 'spam'
  | 'abusive'
  | 'fake_review'
  | 'irrelevant'
  | 'inappropriate_image'
  | 'other';

export type ReviewReportStatus = 'pending' | 'reviewed_action_taken' | 'dismissed';

export type ProductReviewSortBy = 'newest' | 'highest_rating' | 'lowest_rating' | 'most_helpful';

export interface ProductReviewImage {
  id: string;
  imageUrl: string;
  publicId?: string | null;
  sortOrder: number;
}

export interface ProductReview {
  id: string;
  productId: string;
  productName?: string | null;
  productImageUrl?: string | null;
  shopId?: string | null;
  shopName?: string | null;
  userId: string;
  authorName: string;
  authorAvatarUrl?: string | null;
  orderId: string;
  sellerOrderId: string;
  orderItemId: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  isEdited: boolean;
  editedAt: string | null;
  helpfulCount: number;
  userHasVotedHelpful: boolean;
  reportCount: number;
  moderationStatus: ModerationStatus;
  moderationReason?: string | null;
  moderatedAt?: string | null;
  images: ProductReviewImage[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductRatingSummary {
  productId: string;
  averageRating: number;
  reviewCount: number;
  verifiedCount: number;
  breakdown: {
    '1': number;
    '2': number;
    '3': number;
    '4': number;
    '5': number;
  };
}

export interface PaginatedProductReviews {
  summary: ProductRatingSummary;
  reviews: ProductReview[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ShopReview {
  id: string;
  shopId: string;
  shopName?: string | null;
  userId: string;
  authorName: string;
  authorAvatarUrl?: string | null;
  orderId: string;
  sellerOrderId: string;
  shopRating: number;
  deliveryRating: number;
  serviceRating: number;
  feedback: string;
  isVerifiedPurchase: boolean;
  isEdited: boolean;
  editedAt: string | null;
  reportCount: number;
  moderationStatus: ModerationStatus;
  moderationReason?: string | null;
  moderatedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShopRatingSummary {
  shopId: string;
  averageRating: number;
  deliveryRating: number;
  serviceRating: number;
  reviewCount: number;
}

export interface PaginatedShopReviews {
  summary: ShopRatingSummary;
  reviews: ShopReview[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ProductReviewEligibilityItem {
  orderId: string;
  orderNumber: string;
  sellerOrderId: string;
  orderItemId: string;
  deliveredAt: string | null;
  selectedVariant: Record<string, unknown>;
}

export interface ProductReviewEligibility {
  canReview: boolean;
  eligibleItems: ProductReviewEligibilityItem[];
  existingReviews: ProductReview[];
}

export interface PendingReviewOrderItem {
  orderId: string;
  orderNumber: string;
  sellerOrderId: string;
  orderItemId: string;
  productId: string;
  productName: string;
  productImageUrl: string | null;
  shopId: string;
  shopName: string;
  deliveredAt: string | null;
}

export interface PendingShopReview {
  orderId: string;
  orderNumber: string;
  sellerOrderId: string;
  shopId: string;
  shopName: string;
  deliveredAt: string | null;
}

export interface CustomerMyReviews {
  productReviews: ProductReview[];
  shopReviews: ShopReview[];
  pendingProductItems: PendingReviewOrderItem[];
  pendingShops: PendingShopReview[];
}

export interface SellerReviewsOverview {
  shops: Array<{
    id: string;
    name: string;
    averageRating: number;
    deliveryRating: number;
    serviceRating: number;
    reviewCount: number;
  }>;
  summary: {
    totalProductReviews: number;
    averageProductRating: number;
    totalShopReviews: number;
    averageShopRating: number;
    averageDeliveryRating: number;
    averageServiceRating: number;
  };
  productReviews: ProductReview[];
  shopReviews: ShopReview[];
}

export interface ReviewReport {
  id: string;
  reviewType: ReviewTargetType;
  productReviewId: string | null;
  shopReviewId: string | null;
  reporterId: string;
  reporterName: string;
  reporterRole: string;
  reason: ReviewReportReason;
  details: string | null;
  status: ReviewReportStatus;
  reviewedBy: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
  reviewPreview?: {
    authorName: string;
    rating: number;
    text: string;
    moderationStatus: ModerationStatus;
    targetName: string;
  } | null;
}

export interface AdminReviewQueue {
  productReviews: ProductReview[];
  shopReviews: ShopReview[];
  reports: ReviewReport[];
}

export interface ReviewImageUploadPayload {
  imageDataUri?: string;
  imageUrl?: string;
  mimeType?: string;
  fileName?: string;
}
