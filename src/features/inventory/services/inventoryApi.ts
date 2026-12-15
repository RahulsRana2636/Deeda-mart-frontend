import api from '@/lib/api-client';
import type {
  AdjustStockPayload,
  BulkAdjustStockPayload,
  InventoryMovement,
  InventoryOverviewResponse,
  InventoryReservation,
  MovementType,
  ReconcileInventoryResult,
  ReservationStatus,
  StockHealthStatus,
} from '../types/inventory.types';

export const inventoryApi = {
  async getOverview(params: {
    status?: StockHealthStatus | 'all' | 'reserved';
    search?: string;
    shopId?: string;
    page?: number;
    limit?: number;
  }): Promise<InventoryOverviewResponse> {
    const res = await api.get('/api/inventory/overview', { params });
    return res.data.data;
  },

  async getMovements(params: {
    productId?: string;
    shopId?: string;
    movementType?: MovementType;
    referenceId?: string;
    onlyAdjustments?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    items: InventoryMovement[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const endpoint = params.onlyAdjustments ? '/api/inventory/adjustments' : '/api/inventory/movements';
    const res = await api.get(endpoint, {
      params: {
        productId: params.productId,
        shopId: params.shopId,
        movementType: params.movementType,
        referenceId: params.referenceId,
        page: params.page,
        limit: params.limit,
      },
    });
    return res.data.data;
  },

  async getReservations(params: {
    productId?: string;
    shopId?: string;
    orderId?: string;
    status?: ReservationStatus | 'all';
    page?: number;
    limit?: number;
  }): Promise<{
    items: InventoryReservation[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const res = await api.get('/api/inventory/reservations', { params });
    return res.data.data;
  },

  async adjustStock(payload: AdjustStockPayload) {
    const res = await api.post('/api/inventory/adjust', payload, {
      headers: payload.idempotencyKey ? { 'Idempotency-Key': payload.idempotencyKey } : undefined,
    });
    return res.data.data;
  },

  async bulkAdjustStock(payload: BulkAdjustStockPayload) {
    const res = await api.post(
      '/api/inventory/bulk-adjust',
      {
        items: payload.items,
        reason: payload.reason,
        notes: payload.notes,
      },
      {
        headers: {
          'Idempotency-Key': payload.idempotencyKey,
        },
      },
    );
    return res.data.data;
  },

  async reconcile(params: {
    productId?: string;
    autoRepair?: boolean;
  }): Promise<ReconcileInventoryResult> {
    const res = await api.post('/api/inventory/reconcile', params);
    return res.data.data;
  },

  async expireReservationsNow(): Promise<{
    success: boolean;
    expiredReservations: number;
    expiredOrderIds: string[];
  }> {
    const res = await api.post('/api/inventory/expire-reservations', {});
    return res.data.data;
  },
};
