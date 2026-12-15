'use client';

import { useOrderStore } from '../store/useOrderStore';
import type { OrderStatus, CreateOrderRequest } from '../types/order.types';

export const useOrders = () => {
  const orders = useOrderStore((state) => state.orders);
  const currentOrder = useOrderStore((state) => state.currentOrder);
  const statusSummary = useOrderStore((state) => state.statusSummary);
  const pagination = useOrderStore((state) => state.pagination);
  const loading = useOrderStore((state) => state.loading);
  const creatingOrder = useOrderStore((state) => state.creatingOrder);
  const cancellingOrderId = useOrderStore((state) => state.cancellingOrderId);
  const reorderingOrderId = useOrderStore((state) => state.reorderingOrderId);
  const error = useOrderStore((state) => state.error);

  const createOrder = useOrderStore((state) => state.createOrder);
  const fetchMyOrders = useOrderStore((state) => state.fetchMyOrders);
  const fetchOrderById = useOrderStore((state) => state.fetchOrderById);
  const fetchOrderStatus = useOrderStore((state) => state.fetchOrderStatus);
  const cancelOrder = useOrderStore((state) => state.cancelOrder);
  const reorderOrder = useOrderStore((state) => state.reorderOrder);
  const clearCurrentOrder = useOrderStore((state) => state.clearCurrentOrder);
  const reset = useOrderStore((state) => state.reset);

  return {
    orders,
    currentOrder,
    statusSummary,
    pagination,
    loading,
    creatingOrder,
    cancellingOrderId,
    reorderingOrderId,
    error,
    createOrder,
    fetchMyOrders,
    fetchOrderById,
    fetchOrderStatus,
    cancelOrder,
    reorderOrder,
    clearCurrentOrder,
    reset,
  };
};

export default useOrders;
