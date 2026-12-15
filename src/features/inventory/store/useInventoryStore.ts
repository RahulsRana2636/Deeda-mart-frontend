import { create } from 'zustand';
import { getApiErrorMessage } from '@/lib/api-client';
import { inventoryApi } from '../services/inventoryApi';
import type {
  AdjustStockPayload,
  BulkAdjustStockPayload,
  InventoryKPIs,
  InventoryMovement,
  InventoryReservation,
  MovementType,
  ProductInventoryItem,
  ReconcileInventoryResult,
  ReservationStatus,
  StockHealthStatus,
} from '../types/inventory.types';

interface InventoryState {
  kpis: InventoryKPIs | null;
  items: ProductInventoryItem[];
  overviewPagination: { total: number; page: number; limit: number; totalPages: number } | null;
  movements: InventoryMovement[];
  movementsPagination: { total: number; page: number; limit: number; totalPages: number } | null;
  reservations: InventoryReservation[];
  reservationsPagination: { total: number; page: number; limit: number; totalPages: number } | null;
  reconciliation: ReconcileInventoryResult | null;

  loadingOverview: boolean;
  loadingMovements: boolean;
  loadingReservations: boolean;
  submittingAdjustment: boolean;
  runningReconciliation: boolean;
  error: string | null;

  fetchOverview: (params?: {
    status?: StockHealthStatus | 'all' | 'reserved';
    search?: string;
    shopId?: string;
    page?: number;
    limit?: number;
  }) => Promise<void>;
  fetchMovements: (params?: {
    productId?: string;
    shopId?: string;
    movementType?: MovementType;
    referenceId?: string;
    onlyAdjustments?: boolean;
    page?: number;
    limit?: number;
  }) => Promise<void>;
  fetchReservations: (params?: {
    productId?: string;
    shopId?: string;
    orderId?: string;
    status?: ReservationStatus | 'all';
    page?: number;
    limit?: number;
  }) => Promise<void>;
  adjustStock: (payload: AdjustStockPayload) => Promise<void>;
  bulkAdjustStock: (payload: BulkAdjustStockPayload) => Promise<{ updatedCount: number; replayedCount: number }>;
  runReconciliation: (params: { productId?: string; autoRepair?: boolean }) => Promise<ReconcileInventoryResult>;
  expireReservationsNow: () => Promise<{ expiredReservations: number }>;
}

export const useInventoryStore = create<InventoryState>((set) => ({
  kpis: null,
  items: [],
  overviewPagination: null,
  movements: [],
  movementsPagination: null,
  reservations: [],
  reservationsPagination: null,
  reconciliation: null,

  loadingOverview: false,
  loadingMovements: false,
  loadingReservations: false,
  submittingAdjustment: false,
  runningReconciliation: false,
  error: null,

  fetchOverview: async (params = {}) => {
    set({ loadingOverview: true, error: null });
    try {
      const data = await inventoryApi.getOverview(params);
      set({
        kpis: data.kpis,
        items: data.items,
        overviewPagination: data.pagination,
        loadingOverview: false,
      });
    } catch (err) {
      set({
        loadingOverview: false,
        error: getApiErrorMessage(err, 'Failed to load inventory overview'),
      });
    }
  },

  fetchMovements: async (params = {}) => {
    set({ loadingMovements: true, error: null });
    try {
      const data = await inventoryApi.getMovements(params);
      set({
        movements: data.items,
        movementsPagination: data.pagination,
        loadingMovements: false,
      });
    } catch (err) {
      set({
        loadingMovements: false,
        error: getApiErrorMessage(err, 'Failed to load inventory movements'),
      });
    }
  },

  fetchReservations: async (params = {}) => {
    set({ loadingReservations: true, error: null });
    try {
      const data = await inventoryApi.getReservations(params);
      set({
        reservations: data.items,
        reservationsPagination: data.pagination,
        loadingReservations: false,
      });
    } catch (err) {
      set({
        loadingReservations: false,
        error: getApiErrorMessage(err, 'Failed to load active reservations'),
      });
    }
  },

  adjustStock: async (payload) => {
    set({ submittingAdjustment: true, error: null });
    try {
      await inventoryApi.adjustStock(payload);
      set({ submittingAdjustment: false });
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to adjust stock');
      set({ submittingAdjustment: false, error: message });
      throw new Error(message);
    }
  },

  bulkAdjustStock: async (payload) => {
    set({ submittingAdjustment: true, error: null });
    try {
      const res = await inventoryApi.bulkAdjustStock(payload);
      set({ submittingAdjustment: false });
      return {
        updatedCount: Number(res.updatedCount ?? 0),
        replayedCount: Number(res.replayedCount ?? 0),
      };
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to perform bulk stock update');
      set({ submittingAdjustment: false, error: message });
      throw new Error(message);
    }
  },

  runReconciliation: async (params) => {
    set({ runningReconciliation: true, error: null });
    try {
      const res = await inventoryApi.reconcile(params);
      set({ reconciliation: res, runningReconciliation: false });
      return res;
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to run inventory reconciliation');
      set({ runningReconciliation: false, error: message });
      throw new Error(message);
    }
  },

  expireReservationsNow: async () => {
    set({ runningReconciliation: true, error: null });
    try {
      const res = await inventoryApi.expireReservationsNow();
      set({ runningReconciliation: false });
      return { expiredReservations: res.expiredReservations };
    } catch (err) {
      const message = getApiErrorMessage(err, 'Failed to expire reservations');
      set({ runningReconciliation: false, error: message });
      throw new Error(message);
    }
  },
}));
