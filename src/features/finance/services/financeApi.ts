import api, { getApiErrorMessage } from '@/lib/api-client';
import type {
  AdminFinanceOverviewResponse,
  CommissionRateAuditLog,
  CommissionReportRow,
  CommissionReportTotals,
  FinancialTransactionRow,
  PayoutAccountType,
  PayoutAccountVerificationStatus,
  PayoutMethod,
  PlatformFinanceSettings,
  PlatformLedgerEntry,
  SellerBalance,
  SellerFinanceOverviewResponse,
  SellerLedgerEntry,
  SellerPayoutAccount,
  SettlementRequest,
} from '../types/finance.types';

export interface PaginatedFinanceList<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const escape = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const financeApi = {
  // ================= SELLER =================
  async getSellerOverview(params?: { shopId?: string; page?: number; limit?: number }): Promise<SellerFinanceOverviewResponse> {
    try {
      const res = await api.get('/api/finance/seller/overview', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load seller finance overview.'));
    }
  },

  async getSellerLedger(params?: {
    shopId?: string;
    entryType?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedFinanceList<SellerLedgerEntry>> {
    try {
      const res = await api.get('/api/finance/seller/ledger', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load seller ledger entries.'));
    }
  },

  async getSellerCommissionReport(params?: {
    shopId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ rows: CommissionReportRow[]; totals: CommissionReportTotals }> {
    try {
      const res = await api.get('/api/finance/seller/commission-report', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load commission report.'));
    }
  },

  async listPayoutAccounts(params?: { shopId?: string }): Promise<SellerPayoutAccount[]> {
    try {
      const res = await api.get('/api/finance/seller/payout-accounts', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load payout accounts.'));
    }
  },

  async addPayoutAccount(payload: {
    shopId: string;
    accountType: PayoutAccountType;
    accountHolderName: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
    isPrimary?: boolean;
  }): Promise<SellerPayoutAccount> {
    try {
      const res = await api.post('/api/finance/seller/payout-accounts', payload);
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to save payout account.'));
    }
  },

  async setPrimaryPayoutAccount(accountId: string): Promise<SellerPayoutAccount> {
    try {
      const res = await api.patch(`/api/finance/seller/payout-accounts/${encodeURIComponent(accountId)}/primary`);
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to set primary payout account.'));
    }
  },

  async deletePayoutAccount(accountId: string): Promise<void> {
    try {
      await api.delete(`/api/finance/seller/payout-accounts/${encodeURIComponent(accountId)}`);
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to remove payout account.'));
    }
  },

  async listSellerSettlements(params?: {
    shopId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedFinanceList<SettlementRequest>> {
    try {
      const res = await api.get('/api/finance/seller/settlements', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load settlement history.'));
    }
  },

  async requestSettlement(
    payload: {
      shopId: string;
      payoutAccountId?: string;
      requestedAmount?: number;
      sellerNotes?: string;
    },
    idempotencyKey?: string,
  ): Promise<SettlementRequest> {
    try {
      const res = await api.post('/api/finance/seller/settlements', payload, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to submit settlement request.'));
    }
  },

  async cancelSettlement(settlementId: string, reason?: string): Promise<SettlementRequest> {
    try {
      const res = await api.post(`/api/finance/seller/settlements/${encodeURIComponent(settlementId)}/cancel`, {
        reason,
      });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to cancel settlement request.'));
    }
  },

  // ================= ADMIN =================
  async getAdminOverview(): Promise<AdminFinanceOverviewResponse> {
    try {
      const res = await api.get('/api/finance/admin/overview');
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load admin financial overview.'));
    }
  },

  async getPlatformLedger(params?: {
    entryType?: string;
    direction?: 'credit' | 'debit';
    shopId?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedFinanceList<PlatformLedgerEntry>> {
    try {
      const res = await api.get('/api/finance/admin/platform-ledger', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load platform ledger.'));
    }
  },

  async getAdminSellerBalances(params?: {
    shopId?: string;
    search?: string;
    onlyNegative?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedFinanceList<SellerBalance>> {
    try {
      const res = await api.get('/api/finance/admin/seller-balances', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load seller balances.'));
    }
  },

  async adjustSellerBalance(
    shopId: string,
    payload: {
      entryType: 'manual_adjustment' | 'refund_adjustment';
      amount: number;
      bucket: 'available' | 'pending';
      reason: string;
      affectsPlatformEarnings?: boolean;
    },
    idempotencyKey?: string,
  ) {
    try {
      const res = await api.post(`/api/finance/admin/seller-balances/${encodeURIComponent(shopId)}/adjust`, payload, {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to record balance adjustment.'));
    }
  },

  async listAdminSettlements(params?: {
    shopId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedFinanceList<SettlementRequest>> {
    try {
      const res = await api.get('/api/finance/admin/settlements', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load settlement queue.'));
    }
  },

  async getAdminSettlementById(settlementId: string): Promise<SettlementRequest> {
    try {
      const res = await api.get(`/api/finance/admin/settlements/${encodeURIComponent(settlementId)}`);
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load settlement details.'));
    }
  },

  async reviewSettlement(
    settlementId: string,
    payload: {
      decision: 'under_review' | 'approved' | 'rejected';
      approvedAmount?: number;
      adminNotes?: string;
      reason?: string;
    },
  ): Promise<SettlementRequest> {
    try {
      const res = await api.post(`/api/finance/admin/settlements/${encodeURIComponent(settlementId)}/review`, payload);
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to review settlement.'));
    }
  },

  async completeSettlementPayout(
    settlementId: string,
    payload: {
      payoutMethod?: PayoutMethod;
      payoutReference: string;
      payoutFeeAmount?: number;
      adminNotes?: string;
    },
  ): Promise<SettlementRequest> {
    try {
      const res = await api.post(
        `/api/finance/admin/settlements/${encodeURIComponent(settlementId)}/complete-payout`,
        payload,
      );
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to complete settlement payout.'));
    }
  },

  async failSettlementPayout(
    settlementId: string,
    payload: { failureReason: string; releaseFunds?: boolean },
  ): Promise<SettlementRequest> {
    try {
      const res = await api.post(
        `/api/finance/admin/settlements/${encodeURIComponent(settlementId)}/fail-payout`,
        payload,
      );
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to mark settlement failed.'));
    }
  },

  async verifyPayoutAccount(
    accountId: string,
    payload: { status: PayoutAccountVerificationStatus; rejectionReason?: string },
  ): Promise<SellerPayoutAccount> {
    try {
      const res = await api.patch(`/api/finance/admin/payout-accounts/${encodeURIComponent(accountId)}/verify`, payload);
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to update payout account verification.'));
    }
  },

  async updateFinanceSettings(payload: {
    defaultCommissionRateBps?: number;
    commissionReason?: string;
    minSettlementAmount?: number;
    maxSettlementAmount?: number;
  }): Promise<PlatformFinanceSettings> {
    try {
      const res = await api.put('/api/finance/admin/settings', payload);
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to update finance settings.'));
    }
  },

  async updateShopCommission(
    shopId: string,
    payload: { newRateBps: number; reason: string },
  ) {
    try {
      const res = await api.patch(`/api/finance/admin/commission/shops/${encodeURIComponent(shopId)}`, payload);
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to update shop commission rate.'));
    }
  },

  async listCommissionAuditLogs(params?: { shopId?: string; page?: number; limit?: number }): Promise<PaginatedFinanceList<CommissionRateAuditLog>> {
    try {
      const res = await api.get('/api/finance/admin/commission/audit-logs', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load commission audit logs.'));
    }
  },

  async getAdminCommissionReport(params?: {
    shopId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ rows: CommissionReportRow[]; totals: CommissionReportTotals }> {
    try {
      const res = await api.get('/api/finance/admin/reports/commissions', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load commission report.'));
    }
  },

  async getFinancialTransactionHistory(params?: {
    source?: 'all' | 'payment' | 'refund' | 'settlement' | 'seller_ledger' | 'platform_ledger';
    shopId?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedFinanceList<FinancialTransactionRow>> {
    try {
      const res = await api.get('/api/finance/admin/transactions', { params });
      return res.data.data;
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'Failed to load financial transaction history.'));
    }
  },
};
