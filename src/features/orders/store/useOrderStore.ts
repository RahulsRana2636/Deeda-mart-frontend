import { create } from 'zustand';
import { orderApi } from '../services/orderApi';
import type {
  Order,
  OrderStatusSummary,
  OrderPagination,
  CreateOrderRequest,
  CustomerOrdersQueryParams,
  ReorderOrderResult,
} from '../types/order.types';

interface OrderState {
  orders: Order[];
  currentOrder: Order | null;
  statusSummary: OrderStatusSummary | null;
  pagination: OrderPagination;
  loading: boolean;
  creatingOrder: boolean;
  cancellingOrderId: string | null;
  reorderingOrderId: string | null;
  error: string | null;

  createOrder: (payload: CreateOrderRequest, idempotencyKey: string) => Promise<Order>;
  fetchMyOrders: (params?: CustomerOrdersQueryParams) => Promise<void>;
  fetchOrderById: (orderId: string) => Promise<Order>;
  fetchOrderStatus: (orderId: string) => Promise<OrderStatusSummary>;
  cancelOrder: (orderId: string, reason?: string) => Promise<Order>;
  reorderOrder: (orderId: string) => Promise<ReorderOrderResult>;
  clearCurrentOrder: () => void;
  reset: () => void;
}

const initialPagination: OrderPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

const initialState = {
  orders: [],
  currentOrder: null,
  statusSummary: null,
  pagination: initialPagination,
  loading: false,
  creatingOrder: false,
  cancellingOrderId: null,
  reorderingOrderId: null,
  error: null,
};

export const useOrderStore = create<OrderState>((set, get) => ({
  ...initialState,

  createOrder: async (payload: CreateOrderRequest, idempotencyKey: string): Promise<Order> => {
    set({ creatingOrder: true, error: null });

    try {
      const order = await orderApi.createOrder(payload, idempotencyKey);
      set({
        currentOrder: order,
        creatingOrder: false,
        error: null,
      });
      return order;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to place order.';
      set({ creatingOrder: false, error: message });
      throw error;
    }
  },

  fetchMyOrders: async (params) => {
    set({ loading: true, error: null });

    try {
      const result = await orderApi.getMyOrders(params);
      set({
        orders: result.orders,
        pagination: result.pagination,
        loading: false,
        error: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load orders.';
      set({ loading: false, error: message });
    }
  },

  fetchOrderById: async (orderId: string): Promise<Order> => {
    set({ loading: true, error: null });

    try {
      const order = await orderApi.getOrderById(orderId);
      set({
        currentOrder: order,
        loading: false,
        error: null,
      });
      return order;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load order details.';
      set({ loading: false, error: message });
      throw error;
    }
  },

  fetchOrderStatus: async (orderId: string): Promise<OrderStatusSummary> => {
    try {
      const summary = await orderApi.getOrderStatus(orderId);
      set({ statusSummary: summary });
      return summary;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to fetch status.';
      set({ error: message });
      throw error;
    }
  },

  cancelOrder: async (orderId: string, reason?: string): Promise<Order> => {
    set({ cancellingOrderId: orderId, error: null });

    try {
      const updatedOrder = await orderApi.cancelOrder(orderId, reason);

      // Update current order if viewing details
      if (get().currentOrder?.orderId === orderId) {
        set({ currentOrder: updatedOrder });
      }

      // Update in order list if loaded
      set((state) => ({
        orders: state.orders.map((o) => (o.orderId === orderId ? updatedOrder : o)),
        cancellingOrderId: null,
      }));

      // Re-fetch status summary if loaded
      if (get().statusSummary?.orderId === orderId) {
        void get().fetchOrderStatus(orderId);
      }

      return updatedOrder;
    } catch (error) {
      set({ cancellingOrderId: null });
      throw error;
    }
  },

  reorderOrder: async (orderId: string): Promise<ReorderOrderResult> => {
    set({ reorderingOrderId: orderId });
    try {
      return await orderApi.reorderOrder(orderId);
    } finally {
      set({ reorderingOrderId: null });
    }
  },

  clearCurrentOrder: () => {
    set({ currentOrder: null, statusSummary: null });
  },

  reset: () => {
    set({ ...initialState });
  },
}));
