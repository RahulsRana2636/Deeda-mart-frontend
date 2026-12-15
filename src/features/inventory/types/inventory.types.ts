export type MovementType =
  | 'initial_stock'
  | 'reserve'
  | 'release'
  | 'expire'
  | 'deduct'
  | 'manual_adjustment'
  | 'bulk_update'
  | 'cancel_restock'
  | 'refund_restock'
  | 'return_restock'
  | 'reconciliation_fix';

export type AdjustmentMode = 'delta' | 'set';
export type StockHealthStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type ReservationStatus = 'active' | 'committed' | 'released' | 'expired';

export interface InventoryKPIs {
  totalSkus: number;
  totalOnHandUnits: number;
  totalReservedUnits: number;
  totalAvailableUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
  activeReservationsCount: number;
}

export interface ProductInventoryItem {
  productId: string;
  name: string;
  sku: string | null;
  category: string | null;
  brand: string | null;
  imageUrl: string | null;
  price: number;
  discountPrice: number | null;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  availability: 'In Stock' | 'Out of Stock';
  stockHealth: StockHealthStatus;
  ownerId: string;
  shopId: string | null;
  shopName: string | null;
  lastLowStockAlertAt: string | null;
  updatedAt: string;
}

export interface InventoryOverviewResponse {
  kpis: InventoryKPIs;
  items: ProductInventoryItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface InventoryMovement {
  id: string;
  productId: string;
  productName?: string | null;
  productSku?: string | null;
  shopId: string | null;
  shopName?: string | null;
  movementType: MovementType;
  reason: string | null;
  quantityDelta: number;
  reservedDelta: number;
  quantityBefore: number;
  quantityAfter: number;
  reservedBefore: number;
  reservedAfter: number;
  availableBefore: number;
  availableAfter: number;
  referenceType: string | null;
  referenceId: string | null;
  actorId: string | null;
  actorRole: string | null;
  idempotencyKey: string | null;
  notes: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface InventoryReservation {
  id: string;
  orderId: string;
  orderNumber?: string | null;
  sellerOrderId: string | null;
  productId: string;
  productName?: string | null;
  shopId: string | null;
  quantity: number;
  status: ReservationStatus;
  expiresAt: string;
  committedAt: string | null;
  releasedAt: string | null;
  releaseReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdjustStockPayload {
  productId: string;
  mode: AdjustmentMode;
  value: number;
  reason: string;
  notes?: string;
  lowStockThreshold?: number;
  idempotencyKey?: string;
}

export interface BulkAdjustItemPayload {
  productId: string;
  mode: AdjustmentMode;
  value: number;
  reason?: string;
  notes?: string;
  lowStockThreshold?: number;
}

export interface BulkAdjustStockPayload {
  items: BulkAdjustItemPayload[];
  reason?: string;
  notes?: string;
  idempotencyKey: string;
}

export interface ReconciliationDiscrepancy {
  productId: string;
  productName: string;
  currentQuantity: number;
  ledgerQuantity: number;
  quantityDrift: number;
  currentReserved: number;
  expectedReserved: number;
  reservedDrift: number;
  repaired: boolean;
}

export interface ReconcileInventoryResult {
  success: boolean;
  checkedProducts: number;
  driftCount: number;
  repairedCount: number;
  autoRepair: boolean;
  discrepancies: ReconciliationDiscrepancy[];
}
