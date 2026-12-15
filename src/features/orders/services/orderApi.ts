import api, { getApiErrorMessage } from '@/lib/api-client';
import type {
  Order,
  SellerOrder,
  OrderStatusSummary,
  OrderPagination,
  CreateOrderRequest,
  CustomerOrdersQueryParams,
  ReorderOrderResult,
  OrderApiResponse,
} from '../types/order.types';

export const orderApi = {
  /**
   * Creates a multi-vendor order atomically from active cart items.
   * Requires Idempotency-Key header to prevent duplicate orders.
   */
  async createOrder(payload: CreateOrderRequest, idempotencyKey: string): Promise<Order> {
    try {
      const response = await api.post<OrderApiResponse<Order>>(
        '/api/orders',
        payload,
        {
          headers: {
            'Idempotency-Key': idempotencyKey,
          },
        },
      );

      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to place order.'));
    }
  },

  /**
   * Retrieves the authenticated customer's order history with pagination, search, and filters.
   */
  async getMyOrders(
    params?: CustomerOrdersQueryParams,
  ): Promise<{ orders: Order[]; pagination: OrderPagination }> {
    try {
      const cleanParams: CustomerOrdersQueryParams = {
        page: params?.page || 1,
        limit: params?.limit || 10,
        ...(params?.status ? { status: params.status } : {}),
        ...(params?.paymentStatus ? { paymentStatus: params.paymentStatus } : {}),
        ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params?.startDate ? { startDate: params.startDate } : {}),
        ...(params?.endDate ? { endDate: params.endDate } : {}),
        ...(params?.sort ? { sort: params.sort } : {}),
      };

      const response = await api.get<OrderApiResponse<Order[]>>(
        '/api/orders/my-orders',
        { params: cleanParams },
      );

      return {
        orders: response.data.data || [],
        pagination: response.data.pagination || {
          total: (response.data.data || []).length,
          page: cleanParams.page || 1,
          limit: cleanParams.limit || 10,
          totalPages: 1,
        },
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch your orders.'));
    }
  },

  /**
   * Retrieves complete order details by order ID.
   */
  async getOrderById(orderId: string): Promise<Order> {
    try {
      const response = await api.get<OrderApiResponse<Order>>(
        `/api/orders/${encodeURIComponent(orderId)}`,
      );

      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load order details.'));
    }
  },

  /**
   * Retrieves lightweight tracking status and chronological timeline, optionally scoped to one seller package.
   */
  async getOrderStatus(orderId: string, sellerOrderId?: string): Promise<OrderStatusSummary> {
    try {
      const response = await api.get<OrderApiResponse<OrderStatusSummary>>(
        `/api/orders/${encodeURIComponent(orderId)}/status`,
        sellerOrderId ? { params: { sellerOrderId } } : undefined,
      );

      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch order tracking status.'));
    }
  },

  /**
   * Re-adds eligible available products from a previous order into the customer's cart.
   */
  async reorderOrder(orderId: string): Promise<ReorderOrderResult> {
    try {
      const response = await api.post<OrderApiResponse<ReorderOrderResult>>(
        `/api/orders/${encodeURIComponent(orderId)}/reorder`,
      );

      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to reorder items.'));
    }
  },

  /**
   * Downloads the authenticated customer's PDF invoice for an eligible order.
   */
  async downloadInvoice(orderId: string, orderNumber?: string): Promise<void> {
    try {
      const response = await api.get<Blob>(
        `/api/orders/${encodeURIComponent(orderId)}/invoice`,
        {
          params: { format: 'pdf' },
          responseType: 'blob',
        },
      );

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Invoice-${orderNumber || orderId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to download order invoice.'));
    }
  },

  /**
   * Cancels an eligible customer order and atomically releases inventory.
   */
  async cancelOrder(orderId: string, reason?: string): Promise<Order> {
    try {
      const response = await api.patch<OrderApiResponse<Order>>(
        `/api/orders/${encodeURIComponent(orderId)}/cancel`,
        { reason },
      );

      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to cancel order.'));
    }
  },

  /**
   * Cancels an eligible pre-shipment seller package inside an order.
   */
  async cancelSellerOrder(
    orderId: string,
    sellerOrderId: string,
    reason?: string,
  ): Promise<{ order: Order | null; sellerOrderId: string; sellerOrderStatus: string; parentOrderStatus: string }> {
    try {
      const response = await api.patch<OrderApiResponse<{ order: Order | null; sellerOrderId: string; sellerOrderStatus: string; parentOrderStatus: string }>>(
        `/api/orders/${encodeURIComponent(orderId)}/seller-orders/${encodeURIComponent(sellerOrderId)}/cancel`,
        { reason },
      );
      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to cancel package.'));
    }
  },

  /**
   * Retrieves seller store sub-orders with pagination.
   */
  async getSellerOrders(params?: {
    page?: number;
    limit?: number;
    status?: string;
    shopId?: string;
  }): Promise<{ sellerOrders: SellerOrder[]; pagination: OrderPagination }> {
    try {
      const response = await api.get<OrderApiResponse<SellerOrder[]>>(
        '/api/orders/seller',
        { params },
      );

      return {
        sellerOrders: response.data.data || [],
        pagination: response.data.pagination || {
          total: (response.data.data || []).length,
          page: params?.page || 1,
          limit: params?.limit || 10,
          totalPages: 1,
        },
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch seller orders.'));
    }
  },

  /**
   * Updates fulfillment state of a seller sub-order.
   */
  async updateSellerOrderStatus(
    sellerOrderId: string,
    status: string,
    reason?: string,
  ): Promise<SellerOrder> {
    try {
      const response = await api.patch<OrderApiResponse<SellerOrder>>(
        `/api/orders/seller/${encodeURIComponent(sellerOrderId)}/status`,
        { status, reason },
      );

      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update seller order status.'));
    }
  },
};
