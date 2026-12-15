import api, { getApiErrorMessage } from '@/lib/api-client';
import type {
  DisputeCategory,
  DisputeRecord,
  RefundAuditLog,
  RefundRecord,
  ReturnInspectionCondition,
  ReturnReasonCode,
  ReturnRequest,
  ReturnResolutionType,
  SellerBalance,
  SellerLedgerEntry,
} from '../types/postPurchase.types';

export interface PaginatedResult<T> {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  items: T[];
}

export const postPurchaseApi = {
  // === RETURNS ===
  async createReturnRequest(
    payload: {
      orderId: string;
      sellerOrderId: string;
      resolutionType: ReturnResolutionType;
      reasonCode: ReturnReasonCode;
      reasonDetails?: string;
      items: Array<{ orderItemId: string; quantity: number }>;
      evidence?: Array<{ imageDataUri?: string; fileName?: string; mimeType?: string; caption?: string }>;
      payoutDestination?: { upiId?: string; accountHolderName?: string };
    },
    idempotencyKey?: string,
  ): Promise<ReturnRequest> {
    try {
      const res = await api.post('/api/returns', payload, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      });
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to submit return request.'));
    }
  },

  async getMyReturns(params?: { status?: string; search?: string; page?: number; limit?: number }) {
    try {
      const res = await api.get('/api/returns/my', { params });
      return res.data.data as {
        returns: ReturnRequest[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load return requests.'));
    }
  },

  async getSellerReturns(params?: { status?: string; search?: string; page?: number; limit?: number }) {
    try {
      const res = await api.get('/api/returns/seller', { params });
      return res.data.data as {
        returns: ReturnRequest[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load shopkeeper returns.'));
    }
  },

  async getAdminReturns(params?: { status?: string; search?: string; page?: number; limit?: number }) {
    try {
      const res = await api.get('/api/returns/admin', { params });
      return res.data.data as {
        returns: ReturnRequest[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load admin returns.'));
    }
  },

  async reviewReturn(
    returnId: string,
    payload: {
      decision: 'approved' | 'rejected' | 'under_review' | 'overridden_approved';
      rejectionReason?: string;
      sellerNotes?: string;
      overrideReason?: string;
      approvedRefundAmount?: number;
    },
  ): Promise<ReturnRequest> {
    try {
      const res = await api.patch(`/api/returns/${encodeURIComponent(returnId)}/review`, payload);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to review return request.'));
    }
  },

  async processReturnStep(
    returnId: string,
    payload: {
      action:
        | 'cancel_by_customer'
        | 'schedule_pickup'
        | 'mark_in_transit'
        | 'mark_received'
        | 'inspect'
        | 'dispatch_replacement'
        | 'complete_replacement'
        | 'complete_refund';
      reverseCourierName?: string;
      reverseTrackingNumber?: string;
      inspectionCondition?: ReturnInspectionCondition;
      inspectionNotes?: string;
      replacementNotes?: string;
      courierCode?: string;
      serviceType?: string;
      triggerRefundOnInspect?: boolean;
      restockOverride?: boolean;
      refundAmount?: number;
      notes?: string;
    },
    idempotencyKey?: string,
  ): Promise<ReturnRequest> {
    try {
      const res = await api.post(`/api/returns/${encodeURIComponent(returnId)}/process`, payload, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      });
      return res.data.data as ReturnRequest & { refundResult?: Record<string, unknown> | null };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to process return step.'));
    }
  },

  // === REFUNDS & LEDGER ===
  async requestCustomerRefund(
    payload: {
      orderId: string;
      sellerOrderId?: string;
      returnRequestId?: string;
      refundAmount?: number;
      refundChannel?: 'razorpay_original' | 'cod_bank_payout' | 'manual_upi_bank' | 'store_credit';
      payoutDestination?: { upiId?: string; accountHolderName?: string };
      reason: string;
    },
    idempotencyKey?: string,
  ) {
    try {
      const res = await api.post('/api/payments/refunds/request', payload, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      });
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to request refund.'));
    }
  },

  async getMyRefunds(params?: { status?: string; search?: string; page?: number; limit?: number }) {
    try {
      const res = await api.get('/api/payments/refunds/my', { params });
      return res.data.data as {
        refunds: RefundRecord[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load refund history.'));
    }
  },

  async getSellerLedger(params?: { shopId?: string; page?: number; limit?: number }) {
    try {
      const res = await api.get('/api/payments/seller/ledger', { params });
      return res.data.data as {
        balances: SellerBalance[];
        ledger: SellerLedgerEntry[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load seller balance & ledger.'));
    }
  },

  async getAdminRefunds(params?: { status?: string; search?: string; orderId?: string; page?: number; limit?: number }) {
    try {
      const res = await api.get('/api/payments/admin/refunds', { params });
      return res.data.data as {
        refunds: RefundRecord[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load admin refunds.'));
    }
  },

  async getRefundAuditLogs(params?: { refundId?: string; orderId?: string; page?: number; limit?: number }) {
    try {
      const res = await api.get('/api/payments/admin/refunds/audit', { params });
      return res.data.data as {
        logs: RefundAuditLog[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load refund audit logs.'));
    }
  },

  async retryRefundException(refundId: string, notes?: string): Promise<RefundRecord> {
    try {
      const res = await api.post(`/api/payments/admin/refunds/${encodeURIComponent(refundId)}/retry`, {
        notes,
      });
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to retry gateway refund.'));
    }
  },

  async syncGatewayRefundStatus(refundId: string, notes?: string): Promise<RefundRecord> {
    try {
      const res = await api.post(`/api/payments/refunds/${encodeURIComponent(refundId)}/sync`, {
        notes,
      });
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to sync gateway refund status.'));
    }
  },

  async resolveManualRefund(
    refundId: string,
    payload: { manualPayoutReference: string; notes?: string; restock?: boolean },
  ): Promise<RefundRecord> {
    try {
      const res = await api.post(
        `/api/payments/admin/refunds/${encodeURIComponent(refundId)}/resolve-manual`,
        payload,
      );
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to record manual refund settlement.'));
    }
  },

  // === DISPUTES ===
  async createDispute(
    payload: {
      orderId: string;
      sellerOrderId?: string;
      returnRequestId?: string;
      refundId?: string;
      category: DisputeCategory;
      title: string;
      description: string;
      claimedAmount?: number;
      priority?: 'normal' | 'high' | 'urgent';
      evidence?: Array<{ imageDataUri?: string; fileName?: string; mimeType?: string; caption?: string }>;
    },
    idempotencyKey?: string,
  ): Promise<DisputeRecord> {
    try {
      const res = await api.post('/api/disputes', payload, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      });
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to raise dispute.'));
    }
  },

  async getMyDisputes(params?: { status?: string; search?: string; page?: number; limit?: number }) {
    try {
      const res = await api.get('/api/disputes/my', { params });
      return res.data.data as {
        disputes: DisputeRecord[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load your disputes.'));
    }
  },

  async getAdminDisputes(params?: { status?: string; priority?: string; search?: string; page?: number; limit?: number }) {
    try {
      const res = await api.get('/api/disputes/admin', { params });
      return res.data.data as {
        disputes: DisputeRecord[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to load disputes queue.'));
    }
  },

  async addDisputeMessage(
    disputeId: string,
    payload: {
      message: string;
      isInternalAdminNote?: boolean;
      evidence?: Array<{ imageDataUri?: string; fileName?: string; mimeType?: string; caption?: string }>;
    },
  ): Promise<DisputeRecord> {
    try {
      const res = await api.post(`/api/disputes/${encodeURIComponent(disputeId)}/messages`, payload);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to post message.'));
    }
  },

  async resolveDispute(
    disputeId: string,
    payload: {
      outcome:
        | 'resolved_customer_favor'
        | 'resolved_seller_favor'
        | 'resolved_partial_refund'
        | 'resolved_replacement'
        | 'closed';
      resolutionNotes: string;
      resolvedAmount?: number;
      overrideReturnDecision?: boolean;
      issueRefund?: boolean;
      restock?: boolean;
    },
    idempotencyKey?: string,
  ): Promise<DisputeRecord> {
    try {
      const res = await api.post(`/api/disputes/${encodeURIComponent(disputeId)}/resolve`, payload, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      });
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to resolve dispute.'));
    }
  },
};
