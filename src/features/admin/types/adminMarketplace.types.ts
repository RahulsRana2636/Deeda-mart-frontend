export type UserStatus = 'active' | 'suspended' | 'banned';
export type ShopVerificationStatus = 'pending' | 'under_review' | 'verified' | 'rejected' | 'suspended';
export type ProductModerationStatus = 'pending' | 'approved' | 'rejected' | 'flagged';

export interface AdminAnalyticsResponse {
  summary: {
    totalOrders: number;
    paidOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    grossMerchandiseValue: number;
    paidGmv: number;
    netRevenue: number;
    netPlatformRevenue: number;
    platformCommission: number;
    totalCustomers: number;
    newCustomers: number;
    activeSellers: number;
    totalUsers: number;
    totalProducts: number;
    totalShops: number;
    totalWholesalers: number;
    failedPayments: {
      count: number;
      attemptsCount: number;
      totalAmount: number;
      failureRatePercent: number;
    };
    refundMetrics: {
      refundedCount: number;
      refundedOrdersCount: number;
      totalRefundedAmount: number;
      refundRatePercent: number;
    };
    cancellationMetrics: {
      cancelledOrdersCount: number;
      cancelledAmount: number;
      cancellationRatePercent: number;
    };
  };
  topProducts: Array<{
    productId: string | null;
    productName: string;
    imageUrl: string | null;
    category: string | null;
    brand: string | null;
    shopId: string | null;
    shopName: string | null;
    unitsSold: number;
    ordersCount: number;
    revenue: number;
  }>;
  topShops: Array<{
    shopId: string;
    shopName: string;
    category: string | null;
    location: string | null;
    verificationStatus: string;
    averageRating: number;
    ordersCount: number;
    gmv: number;
    commissionEarned: number;
    netSellerEarnings: number;
  }>;
  dailySeries: Array<{
    date: string;
    orders: number;
    gmv: number;
    cancellations: number;
    refunds: number;
  }>;
  operationalQueues: {
    pendingShopVerifications: number;
    pendingProductModerations: number;
    pendingSettlements: number;
    openDisputes: number;
    refundExceptions: number;
    failedWebhooks: number;
    deadLetterEmails: number;
    deadLetterOutbox: number;
  };
}

export interface AdminUserDetail {
  id: string;
  email: string;
  role: 'admin' | 'shopkeeper' | 'wholesaler' | 'user';
  status: UserStatus;
  suspended_reason?: string | null;
  suspended_at?: string | null;
  last_login_at?: string | null;
  name: string | null;
  phone_number: string | null;
  address: string | null;
  avatar_url: string | null;
  created_at?: string;
  ordersCount: number;
  totalSpend: number;
  shopsCount: number;
  addressesCount: number;
}

export interface ShopkeeperSummary {
  id: string;
  email: string;
  name: string | null;
  phoneNumber: string | null;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string | null;
  shopsCount: number;
  verifiedShopsCount: number;
  pendingShopsCount: number;
  productsCount: number;
  ordersCount: number;
  totalGmv: number;
  availableBalance: number;
  pendingBalance: number;
  shops: Array<{
    id: string;
    name: string;
    category: string | null;
    location: string | null;
    verificationStatus: ShopVerificationStatus | string;
    isActive: boolean;
    commissionRateBps: number;
  }>;
}

export interface ShopVerificationItem {
  id: string;
  name: string;
  legal_name?: string | null;
  gstin?: string | null;
  gst_registration_type?: string | null;
  pan?: string | null;
  state?: string | null;
  state_code?: string | null;
  registered_address?: string | null;
  pincode?: string | null;
  location?: string | null;
  category?: string | null;
  banner_url?: string | null;
  owner_id: string;
  owner_name?: string | null;
  owner_email?: string | null;
  is_active: boolean;
  verification_status: ShopVerificationStatus;
  verification_notes?: string | null;
  rejection_reason?: string | null;
  verified_at?: string | null;
  kyc_documents?: Array<{ type: string; label: string; url: string; uploadedAt?: string }>;
  created_at: string;
}

export interface ShopVerificationLog {
  id: string;
  shop_id: string;
  previous_status: string | null;
  new_status: string;
  actor_id: string | null;
  notes: string | null;
  reason: string | null;
  created_at: string;
}

export interface ModerationProductItem {
  id: string;
  name: string;
  sku?: string | null;
  price: number;
  discount_price?: number | null;
  quantity: number;
  category?: string | null;
  brand?: string | null;
  image_url?: string | null;
  hsn_code?: string | null;
  gst_rate?: number | null;
  moderation_status: ProductModerationStatus;
  moderation_notes?: string | null;
  moderated_at?: string | null;
  shop_id?: string | null;
  shop?: { id: string; name: string; owner_id: string; verification_status?: string } | null;
  created_at: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  parentName?: string | null;
  icon: string | null;
  imageUrl: string | null;
  defaultCommissionRateBps: number | null;
  defaultGstRate: number | null;
  sortOrder: number;
  isActive: boolean;
  productsCount?: number;
  shopsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface BrandItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  isVerified: boolean;
  isActive: boolean;
  productsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPaymentItem {
  id: string;
  orderId: string;
  orderNumber: string | null;
  orderStatus: string | null;
  customerName: string | null;
  userId: string;
  gateway: string;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  paymentMethod: string;
  amount: number;
  currency: string;
  status: string;
  paidAt: string | null;
  failureReason: string | null;
  latestAttempt?: {
    attempt_number: number;
    status: string;
    failure_code?: string | null;
    failure_message?: string | null;
    created_at: string;
  } | null;
  createdAt: string;
}

export interface AdminPaymentMetrics {
  totalPayments: number;
  paidCount: number;
  paidAmount: number;
  failedCount: number;
  failedAmount: number;
  pendingCount: number;
  codCount: number;
  onlineCount: number;
  failureRatePercent: number;
  failedWebhooksCount: number;
  topFailureReasons: Array<{ reason: string; count: number }>;
}

export interface AdminWebhookEvent {
  id: string;
  gateway: string;
  gatewayEventId: string;
  eventType: string;
  paymentId: string | null;
  signatureVerified: boolean;
  processingStatus: string;
  processingAttempts: number;
  errorMessage: string | null;
  receivedAt: string;
  processedAt: string | null;
}

export interface PlatformSettings {
  platformName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  currency: string;
  timezone: string;
  requireShopVerification: boolean;
  requireProductApproval: boolean;
  autoApproveVerifiedShopProducts: boolean;
  codEnabled: boolean;
  minOrderAmount: number;
  defaultShippingFee: number;
  freeShippingThreshold: number;
  defaultReturnWindowDays: number;
  orderAutoCancelMinutes: number;
  gstEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  allowNewRegistrations: boolean;
  allowSellerOnboarding: boolean;
  couponsEnabled: boolean;
  loyaltyEnabled: boolean;
  updatedBy: string | null;
  updatedAt: string;
}

export interface PlatformSettingsAuditLog {
  id: string;
  changedBy: string | null;
  previousValues: Record<string, unknown>;
  newValues: Record<string, unknown>;
  reason: string | null;
  createdAt: string;
}

export interface NotificationOutboxJob {
  id: string;
  eventName: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'dead_letter';
  attempts: number;
  maxAttempts: number;
  nextRetryAt: string;
  lastError: string | null;
  processedAt: string | null;
  createdAt: string;
}

export interface AdminOrderHistoryItem {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  reason?: string | null;
  createdAt: string;
}

export interface AdminPaymentDetailPayload {
  payment: {
    id: string;
    amount: number;
    status: string;
    order?: { order_number?: string | null } | null;
  } | null;
  attempts: Array<{
    id: string;
    attempt_number: number;
    status: string;
    failure_code?: string | null;
    failure_message?: string | null;
    created_at: string;
  }>;
  transactions: Array<{
    id: string;
    type: string;
    status: string;
    amount: number;
    gateway_transaction_id?: string | null;
  }>;
  webhooks: AdminWebhookEvent[];
}

export interface PaginatedPayload<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
