import type {
  OrderCouponSnapshot,
  SellerOrderCouponSnapshot,
} from '@/features/coupons/types/coupon.types';

export type OrderStatus =
  | 'pending_payment'
  | 'payment_failed'
  | 'placed'
  | 'processing'
  | 'partially_shipped'
  | 'shipped'
  | 'partially_delivered'
  | 'delivered'
  | 'cancelled'
  | 'partially_cancelled'
  | 'returned'
  | 'partially_returned';

export type OrderPaymentMethod = 'cod' | 'upi' | 'card' | 'netbanking' | 'wallet' | 'emi';

export type PaymentStatus =
  | 'unpaid'
  | 'authorized'
  | 'paid'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export interface OrderAddressSnapshot {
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

export interface OrderItem {
  id: string;
  productId: string | null;
  productName: string;
  productSku?: string | null;
  productImageUrl?: string | null;
  selectedVariant: Record<string, unknown>;
  unitPrice: number;       // In standard INR
  quantity: number;
  productDiscountAmount?: number;
  promotionDiscountAmount?: number;
  couponDiscountAmount?: number;
  loyaltyDiscountAmount?: number;
  discountAmount: number;  // In standard INR
  taxAmount?: number;      // In standard INR
  lineTotal: number;       // In standard INR
  refundedQuantity?: number;
  restockedQuantity?: number;
  returnedQuantity?: number;
  replacedQuantity?: number;
  productWeightKg?: number | null;
  productLengthCm?: number | null;
  productWidthCm?: number | null;
  productHeightCm?: number | null;
  currency: string;
}

export interface ShopPublicSummary {
  id: string;
  name: string;
  location?: string | null;
  category?: string | null;
  bannerUrl?: string | null;
}

export interface OrderPaymentDetails {
  gateway?: string;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  refundId?: string | null;
  paidAt?: string | null;
  failureReason?: string | null;
}

export interface SellerOrderShipmentSummary {
  id: string;
  shipmentNumber: string;
  courierCode: string;
  courierName: string;
  serviceType: string;
  trackingNumber: string;
  trackingUrl: string;
  labelUrl?: string | null;
  status: string;
  estimatedDeliveryAt: string;
  pickupScheduledAt?: string | null;
  pickupSlot?: string | null;
  pickupToken?: string | null;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  deliveryAttempts: number;
  maxDeliveryAttempts: number;
  lastFailureReason?: string | null;
  nextRetryAt?: string | null;
  podImageUrl?: string | null;
  podReceiverName?: string | null;
  currentLocation?: string | null;
  items?: Array<{
    id: string;
    orderItemId: string;
    productName: string;
    quantity: number;
  }>;
}

export interface SellerOrder {
  id: string;
  orderId?: string;
  sellerOrderNumber: string;
  parentOrderNumber?: string;
  shopId: string;
  sellerId?: string;       // Omitted for customers
  shopNameSnapshot: string;
  shopDetails?: ShopPublicSummary | null;
  status: string;
  rejectionReason?: string | null;
  parentOrderStatus?: string;
  paymentStatus?: string;
  paymentMethod?: OrderPaymentMethod | string | null;
  currency: string;
  subtotal: number;        // In standard INR
  productDiscountTotal?: number;
  promotionDiscountTotal?: number;
  couponDiscountTotal?: number;
  loyaltyDiscountTotal?: number;
  discountTotal: number;
  platformCouponSubsidy?: number;
  sellerCouponDiscount?: number;
  platformPromoSubsidy?: number;
  sellerPromoDiscount?: number;
  platformLoyaltySubsidy?: number;
  couponSnapshot?: SellerOrderCouponSnapshot | null;
  promotionSnapshot?: Record<string, unknown> | null;
  loyaltySnapshot?: Record<string, unknown> | null;
  shippingTotal: number;
  taxTotal: number;
  totalAmount: number;     // In standard INR
  customerName?: string;
  customerPhone?: string | null;
  shippingAddressSnapshot?: OrderAddressSnapshot;
  orderNotes?: string | null;
  acceptedAt?: string | null;
  packedAt?: string | null;
  readyForPickupAt?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  expectedDeliveryAt?: string | null;
  returnedAt?: string | null;
  rejectedAt?: string | null;
  shipments?: SellerOrderShipmentSummary[];
  items?: OrderItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface Order {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: OrderPaymentMethod | string | null;
  paymentDetails?: OrderPaymentDetails | null;
  currency: string;
  subtotal: number;        // In standard INR
  productDiscountTotal?: number;
  promotionDiscountTotal?: number;
  couponDiscountTotal?: number;
  loyaltyDiscountTotal?: number;
  loyaltyPointsRedeemed?: number;
  loyaltyPointsEarned?: number;
  discountTotal: number;
  couponCodeSnapshot?: string | null;
  couponSnapshot?: OrderCouponSnapshot | null;
  promotionSnapshot?: Array<{
    promotionId: string;
    promoType: string;
    title: string;
    discountAmount: number;
  }> | null;
  loyaltySnapshot?: Record<string, unknown> | null;
  shippingTotal: number;
  taxTotal: number;
  grandTotal: number;      // In standard INR
  customerName?: string;
  customerPhone?: string | null;
  notes?: string | null;
  shippingAddressSnapshot?: OrderAddressSnapshot;
  sellerOrders?: SellerOrder[];
  createdAt: string;
  isIdempotentReplay?: boolean;
}

export interface CustomerOrdersQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  paymentStatus?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  sort?: 'asc' | 'desc';
}

export interface ReorderAddedItem {
  productId: string;
  productName: string;
  requestedQuantity: number;
  addedQuantity: number;
}

export interface ReorderAdjustedItem {
  productId: string;
  productName: string;
  requestedQuantity: number;
  addedQuantity: number;
  availableStock: number;
}

export interface ReorderSkippedItem {
  productId: string | null;
  productName: string;
  requestedQuantity: number;
  reason: 'PRODUCT_REMOVED' | 'UNAVAILABLE' | 'OUT_OF_STOCK' | 'MAX_STOCK_ALREADY_IN_CART';
}

export interface ReorderOrderResult {
  orderId: string;
  orderNumber: string;
  addedItems: ReorderAddedItem[];
  adjustedItems: ReorderAdjustedItem[];
  skippedItems: ReorderSkippedItem[];
  totalAddedQuantity: number;
  message: string;
}

export interface OrderStatusHistoryItem {
  id: string;
  orderId: string | null;
  sellerOrderId: string | null;
  previousStatus: string | null;
  newStatus: string;
  changedBy: string | null;
  reason: string | null;
  createdAt: string;
}

export interface OrderStatusSummary {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: OrderPaymentMethod | string | null;
  createdAt: string;
  sellerOrderStatuses: Array<{
    sellerOrderId: string;
    sellerOrderNumber: string;
    shopId: string;
    shopName: string;
    status: string;
  }>;
  statusHistory: OrderStatusHistoryItem[];
}

export interface OrderPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateOrderRequest {
  shippingAddressId: string;
  paymentMethod?: OrderPaymentMethod | string;
  notes?: string;
  buyerGstin?: string;
  buyerBusinessName?: string;
  couponCode?: string;
  redeemLoyaltyPoints?: boolean;
  loyaltyPoints?: number;
}

export interface OrderApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: OrderPagination;
  meta?: {
    pendingCount?: number;
  };
}
