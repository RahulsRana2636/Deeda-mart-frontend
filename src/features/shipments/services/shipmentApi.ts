import api, { getApiErrorMessage } from '@/lib/api-client';
import type {
  CourierDefinition,
  CourierRateQuote,
  CreateShipmentPayload,
  DeliveryFailureReasonCode,
  PublicTrackingInfo,
  Shipment,
  ShipmentPagination,
} from '../types/shipment.types';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: ShipmentPagination;
}

export const shipmentApi = {
  async getCouriers(): Promise<CourierDefinition[]> {
    try {
      const res = await api.get<ApiEnvelope<CourierDefinition[]>>('/api/shipments/couriers');
      return res.data.data || [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load supported couriers.'));
    }
  },

  async getRates(sellerOrderId: string, weightGrams = 500): Promise<CourierRateQuote[]> {
    try {
      const res = await api.get<ApiEnvelope<CourierRateQuote[]>>(
        `/api/shipments/rates/${encodeURIComponent(sellerOrderId)}`,
        { params: { weightGrams } },
      );
      return res.data.data || [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch shipping rate quotes.'));
    }
  },

  async getByOrderId(orderId: string): Promise<Shipment[]> {
    try {
      const res = await api.get<ApiEnvelope<Shipment[]>>(
        `/api/shipments/order/${encodeURIComponent(orderId)}`,
      );
      return res.data.data || [];
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch order shipments.'));
    }
  },

  async getSellerShipments(params?: {
    page?: number;
    limit?: number;
    status?: string;
    courierCode?: string;
    search?: string;
  }): Promise<{ shipments: Shipment[]; pagination: ShipmentPagination }> {
    try {
      const res = await api.get<ApiEnvelope<Shipment[]>>('/api/shipments/seller', { params });
      return {
        shipments: res.data.data || [],
        pagination: res.data.pagination || {
          total: (res.data.data || []).length,
          page: params?.page || 1,
          limit: params?.limit || 10,
          totalPages: 1,
        },
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch shipments.'));
    }
  },

  async trackByNumber(trackingNumber: string): Promise<PublicTrackingInfo> {
    try {
      const res = await api.get<ApiEnvelope<PublicTrackingInfo>>(
        `/api/shipments/track/${encodeURIComponent(trackingNumber.trim())}`,
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Tracking number not found.'));
    }
  },

  async createShipment(payload: CreateShipmentPayload): Promise<Shipment> {
    try {
      const res = await api.post<ApiEnvelope<Shipment>>('/api/shipments', payload);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to create shipment.'));
    }
  },

  async assignCourier(
    shipmentId: string,
    courierCode: string,
    serviceType?: string,
  ): Promise<Shipment> {
    try {
      const res = await api.patch<ApiEnvelope<Shipment>>(
        `/api/shipments/${encodeURIComponent(shipmentId)}/courier`,
        { courierCode, serviceType },
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to assign courier.'));
    }
  },

  async schedulePickup(
    shipmentId: string,
    payload?: { pickupDate?: string; pickupSlot?: string },
  ): Promise<Shipment> {
    try {
      const res = await api.post<ApiEnvelope<Shipment>>(
        `/api/shipments/${encodeURIComponent(shipmentId)}/pickup`,
        payload || {},
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to schedule pickup.'));
    }
  },

  async downloadLabelPdf(shipmentId: string, trackingNumber?: string): Promise<void> {
    try {
      const res = await api.get<Blob>(
        `/api/shipments/${encodeURIComponent(shipmentId)}/label`,
        {
          params: { format: 'pdf' },
          responseType: 'blob',
        },
      );
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ShippingLabel-${trackingNumber || shipmentId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to download shipping label.'));
    }
  },

  async updateStatus(
    shipmentId: string,
    payload: {
      status: 'picked_up' | 'in_transit' | 'out_for_delivery' | 'rto_initiated' | 'rto_delivered';
      location?: string;
      description?: string;
    },
  ): Promise<Shipment> {
    try {
      const res = await api.patch<ApiEnvelope<Shipment>>(
        `/api/shipments/${encodeURIComponent(shipmentId)}/status`,
        payload,
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update shipment tracking status.'));
    }
  },

  async recordFailedDelivery(
    shipmentId: string,
    payload: {
      reasonCode: DeliveryFailureReasonCode | string;
      reasonDetails?: string;
      location?: string;
      nextRetryAt?: string;
    },
  ): Promise<Shipment> {
    try {
      const res = await api.post<ApiEnvelope<Shipment>>(
        `/api/shipments/${encodeURIComponent(shipmentId)}/failed-delivery`,
        payload,
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to record failed delivery attempt.'));
    }
  },

  async confirmDelivery(
    shipmentId: string,
    payload: {
      receiverName: string;
      notes?: string;
      location?: string;
      podImageDataUri?: string;
      podFileName?: string;
    },
  ): Promise<Shipment> {
    try {
      const res = await api.post<ApiEnvelope<Shipment>>(
        `/api/shipments/${encodeURIComponent(shipmentId)}/deliver`,
        payload,
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to confirm delivery.'));
    }
  },

  async cancelShipment(shipmentId: string, reason?: string): Promise<Shipment> {
    try {
      const res = await api.patch<ApiEnvelope<Shipment>>(
        `/api/shipments/${encodeURIComponent(shipmentId)}/cancel`,
        { reason },
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to cancel shipment.'));
    }
  },
};
