export type SettlementStatus =
  | 'requested'
  | 'under_review'
  | 'approved'
  | 'processing'
  | 'completed'
  | 'rejected'
  | 'cancelled'
  | 'failed';

export type PayoutAccountType = 'bank_account' | 'upi';
export type PayoutAccountVerificationStatus = 'pending' | 'verified' | 'rejected';
export type PayoutMethod = 'bank_transfer' | 'upi' | 'razorpayx';

export interface SellerBalance {
  shopId: string;
  shopName?: string;
  sellerId: string;
  sellerName?: string;
  sellerEmail?: string;
  commissionRateBps?: number;
  currency: string;
  pendingBalance: number;
  availableBalance: number;
  lockedSettlementBalance: number;
  reservedForRefunds: number;
  totalGrossSales: number;
  totalCommissionCharged: number;
  totalRefunded: number;
  totalCommissionReversed: number;
  totalSettled: number;
  lastSettledAt: string | null;
  updatedAt: string;
}

export interface SellerLedgerEntry {
  id: string;
  shopId: string;
  shopName?: string;
  sellerId: string;
  orderId: string | null;
  sellerOrderId: string | null;
  refundId: string | null;
  disputeId: string | null;
  settlementId: string | null;
  entryType: string;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  balanceAfter: number;
  currency: string;
  notes: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface SellerPayoutAccount {
  id: string;
  shopId: string;
  shopName?: string;
  sellerId: string;
  accountType: PayoutAccountType;
  accountHolderName: string;
  bankName: string | null;
  accountNumberMasked: string | null;
  ifscCode: string | null;
  upiId: string | null;
  isPrimary: boolean;
  verificationStatus: PayoutAccountVerificationStatus;
  rejectionReason: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SettlementAuditLog {
  id: string;
  settlementId: string;
  action: string;
  previousStatus: string | null;
  newStatus: string;
  amount: number;
  actorId: string | null;
  actorRole: string;
  notes: string | null;
  createdAt: string;
}

export interface SettlementRequest {
  id: string;
  settlementNumber: string;
  shopId: string;
  shopName?: string;
  sellerId: string;
  sellerName?: string;
  sellerEmail?: string;
  payoutAccountId: string | null;
  payoutDestinationSnapshot: {
    accountType?: PayoutAccountType;
    accountHolderName?: string;
    bankName?: string;
    accountNumberMasked?: string;
    ifscCode?: string;
    upiId?: string;
    verificationStatus?: PayoutAccountVerificationStatus;
  };
  payoutMethod: PayoutMethod;
  requestedAmount: number;
  approvedAmount: number | null;
  payoutFeeAmount: number;
  netPayoutAmount: number;
  currency: string;
  status: SettlementStatus;
  gateway: string;
  payoutReference: string | null;
  sellerNotes: string | null;
  adminNotes: string | null;
  rejectionReason: string | null;
  failureReason: string | null;
  reviewedAt: string | null;
  approvedAt: string | null;
  settledAt: string | null;
  auditLogs?: SettlementAuditLog[];
  createdAt: string;
  updatedAt: string;
}

export interface PlatformFinanceSettings {
  defaultCommissionRateBps: number;
  minSettlementAmount: number;
  maxSettlementAmount: number;
  payoutModesEnabled: PayoutMethod[];
  currency: string;
  totalCommissionEarned: number;
  totalCommissionReversed: number;
  totalSubsidiesBorne: number;
  totalAdjustments: number;
  totalPayoutsSettled: number;
  netPlatformEarnings: number;
  updatedAt: string;
}

export interface PlatformLedgerEntry {
  id: string;
  entryType: string;
  direction: 'credit' | 'debit';
  orderId: string | null;
  sellerOrderId: string | null;
  shopId: string | null;
  shopName?: string;
  sellerId: string | null;
  refundId: string | null;
  settlementId: string | null;
  grossOrderAmount: number;
  commissionRateBps: number | null;
  amount: number;
  earningsImpact: number;
  netEarningsAfter: number;
  currency: string;
  notes: string | null;
  createdAt: string;
}

export interface CommissionRateAuditLog {
  id: string;
  shopId: string | null;
  shopName?: string;
  scope: 'global_default' | 'shop_override';
  previousRateBps: number;
  newRateBps: number;
  reason: string;
  changedBy: string | null;
  createdAt: string;
}

export interface CommissionReportRow {
  shopId: string;
  shopName: string;
  sellerId: string;
  currentRateBps: number;
  ordersCount: number;
  grossSales: number;
  platformSubsidies: number;
  grossCommission: number;
  refundedAmount: number;
  commissionReversed: number;
  netCommissionEarned: number;
  netSellerEarnings: number;
}

export interface CommissionReportTotals {
  ordersCount: number;
  grossSales: number;
  platformSubsidies: number;
  grossCommission: number;
  refundedAmount: number;
  commissionReversed: number;
  netCommissionEarned: number;
  netSellerEarnings: number;
}

export interface FinancialTransactionRow {
  id: string;
  source: 'payment' | 'refund' | 'settlement' | 'seller_ledger' | 'platform_ledger';
  referenceNumber: string;
  eventType: string;
  direction: 'inflow' | 'outflow' | 'internal';
  amount: number;
  currency: string;
  status: string;
  shopId: string | null;
  shopName?: string;
  orderId: string | null;
  notes: string | null;
  createdAt: string;
}

export interface SellerFinanceOverviewResponse {
  balances: SellerBalance[];
  ledger: SellerLedgerEntry[];
  ledgerPagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  payoutAccounts: SellerPayoutAccount[];
  recentSettlements: SettlementRequest[];
  settings: {
    minSettlementAmount: number;
    maxSettlementAmount: number;
    defaultCommissionRateBps: number;
    payoutModesEnabled: PayoutMethod[];
    currency: string;
  };
}

export interface AdminFinanceOverviewResponse {
  settings: PlatformFinanceSettings;
  earnings: {
    grossGmv: number;
    grossCommissionEarned: number;
    commissionReversed: number;
    netCommissionEarned: number;
    platformSubsidiesBorne: number;
    manualAdjustments: number;
    netPlatformEarnings: number;
    totalPayoutsSettled: number;
  };
  liabilities: {
    totalPendingSellerLiability: number;
    totalAvailableSellerLiability: number;
    totalLockedSettlementLiability: number;
    totalNegativeClawbackBalance: number;
    totalSellerSettled: number;
    pendingSettlementRequestsCount: number;
    pendingSettlementRequestsAmount: number;
    approvedSettlementRequestsCount: number;
    approvedSettlementRequestsAmount: number;
  };
  recentPlatformLedger: PlatformLedgerEntry[];
}
