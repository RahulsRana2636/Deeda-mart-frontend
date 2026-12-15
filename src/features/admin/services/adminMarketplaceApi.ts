import api from '@/lib/api-client';
import type {
  AdminAnalyticsResponse,
  AdminOrderHistoryItem,
  AdminPaymentDetailPayload,
  AdminPaymentItem,
  AdminPaymentMetrics,
  AdminUserDetail,
  AdminWebhookEvent,
  BrandItem,
  CategoryItem,
  ModerationProductItem,
  NotificationOutboxJob,
  PaginatedPayload,
  PlatformSettings,
  PlatformSettingsAuditLog,
  ProductModerationStatus,
  ShopVerificationItem,
  ShopVerificationLog,
  ShopVerificationStatus,
  ShopkeeperSummary,
  UserStatus,
} from '../types/adminMarketplace.types';
import type { Order, OrderPagination } from '@/features/orders/types/order.types';

export const adminMarketplaceApi = {
  // Analytics
  async getAnalytics(params?: { dateFrom?: string; dateTo?: string }): Promise<AdminAnalyticsResponse> {
    const res = await api.get('/api/admin/analytics', { params });
    return res.data.data;
  },

  // Users
  async getUserDetail(userId: string): Promise<AdminUserDetail> {
    const res = await api.get(`/api/admin/users/${userId}`);
    return res.data.data;
  },

  async createUser(payload: Record<string, unknown>) {
    const res = await api.post('/api/admin/users', payload);
    return res.data.data;
  },

  async updateUser(userId: string, payload: Record<string, unknown>) {
    const res = await api.put(`/api/admin/users/${userId}`, payload);
    return res.data.data;
  },

  async updateUserStatus(userId: string, status: UserStatus, reason?: string) {
    const res = await api.patch(`/api/admin/users/${userId}/status`, { status, reason });
    return res.data.data;
  },

  async updateUserRole(userId: string, role: string) {
    const res = await api.patch(`/api/admin/users/${userId}/role`, { role });
    return res.data.data;
  },

  async deleteUser(userId: string) {
    const res = await api.delete(`/api/admin/users/${userId}`);
    return res.data;
  },

  // Shopkeepers
  async listShopkeepers(params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedPayload<ShopkeeperSummary>> {
    const res = await api.get('/api/admin/shopkeepers', { params });
    return res.data.data;
  },

  async getShopkeeperDetail(userId: string): Promise<ShopkeeperSummary> {
    const res = await api.get(`/api/admin/shopkeepers/${userId}`);
    return res.data.data;
  },

  // Shop Verification
  async listShopVerificationQueue(params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedPayload<ShopVerificationItem>> {
    const res = await api.get('/api/admin/shops/verification-queue', { params });
    return res.data.data;
  },

  async verifyShop(
    shopId: string,
    payload: {
      decision: ShopVerificationStatus;
      notes?: string;
      reason?: string;
      setActive?: boolean;
    },
  ): Promise<ShopVerificationItem> {
    const res = await api.post(`/api/admin/shops/${shopId}/verify`, payload);
    return res.data.data;
  },

  async getShopVerificationLogs(shopId: string): Promise<ShopVerificationLog[]> {
    const res = await api.get(`/api/admin/shops/${shopId}/verification-logs`);
    return res.data.data || [];
  },

  // Product Moderation
  async listProductsForModeration(params?: {
    moderationStatus?: string;
    category?: string;
    brand?: string;
    shopId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedPayload<ModerationProductItem>> {
    const res = await api.get('/api/admin/products/moderation', { params });
    return res.data.data;
  },

  async moderateProduct(
    productId: string,
    payload: { decision: ProductModerationStatus; reason?: string; notes?: string },
  ): Promise<ModerationProductItem> {
    const res = await api.post(`/api/admin/products/${productId}/moderate`, payload);
    return res.data.data;
  },

  async bulkModerateProducts(payload: {
    productIds: string[];
    decision: ProductModerationStatus;
    reason?: string;
    notes?: string;
  }): Promise<{ updatedCount: number }> {
    const res = await api.post('/api/admin/products/bulk-moderate', payload);
    return res.data.data;
  },

  // Categories
  async listPublicCategories(): Promise<CategoryItem[]> {
    const res = await api.get('/api/categories');
    return res.data.data || [];
  },

  async listAdminCategories(params?: { search?: string }): Promise<CategoryItem[]> {
    const res = await api.get('/api/admin/categories', { params });
    return res.data.data || [];
  },

  async createCategory(payload: Partial<CategoryItem>): Promise<CategoryItem> {
    const res = await api.post('/api/admin/categories', payload);
    return res.data.data;
  },

  async updateCategory(id: string, payload: Partial<CategoryItem>): Promise<CategoryItem> {
    const res = await api.put(`/api/admin/categories/${id}`, payload);
    return res.data.data;
  },

  async deleteCategory(id: string, reassignCategoryId?: string): Promise<void> {
    await api.delete(`/api/admin/categories/${id}`, {
      params: reassignCategoryId ? { reassignCategoryId } : undefined,
    });
  },

  // Brands
  async listPublicBrands(): Promise<BrandItem[]> {
    const res = await api.get('/api/brands');
    return res.data.data || [];
  },

  async listAdminBrands(params?: { search?: string; verifiedOnly?: boolean }): Promise<BrandItem[]> {
    const res = await api.get('/api/admin/brands', { params });
    return res.data.data || [];
  },

  async createBrand(payload: Partial<BrandItem>): Promise<BrandItem> {
    const res = await api.post('/api/admin/brands', payload);
    return res.data.data;
  },

  async updateBrand(id: string, payload: Partial<BrandItem>): Promise<BrandItem> {
    const res = await api.put(`/api/admin/brands/${id}`, payload);
    return res.data.data;
  },

  async deleteBrand(id: string, reassignBrandId?: string): Promise<void> {
    await api.delete(`/api/admin/brands/${id}`, {
      params: reassignBrandId ? { reassignBrandId } : undefined,
    });
  },

  // Orders (Parent Marketplace Orders)
  async listParentOrders(params?: {
    page?: number;
    limit?: number;
    status?: string;
    paymentStatus?: string;
    paymentMethod?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<{ orders: Order[]; pagination: OrderPagination }> {
    const res = await api.get('/api/admin/orders', { params });
    const d = res.data.data;
    return {
      orders: d.orders || [],
      pagination: {
        total: d.total || 0,
        page: d.page || 1,
        limit: d.limit || 20,
        totalPages: d.totalPages || 1,
      },
    };
  },

  async getOrderDetail(orderId: string): Promise<{ order: Order; history: AdminOrderHistoryItem[] }> {
    const res = await api.get(`/api/admin/orders/${orderId}`);
    return res.data.data;
  },

  async overrideOrderStatus(orderId: string, status: string, reason: string): Promise<Order> {
    const res = await api.post(`/api/admin/orders/${orderId}/override`, { status, reason });
    return res.data.data;
  },

  // Payments & Webhooks
  async listPayments(params?: {
    page?: number;
    limit?: number;
    status?: string;
    gateway?: string;
    paymentMethod?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<PaginatedPayload<AdminPaymentItem>> {
    const res = await api.get('/api/admin/payments', { params });
    return res.data.data;
  },

  async getPaymentDetail(paymentId: string): Promise<AdminPaymentDetailPayload> {
    const res = await api.get(`/api/admin/payments/${paymentId}`);
    return res.data.data;
  },

  async getPaymentMetrics(params?: { dateFrom?: string; dateTo?: string }): Promise<AdminPaymentMetrics> {
    const res = await api.get('/api/admin/payments/metrics', { params });
    return res.data.data;
  },

  async listPaymentWebhooks(params?: {
    page?: number;
    limit?: number;
    status?: string;
    eventType?: string;
    search?: string;
  }): Promise<PaginatedPayload<AdminWebhookEvent>> {
    const res = await api.get('/api/admin/payments/webhooks', { params });
    return res.data.data;
  },

  async retryPaymentWebhook(eventId: string) {
    const res = await api.post(`/api/admin/payments/webhooks/${eventId}/retry`);
    return res.data;
  },

  // Platform Settings
  async getPlatformSettings(): Promise<PlatformSettings> {
    const res = await api.get('/api/admin/platform-settings');
    return res.data.data;
  },

  async updatePlatformSettings(
    payload: Partial<PlatformSettings> & { reason?: string },
  ): Promise<PlatformSettings> {
    const res = await api.put('/api/admin/platform-settings', payload);
    return res.data.data;
  },

  async getPlatformSettingsAuditLogs(): Promise<PlatformSettingsAuditLog[]> {
    const res = await api.get('/api/admin/platform-settings/audit-logs');
    return res.data.data || [];
  },

  // Notification Outbox
  async listNotificationOutbox(params?: {
    status?: string;
    eventName?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedPayload<NotificationOutboxJob>> {
    const res = await api.get('/api/admin/notifications/outbox', { params });
    return res.data.data;
  },

  async retryNotificationOutboxJob(jobId: string): Promise<NotificationOutboxJob> {
    const res = await api.post(`/api/admin/notifications/outbox/${jobId}/retry`);
    return res.data.data;
  },
};
