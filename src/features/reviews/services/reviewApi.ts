import api from '@/lib/api-client';
import type {
  AdminReviewQueue,
  CustomerMyReviews,
  ModerationStatus,
  PaginatedProductReviews,
  PaginatedShopReviews,
  ProductReview,
  ProductReviewEligibility,
  ProductReviewSortBy,
  ReviewImageUploadPayload,
  ReviewReport,
  ReviewReportReason,
  ReviewTargetType,
  SellerReviewsOverview,
  ShopReview,
} from '../types/review.types';

export const reviewApi = {
  async getProductReviews(
    productId: string,
    params?: {
      rating?: number;
      withPhotos?: boolean;
      sortBy?: ProductReviewSortBy;
      page?: number;
      limit?: number;
    },
  ): Promise<PaginatedProductReviews> {
    const res = await api.get<{ success: boolean; data: PaginatedProductReviews }>(
      `/api/reviews/products/${encodeURIComponent(productId)}`,
      { params },
    );
    return res.data.data;
  },

  async getShopReviews(
    shopId: string,
    params?: {
      sortBy?: 'newest' | 'highest_rating' | 'lowest_rating';
      page?: number;
      limit?: number;
    },
  ): Promise<PaginatedShopReviews> {
    const res = await api.get<{ success: boolean; data: PaginatedShopReviews }>(
      `/api/reviews/shops/${encodeURIComponent(shopId)}`,
      { params },
    );
    return res.data.data;
  },

  async checkProductEligibility(productId: string): Promise<ProductReviewEligibility> {
    const res = await api.get<{ success: boolean; data: ProductReviewEligibility }>(
      `/api/reviews/eligibility/product/${encodeURIComponent(productId)}`,
    );
    return res.data.data;
  },

  async getMyReviews(): Promise<CustomerMyReviews> {
    const res = await api.get<{ success: boolean; data: CustomerMyReviews }>('/api/reviews/my');
    return res.data.data;
  },

  async createProductReview(payload: {
    productId: string;
    orderItemId: string;
    rating: number;
    title?: string | null;
    comment: string;
    images?: ReviewImageUploadPayload[];
  }): Promise<ProductReview> {
    const res = await api.post<{ success: boolean; data: ProductReview }>(
      '/api/reviews/products',
      payload,
    );
    return res.data.data;
  },

  async updateProductReview(
    reviewId: string,
    payload: {
      rating?: number;
      title?: string | null;
      comment?: string;
      keepImageIds?: string[];
      newImages?: ReviewImageUploadPayload[];
    },
  ): Promise<ProductReview> {
    const res = await api.patch<{ success: boolean; data: ProductReview }>(
      `/api/reviews/products/${encodeURIComponent(reviewId)}`,
      payload,
    );
    return res.data.data;
  },

  async deleteProductReview(reviewId: string, reason?: string): Promise<void> {
    await api.delete(`/api/reviews/products/${encodeURIComponent(reviewId)}`, {
      data: reason ? { reason } : undefined,
    });
  },

  async toggleHelpfulVote(
    reviewId: string,
  ): Promise<{ reviewId: string; helpfulCount: number; userVoted: boolean }> {
    const res = await api.post<{
      success: boolean;
      data: { reviewId: string; helpfulCount: number; userVoted: boolean };
    }>(`/api/reviews/products/${encodeURIComponent(reviewId)}/helpful`);
    return res.data.data;
  },

  async createShopReview(payload: {
    sellerOrderId: string;
    shopRating: number;
    deliveryRating: number;
    serviceRating: number;
    feedback: string;
  }): Promise<ShopReview> {
    const res = await api.post<{ success: boolean; data: ShopReview }>(
      '/api/reviews/shops',
      payload,
    );
    return res.data.data;
  },

  async updateShopReview(
    reviewId: string,
    payload: {
      shopRating?: number;
      deliveryRating?: number;
      serviceRating?: number;
      feedback?: string;
    },
  ): Promise<ShopReview> {
    const res = await api.patch<{ success: boolean; data: ShopReview }>(
      `/api/reviews/shops/${encodeURIComponent(reviewId)}`,
      payload,
    );
    return res.data.data;
  },

  async deleteShopReview(reviewId: string, reason?: string): Promise<void> {
    await api.delete(`/api/reviews/shops/${encodeURIComponent(reviewId)}`, {
      data: reason ? { reason } : undefined,
    });
  },

  async reportReview(
    reviewType: ReviewTargetType,
    reviewId: string,
    payload: { reason: ReviewReportReason; details?: string },
  ): Promise<{ reportId: string; reportCount: number; autoFlagged: boolean }> {
    const res = await api.post<{
      success: boolean;
      data: { reportId: string; reportCount: number; autoFlagged: boolean };
    }>(`/api/reviews/${reviewType}/${encodeURIComponent(reviewId)}/report`, payload);
    return res.data.data;
  },

  async getSellerReviews(): Promise<SellerReviewsOverview> {
    const res = await api.get<{ success: boolean; data: SellerReviewsOverview }>(
      '/api/reviews/seller',
    );
    return res.data.data;
  },

  async getAdminQueue(params?: {
    reviewType?: ReviewTargetType | 'all';
    moderationStatus?: ModerationStatus | 'all';
    reportedOnly?: boolean;
    search?: string;
    limit?: number;
  }): Promise<AdminReviewQueue> {
    const res = await api.get<{ success: boolean; data: AdminReviewQueue }>('/api/reviews/admin', {
      params,
    });
    return res.data.data;
  },

  async adminModerateReview(
    reviewType: ReviewTargetType,
    reviewId: string,
    payload: { action: 'approve' | 'hide' | 'reject' | 'flag' | 'delete'; reason?: string },
  ): Promise<void> {
    await api.patch(
      `/api/reviews/admin/${reviewType}/${encodeURIComponent(reviewId)}/moderate`,
      payload,
    );
  },

  async adminUpdateReview(
    reviewType: ReviewTargetType,
    reviewId: string,
    payload: Record<string, unknown>,
  ): Promise<ProductReview | ShopReview> {
    const res = await api.patch<{ success: boolean; data: ProductReview | ShopReview }>(
      `/api/reviews/admin/${reviewType}/${encodeURIComponent(reviewId)}`,
      payload,
    );
    return res.data.data;
  },

  async adminDeleteReview(
    reviewType: ReviewTargetType,
    reviewId: string,
    reason?: string,
  ): Promise<void> {
    await api.delete(`/api/reviews/admin/${reviewType}/${encodeURIComponent(reviewId)}`, {
      data: reason ? { reason } : undefined,
    });
  },

  async adminResolveReport(
    reportId: string,
    payload: { status: 'reviewed_action_taken' | 'dismissed'; resolutionNotes?: string },
  ): Promise<ReviewReport> {
    const res = await api.post<{ success: boolean; data: ReviewReport }>(
      `/api/reviews/admin/reports/${encodeURIComponent(reportId)}/resolve`,
      payload,
    );
    return res.data.data;
  },
};

export default reviewApi;
