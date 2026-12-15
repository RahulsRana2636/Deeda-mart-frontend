import type {
  OrderPagination,
  OrderItem,
  OrderAddressSnapshot,
  OrderStatusHistoryItem,
} from '@/features/orders/types/order.types';
import type { SellerOrderCouponSnapshot } from '@/features/coupons/types/coupon.types';

export type SellerOrderStatus =
  | 'pending'
  | 'payment_failed'
  | 'placed'
  | 'accepted'
  | 'processing'
  | 'packed'
  | 'ready_for_pickup'
  | 'shipped'
  | 'delivered'
  | 'rejected'
  | 'cancelled'
  | 'returned';

export interface SellerOrderQueryParams {
  page?: number;
  limit?: number;
  status?: SellerOrderStatus | string;
  shopId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  sort?: 'asc' | 'desc';
}

export interface UpdateSellerOrderStatusPayload {
  status: SellerOrderStatus | string;
  reason?: string;
}

export interface SellerOrderWithItems {
  id: string;
  orderId: string;
  sellerOrderNumber: string;
  parentOrderNumber?: string;
  parentOrderStatus?: string;
  paymentStatus?: string;
  paymentMethod?: string | null;
  shopId: string;
  sellerId?: string;
  shopNameSnapshot: string;
  status: SellerOrderStatus | string;
  rejectionReason?: string | null;
  currency: string;
  subtotal: number;
  productDiscountTotal?: number;
  couponDiscountTotal?: number;
  discountTotal: number;
  platformCouponSubsidy?: number;
  sellerCouponDiscount?: number;
  couponSnapshot?: SellerOrderCouponSnapshot | null;
  shippingTotal: number;
  taxTotal: number;
  totalAmount: number;
  customerName?: string;
  customerPhone?: string | null;
  shippingAddressSnapshot?: OrderAddressSnapshot;
  orderNotes?: string | null;
  acceptedAt?: string | null;
  packedAt?: string | null;
  readyForPickupAt?: string | null;
  rejectedAt?: string | null;
  items?: OrderItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface PaginatedSellerOrdersResponse {
  sellerOrders: SellerOrderWithItems[];
  pagination: OrderPagination;
  pendingCount: number;
}

export interface SellerOrderHistoryResponse {
  orderId: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  statusHistory: OrderStatusHistoryItem[];
}
