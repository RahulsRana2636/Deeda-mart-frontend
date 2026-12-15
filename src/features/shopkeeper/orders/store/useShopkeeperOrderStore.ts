import { create } from 'zustand';
import { shopkeeperOrderApi } from '../services/shopkeeperOrderApi';
import type { OrderPagination } from '@/features/orders/types/order.types';
import type {
  SellerOrderWithItems,
  SellerOrderQueryParams,
  SellerOrderStatus,
} from '../types/shopkeeperOrder.types';

interface FetchOptions extends SellerOrderQueryParams {
  force?: boolean;
}

interface ShopkeeperOrderState {
  sellerOrders: SellerOrderWithItems[];
  pagination: OrderPagination;
  pendingCount: number;
  hasNewIncomingAlert: boolean;
  loading: boolean;
  isInitialized: boolean;
  lastFetched: number | null;
  updatingOrderId: string | null;
  error: string | null;
  success: string | null;

  fetchSellerOrders: (options?: FetchOptions) => Promise<void>;
  pollPendingCount: () => Promise<{ pendingCount: number; newlyArrived: number }>;
  clearNewIncomingAlert: () => void;
  updateStatus: (
    sellerOrderId: string,
    status: SellerOrderStatus | string,
    reason?: string,
  ) => Promise<SellerOrderWithItems | null>;
  invalidate: () => void;
  setError: (error: string | null) => void;
  setSuccess: (success: string | null) => void;
  reset: () => void;
}

const SHOPKEEPER_ORDERS_CACHE_TTL = 1 * 60 * 1000; // 1 minute cache TTL
let inFlightFetchPromise: Promise<void> | null = null;

const initialPagination: OrderPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

const initialState = {
  sellerOrders: [],
  pagination: initialPagination,
  pendingCount: 0,
  hasNewIncomingAlert: false,
  loading: false,
  isInitialized: false,
  lastFetched: null,
  updatingOrderId: null,
  error: null,
  success: null,
};

export const useShopkeeperOrderStore = create<ShopkeeperOrderState>((set, get) => ({
  ...initialState,

  fetchSellerOrders: async (options?: FetchOptions) => {
    const { isInitialized, lastFetched, sellerOrders } = get();
    const hasFilters = Boolean(
      options?.status ||
        options?.shopId ||
        options?.page ||
        options?.search ||
        options?.startDate ||
        options?.endDate,
    );
    const isCacheValid =
      !options?.force &&
      !hasFilters &&
      isInitialized &&
      lastFetched &&
      Date.now() - lastFetched < SHOPKEEPER_ORDERS_CACHE_TTL;

    if (isCacheValid && sellerOrders.length > 0) {
      return;
    }

    if (inFlightFetchPromise && !options?.force) {
      return inFlightFetchPromise;
    }

    set({ loading: true, error: null });

    inFlightFetchPromise = (async () => {
      try {
        const { sellerOrders: data, pagination, pendingCount } = await shopkeeperOrderApi.getSellerOrders({
          page: options?.page,
          limit: options?.limit,
          status: options?.status,
          shopId: options?.shopId,
          search: options?.search,
          startDate: options?.startDate,
          endDate: options?.endDate,
          sort: options?.sort,
        });

        set({
          sellerOrders: data,
          pagination,
          pendingCount,
          loading: false,
          isInitialized: true,
          lastFetched: Date.now(),
          error: null,
        });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unable to load orders.';
        set({ loading: false, error: message });
      } finally {
        inFlightFetchPromise = null;
      }
    })();

    return inFlightFetchPromise;
  },

  pollPendingCount: async () => {
    try {
      const prevCount = get().pendingCount;
      const wasInitialized = get().isInitialized;
      const res = await shopkeeperOrderApi.getSellerOrders({
        page: 1,
        limit: 1,
        status: 'pending,placed',
      });
      const nextCount = res.pendingCount ?? res.pagination.total;
      const newlyArrived = wasInitialized && nextCount > prevCount ? nextCount - prevCount : 0;

      set({
        pendingCount: nextCount,
        ...(newlyArrived > 0 ? { hasNewIncomingAlert: true } : {}),
      });

      return { pendingCount: nextCount, newlyArrived };
    } catch {
      return { pendingCount: get().pendingCount, newlyArrived: 0 };
    }
  },

  clearNewIncomingAlert: () => set({ hasNewIncomingAlert: false }),

  updateStatus: async (
    sellerOrderId: string,
    status: SellerOrderStatus | string,
    reason?: string,
  ): Promise<SellerOrderWithItems | null> => {
    set({ updatingOrderId: sellerOrderId, error: null, success: null });

    try {
      const updated = await shopkeeperOrderApi.updateSellerOrderStatus(sellerOrderId, {
        status,
        reason,
      });

      set((state) => {
        const existingOrder = state.sellerOrders.find((so) => so.id === sellerOrderId);
        const wasIncoming = ['pending', 'placed'].includes(existingOrder?.status || '');
        const leftIncoming = wasIncoming && !['pending', 'placed'].includes(updated.status);
        return {
          sellerOrders: state.sellerOrders.map((so) =>
            so.id === sellerOrderId
              ? {
                  ...so,
                  status: updated.status,
                  rejectionReason: updated.rejectionReason ?? so.rejectionReason,
                  acceptedAt: updated.acceptedAt ?? so.acceptedAt,
                  packedAt: updated.packedAt ?? so.packedAt,
                  readyForPickupAt: updated.readyForPickupAt ?? so.readyForPickupAt,
                  rejectedAt: updated.rejectedAt ?? so.rejectedAt,
                  updatedAt: updated.updatedAt ?? so.updatedAt,
                }
              : so,
          ),
          pendingCount: leftIncoming ? Math.max(0, state.pendingCount - 1) : state.pendingCount,
          updatingOrderId: null,
          success: `Order #${updated.sellerOrderNumber || sellerOrderId.slice(0, 8)} status updated to ${status}.`,
        };
      });

      return updated;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update order status.';
      set({ updatingOrderId: null, error: message });
      throw err;
    }
  },

  invalidate: () => set({ lastFetched: null }),
  setError: (error: string | null) => set({ error }),
  setSuccess: (success: string | null) => set({ success }),
  reset: () => {
    inFlightFetchPromise = null;
    set(initialState);
  },
}));

export default useShopkeeperOrderStore;
