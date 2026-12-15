import { create } from 'zustand';
import { shipmentApi } from '../services/shipmentApi';
import type {
  CreateShipmentPayload,
  DeliveryFailureReasonCode,
  Shipment,
  ShipmentPagination,
} from '../types/shipment.types';

interface ShipmentStoreState {
  shipments: Shipment[];
  orderShipments: Shipment[];
  pagination: ShipmentPagination;
  loading: boolean;
  actingId: string | null;
  error: string | null;

  fetchSellerShipments: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    courierCode?: string;
    search?: string;
  }) => Promise<void>;
  fetchOrderShipments: (orderId: string) => Promise<Shipment[]>;
  createShipment: (payload: CreateShipmentPayload) => Promise<Shipment>;
  schedulePickup: (
    shipmentId: string,
    payload?: { pickupDate?: string; pickupSlot?: string },
  ) => Promise<Shipment>;
  assignCourier: (
    shipmentId: string,
    courierCode: string,
    serviceType?: string,
  ) => Promise<Shipment>;
  updateStatus: (
    shipmentId: string,
    payload: {
      status: 'picked_up' | 'in_transit' | 'out_for_delivery' | 'rto_initiated' | 'rto_delivered';
      location?: string;
      description?: string;
    },
  ) => Promise<Shipment>;
  recordFailedDelivery: (
    shipmentId: string,
    payload: {
      reasonCode: DeliveryFailureReasonCode | string;
      reasonDetails?: string;
      location?: string;
      nextRetryAt?: string;
    },
  ) => Promise<Shipment>;
  confirmDelivery: (
    shipmentId: string,
    payload: {
      receiverName: string;
      notes?: string;
      location?: string;
      podImageDataUri?: string;
      podFileName?: string;
    },
  ) => Promise<Shipment>;
  cancelShipment: (shipmentId: string, reason?: string) => Promise<Shipment>;
}

const syncUpdated = (list: Shipment[], updated: Shipment): Shipment[] =>
  list.map((s) => (s.id === updated.id ? updated : s));

export const useShipmentStore = create<ShipmentStoreState>((set) => ({
  shipments: [],
  orderShipments: [],
  pagination: { total: 0, page: 1, limit: 10, totalPages: 1 },
  loading: false,
  actingId: null,
  error: null,

  async fetchSellerShipments(params) {
    set({ loading: true, error: null });
    try {
      const res = await shipmentApi.getSellerShipments(params);
      set({
        shipments: res.shipments,
        pagination: res.pagination,
        loading: false,
      });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load shipments.',
      });
    }
  },

  async fetchOrderShipments(orderId) {
    set({ loading: true, error: null });
    try {
      const data = await shipmentApi.getByOrderId(orderId);
      set({ orderShipments: data, loading: false });
      return data;
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load order shipments.',
      });
      return [];
    }
  },

  async createShipment(payload) {
    set({ actingId: payload.sellerOrderId, error: null });
    try {
      const created = await shipmentApi.createShipment(payload);
      set((state) => ({
        actingId: null,
        shipments: [created, ...state.shipments],
        orderShipments: [...state.orderShipments, created],
      }));
      return created;
    } catch (err) {
      set({ actingId: null });
      throw err;
    }
  },

  async schedulePickup(shipmentId, payload) {
    set({ actingId: shipmentId });
    try {
      const updated = await shipmentApi.schedulePickup(shipmentId, payload);
      set((state) => ({
        actingId: null,
        shipments: syncUpdated(state.shipments, updated),
        orderShipments: syncUpdated(state.orderShipments, updated),
      }));
      return updated;
    } catch (err) {
      set({ actingId: null });
      throw err;
    }
  },

  async assignCourier(shipmentId, courierCode, serviceType) {
    set({ actingId: shipmentId });
    try {
      const updated = await shipmentApi.assignCourier(shipmentId, courierCode, serviceType);
      set((state) => ({
        actingId: null,
        shipments: syncUpdated(state.shipments, updated),
        orderShipments: syncUpdated(state.orderShipments, updated),
      }));
      return updated;
    } catch (err) {
      set({ actingId: null });
      throw err;
    }
  },

  async updateStatus(shipmentId, payload) {
    set({ actingId: shipmentId });
    try {
      const updated = await shipmentApi.updateStatus(shipmentId, payload);
      set((state) => ({
        actingId: null,
        shipments: syncUpdated(state.shipments, updated),
        orderShipments: syncUpdated(state.orderShipments, updated),
      }));
      return updated;
    } catch (err) {
      set({ actingId: null });
      throw err;
    }
  },

  async recordFailedDelivery(shipmentId, payload) {
    set({ actingId: shipmentId });
    try {
      const updated = await shipmentApi.recordFailedDelivery(shipmentId, payload);
      set((state) => ({
        actingId: null,
        shipments: syncUpdated(state.shipments, updated),
        orderShipments: syncUpdated(state.orderShipments, updated),
      }));
      return updated;
    } catch (err) {
      set({ actingId: null });
      throw err;
    }
  },

  async confirmDelivery(shipmentId, payload) {
    set({ actingId: shipmentId });
    try {
      const updated = await shipmentApi.confirmDelivery(shipmentId, payload);
      set((state) => ({
        actingId: null,
        shipments: syncUpdated(state.shipments, updated),
        orderShipments: syncUpdated(state.orderShipments, updated),
      }));
      return updated;
    } catch (err) {
      set({ actingId: null });
      throw err;
    }
  },

  async cancelShipment(shipmentId, reason) {
    set({ actingId: shipmentId });
    try {
      const updated = await shipmentApi.cancelShipment(shipmentId, reason);
      set((state) => ({
        actingId: null,
        shipments: syncUpdated(state.shipments, updated),
        orderShipments: syncUpdated(state.orderShipments, updated),
      }));
      return updated;
    } catch (err) {
      set({ actingId: null });
      throw err;
    }
  },
}));
