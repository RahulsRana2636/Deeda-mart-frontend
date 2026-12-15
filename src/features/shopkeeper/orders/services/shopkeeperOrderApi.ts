import api, { getApiErrorMessage } from '@/lib/api-client';
import type { OrderApiResponse, OrderStatusSummary } from '@/features/orders/types/order.types';
import type {
  SellerOrderWithItems,
  SellerOrderQueryParams,
  UpdateSellerOrderStatusPayload,
  PaginatedSellerOrdersResponse,
  SellerOrderHistoryResponse,
} from '../types/shopkeeperOrder.types';

export const shopkeeperOrderApi = {
  /**
   * Retrieves paginated seller sub-orders belonging to the authenticated merchant.
   */
  async getSellerOrders(params?: SellerOrderQueryParams): Promise<PaginatedSellerOrdersResponse> {
    try {
      const response = await api.get<OrderApiResponse<SellerOrderWithItems[]>>(
        '/api/orders/seller',
        { params },
      );

      const items = response.data.data || [];
      const pagination = response.data.pagination || {
        total: items.length,
        page: params?.page || 1,
        limit: params?.limit || 10,
        totalPages: 1,
      };
      const pendingCount = response.data.meta?.pendingCount ?? 0;

      return {
        sellerOrders: items,
        pagination,
        pendingCount,
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to retrieve merchant orders.'));
    }
  },

  /**
   * Advances, accepts, rejects, or cancels the fulfillment status of a seller sub-order.
   */
  async updateSellerOrderStatus(
    sellerOrderId: string,
    payload: UpdateSellerOrderStatusPayload,
  ): Promise<SellerOrderWithItems> {
    try {
      const response = await api.patch<OrderApiResponse<SellerOrderWithItems>>(
        `/api/orders/seller/${encodeURIComponent(sellerOrderId)}/status`,
        payload,
      );

      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update order fulfillment status.'));
    }
  },

  /**
   * Fetches scoped status history timeline for a specific seller sub-order belonging to this shopkeeper.
   */
  async getSellerOrderHistory(
    orderId: string,
    sellerOrderId?: string,
  ): Promise<SellerOrderHistoryResponse> {
    try {
      const response = await api.get<OrderApiResponse<OrderStatusSummary>>(
        `/api/orders/${encodeURIComponent(orderId)}/status`,
        sellerOrderId ? { params: { sellerOrderId } } : undefined,
      );
      const data = response.data.data;
      return {
        orderId: data.orderId,
        orderNumber: data.orderNumber,
        status: data.status,
        paymentStatus: data.paymentStatus,
        statusHistory: data.statusHistory || [],
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load order activity history.'));
    }
  },
};
