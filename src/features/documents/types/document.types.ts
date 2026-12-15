export type DocumentType =
  | 'order_summary'
  | 'seller_tax_invoice'
  | 'seller_bill_of_supply'
  | 'seller_retail_invoice'
  | 'payment_receipt'
  | 'credit_note'
  | 'refund_receipt'
  | 'platform_commission_invoice';

export type DocumentStatus = 'draft' | 'issued' | 'cancelled' | 'superseded';

export interface DocumentLineItem {
  id?: string;
  lineNumber: number;
  description: string;
  sku?: string | null;
  hsnCode?: string | null;
  variantLabel?: string | null;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxableAmount: number;
  gstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  lineTotal: number;
}

export interface DocumentEventItem {
  id: string;
  documentId: string;
  eventType: string;
  actorId: string | null;
  actorRole: string;
  channel: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface DocumentSnapshotData {
  documentType: DocumentType;
  title: string;
  subtitle?: string | null;
  orderNumber?: string | null;
  sellerOrderNumber?: string | null;
  paymentMethod?: string | null;
  gatewayPaymentId?: string | null;
  refundNumber?: string | null;
  gatewayRefundId?: string | null;
  refundReason?: string | null;
  originalDocumentNumber?: string | null;
  originalDocumentDate?: string | null;
  issuer: {
    name: string;
    legalName?: string | null;
    gstin?: string | null;
    pan?: string | null;
    state?: string | null;
    stateCode?: string | null;
    addressLines: string[];
  };
  recipient: {
    name: string;
    legalName?: string | null;
    gstin?: string | null;
    addressLines: string[];
    phone?: string | null;
    email?: string | null;
  };
  items: DocumentLineItem[];
  packages?: Array<{
    sellerOrderNumber: string;
    shopName: string;
    sellerGstin?: string | null;
    totalAmount: number;
    items: Array<{
      productName: string;
      hsnCode?: string | null;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
    }>;
  }>;
  totals: {
    subtotalAmount: number;
    discountAmount: number;
    shippingAmount: number;
    taxableAmount: number;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
    totalTaxAmount: number;
    grandTotalAmount: number;
    amountInWords: string;
  };
  tcsSummary?: {
    netTaxableValue: number;
    tcsRatePercent: number;
    tcsCgst: number;
    tcsSgst: number;
    tcsIgst: number;
    tcsTotal: number;
  } | null;
  notes?: string[];
}

export interface DocumentRecord {
  id: string;
  documentNumber: string;
  documentType: DocumentType;
  financialYear: string;
  sequenceNumber: number;
  status: DocumentStatus;
  issuerType: 'platform' | 'shop';
  issuerId: string;
  issuerName: string;
  issuerGstin: string | null;
  issuerStateCode: string | null;
  recipientUserId: string;
  recipientName: string;
  recipientGstin: string | null;
  orderId: string | null;
  sellerOrderId: string | null;
  paymentId: string | null;
  refundId: string | null;
  parentDocumentId: string | null;
  currency: string;
  subtotalAmount: number;
  discountAmount: number;
  shippingAmount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  grandTotalAmount: number;
  placeOfSupplyState: string | null;
  placeOfSupplyCode: string | null;
  isInterState: boolean;
  isUtgst: boolean;
  isGstApplicable: boolean;
  snapshotData: DocumentSnapshotData;
  contentHash: string;
  issuedAt: string;
  emailSentAt: string | null;
  createdAt: string;
  downloadToken?: string;
}

export interface GstSummaryRow {
  financialYear: string;
  documentType: DocumentType;
  documentCount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  grandTotalAmount: number;
}

export interface GstSummaryResponse {
  rows: GstSummaryRow[];
  totals: {
    grossTaxable: number;
    grossCgst: number;
    grossSgst: number;
    grossIgst: number;
    grossTax: number;
    creditNoteTaxable: number;
    creditNoteTax: number;
    netTaxable: number;
    netOutputTax: number;
  };
}
