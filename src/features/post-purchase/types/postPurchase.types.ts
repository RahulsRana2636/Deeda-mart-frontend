export type ReturnResolutionType = 'refund' | 'replacement' | 'exchange';

export type ReturnReasonCode =
  | 'damaged_item'
  | 'defective_product'
  | 'wrong_item_delivered'
  | 'missing_parts_or_accessories'
  | 'size_or_fit_issue'
  | 'quality_not_as_expected'
  | 'no_longer_needed'
  | 'expired_or_spoiled'
  | 'other';

export type ReturnStatus =
  | 'requested'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'cancelled_by_customer'
  | 'pickup_scheduled'
  | 'in_transit'
  | 'received_by_seller'
  | 'inspected'
  | 'refund_initiated'
  | 'replacement_dispatched'
  | 'completed'
  | 'disputed'
  | 'overridden_approved';

export type ReturnInspectionCondition =
  | 'resellable'
  | 'damaged'
  | 'defective'
  | 'wrong_item'
  | 'missing_parts'
  | 'unopened';

export interface ReturnItem {
  id: string;
  orderItemId: string;
  productId: string | null;
  productName: string;
  quantity: number;
  unitPrice: number;
  refundableLineAmount: number;
  replacementProductId?: string | null;
  replacementVariant?: Record<string, unknown>;
  restockedQuantity: number;
}

export interface ReturnEvidence {
  id: string;
  uploadedBy: string | null;
  uploaderRole: string;
  imageUrl: string;
  publicId?: string | null;
  caption?: string | null;
  createdAt: string;
}

export interface ReturnEvent {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  actorId: string | null;
  actorRole: string;
  notes: string | null;
  createdAt: string;
}

export interface ReturnRequest {
  id: string;
  returnNumber: string;
  orderId: string;
  orderNumber?: string;
  sellerOrderId: string;
  sellerOrderNumber?: string;
  shopId: string;
  shopName?: string;
  sellerId: string;
  customerId: string;
  customerName?: string;
  resolutionType: ReturnResolutionType;
  reasonCode: ReturnReasonCode;
  reasonDetails?: string | null;
  status: ReturnStatus;
  rejectionReason?: string | null;
  sellerNotes?: string | null;
  adminOverrideReason?: string | null;
  inspectionCondition?: ReturnInspectionCondition | null;
  inspectionNotes?: string | null;
  restockEligible: boolean;
  restockApplied: boolean;
  reverseCourierName?: string | null;
  reverseTrackingNumber?: string | null;
  pickupScheduledAt?: string | null;
  receivedAt?: string | null;
  replacementShipmentId?: string | null;
  replacementNotes?: string | null;
  requestedRefundAmount: number;
  approvedRefundAmount?: number | null;
  currency: string;
  payoutDestination?: Record<string, unknown>;
  items: ReturnItem[];
  evidence: ReturnEvidence[];
  events: ReturnEvent[];
  refundResult?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface RefundRecord {
  id: string;
  refundNumber: string;
  orderId: string;
  orderNumber?: string;
  sellerOrderId: string | null;
  sellerOrderNumber?: string | null;
  paymentId: string | null;
  transactionId: string | null;
  returnRequestId: string | null;
  returnNumber?: string | null;
  disputeId: string | null;
  disputeNumber?: string | null;
  customerId: string;
  customerName?: string;
  shopId: string | null;
  shopName?: string | null;
  sellerId: string | null;
  refundType: string;
  refundChannel: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'exception' | 'cancelled';
  requestedAmount: number;
  approvedAmount: number;
  shippingRefundAmount: number;
  commissionReversedAmount: number;
  sellerDebitAmount: number;
  currency: string;
  gateway: string;
  gatewayRefundId: string | null;
  manualPayoutReference: string | null;
  reason: string;
  failureCode: string | null;
  failureMessage: string | null;
  retryCount: number;
  restockApplied: boolean;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RefundAuditLog {
  id: string;
  refundId: string;
  refundNumber?: string;
  orderId: string;
  orderNumber?: string;
  action: string;
  previousStatus: string | null;
  newStatus: string;
  amount: number;
  actorId: string | null;
  actorRole: string;
  notes: string | null;
  createdAt: string;
}

export interface SellerBalance {
  shopId: string;
  shopName?: string;
  sellerId: string;
  currency: string;
  pendingBalance: number;
  availableBalance: number;
  reservedForRefunds: number;
  totalGrossSales: number;
  totalCommissionCharged: number;
  totalRefunded: number;
  totalCommissionReversed: number;
  totalSettled: number;
  updatedAt: string;
}

export interface SellerLedgerEntry {
  id: string;
  shopId: string;
  sellerId: string;
  orderId: string | null;
  sellerOrderId: string | null;
  refundId: string | null;
  disputeId: string | null;
  entryType: string;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  balanceAfter: number;
  currency: string;
  notes: string | null;
  createdAt: string;
}

export type DisputeCategory =
  | 'return_rejected'
  | 'refund_not_received'
  | 'partial_refund_dispute'
  | 'damaged_or_defective'
  | 'item_not_received'
  | 'wrong_item_or_exchange'
  | 'seller_unresponsive'
  | 'other';

export interface DisputeMessage {
  id: string;
  senderId: string | null;
  senderRole: string;
  message: string;
  isInternalAdminNote: boolean;
  createdAt: string;
}

export interface DisputeEvidence {
  id: string;
  messageId: string | null;
  uploadedBy: string | null;
  uploaderRole: string;
  imageUrl: string;
  caption?: string | null;
  createdAt: string;
}

export interface DisputeRecord {
  id: string;
  disputeNumber: string;
  orderId: string;
  orderNumber?: string;
  sellerOrderId?: string | null;
  sellerOrderNumber?: string | null;
  returnRequestId?: string | null;
  returnNumber?: string | null;
  refundId?: string | null;
  customerId: string;
  customerName?: string;
  shopId?: string | null;
  shopName?: string | null;
  sellerId?: string | null;
  category: DisputeCategory;
  title: string;
  description: string;
  claimedAmount: number;
  currency: string;
  status: string;
  priority: 'normal' | 'high' | 'urgent';
  resolutionNotes?: string | null;
  resolvedAmount?: number | null;
  resolvedAt?: string | null;
  overrideReturnDecision: boolean;
  messages: DisputeMessage[];
  evidence: DisputeEvidence[];
  createdAt: string;
  updatedAt: string;
}

export const RETURN_REASON_OPTIONS: Array<{ value: ReturnReasonCode; label: string }> = [
  { value: 'damaged_item', label: 'Item arrived damaged' },
  { value: 'defective_product', label: 'Product is defective / not working' },
  { value: 'wrong_item_delivered', label: 'Wrong item delivered' },
  { value: 'missing_parts_or_accessories', label: 'Missing parts or accessories' },
  { value: 'size_or_fit_issue', label: 'Size or fit issue' },
  { value: 'quality_not_as_expected', label: 'Quality not as expected' },
  { value: 'no_longer_needed', label: 'No longer needed' },
  { value: 'expired_or_spoiled', label: 'Expired or spoiled item' },
  { value: 'other', label: 'Other reason' },
];

export const DISPUTE_CATEGORY_OPTIONS: Array<{ value: DisputeCategory; label: string }> = [
  { value: 'return_rejected', label: 'Return wrongly rejected' },
  { value: 'refund_not_received', label: 'Refund not received / delayed' },
  { value: 'partial_refund_dispute', label: 'Incorrect partial refund amount' },
  { value: 'damaged_or_defective', label: 'Damaged or defective item delivered' },
  { value: 'item_not_received', label: 'Marked delivered but not received' },
  { value: 'wrong_item_or_exchange', label: 'Wrong item / exchange issue' },
  { value: 'seller_unresponsive', label: 'Seller unresponsive' },
  { value: 'other', label: 'Other post-purchase issue' },
];
