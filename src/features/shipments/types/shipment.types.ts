export type ShipmentStatus =
  | 'label_created'
  | 'pickup_scheduled'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivery_failed'
  | 'delivered'
  | 'rto_initiated'
  | 'rto_delivered'
  | 'cancelled';

export type CourierCode =
  | 'delhivery'
  | 'bluedart'
  | 'dtdc'
  | 'xpressbees'
  | 'ecom_express'
  | 'shadowfax';

export type ServiceType = 'surface' | 'express' | 'same_day';

export type DeliveryFailureReasonCode =
  | 'CUSTOMER_UNAVAILABLE'
  | 'CUSTOMER_REFUSED'
  | 'ADDRESS_INCOMPLETE'
  | 'COD_NOT_READY'
  | 'PREMISES_CLOSED'
  | 'RESCHEDULE_REQUESTED';

export interface CourierDefinition {
  code: CourierCode;
  name: string;
  awbPrefix: string;
  supportedServices: ServiceType[];
  baseRateInr: number;
  expressMultiplier: number;
  baseEtaDays: number;
  tagline: string;
}

export interface CourierRateQuote {
  provider: string;
  courierCode: CourierCode;
  courierName: string;
  serviceType: ServiceType;
  estimatedChargeInr: number;
  estimatedDays: number;
  estimatedDeliveryAt: string;
  tagline: string;
}

export interface ShipmentItem {
  id: string;
  orderItemId: string;
  productId: string | null;
  productName: string;
  quantity: number;
}

export interface ShipmentEvent {
  id: string;
  shipmentId: string;
  previousStatus: ShipmentStatus | null;
  newStatus: ShipmentStatus;
  eventCode: string;
  location: string | null;
  description: string;
  actorId: string | null;
  actorType: string;
  occurredAt: string;
  createdAt: string;
}

export interface Shipment {
  id: string;
  shipmentNumber: string;
  orderId: string;
  orderNumber?: string;
  sellerOrderId: string;
  sellerOrderNumber?: string;
  shopId: string;
  sellerId?: string;
  shopName?: string;
  shopLocation?: string | null;
  provider: string;
  courierCode: CourierCode | string;
  courierName: string;
  serviceType: ServiceType | string;
  trackingNumber: string;
  trackingUrl: string;
  labelUrl?: string | null;
  status: ShipmentStatus;
  shippingCost: number;
  weightGrams: number;
  dimensionsCm: { length: number; width: number; height: number };
  isCod: boolean;
  codAmount: number;
  pickupScheduledAt?: string | null;
  pickupSlot?: string | null;
  pickupToken?: string | null;
  pickedUpAt?: string | null;
  estimatedDeliveryAt: string;
  deliveredAt?: string | null;
  deliveryAttempts: number;
  maxDeliveryAttempts: number;
  lastFailureReason?: string | null;
  nextRetryAt?: string | null;
  podImageUrl?: string | null;
  podPublicId?: string | null;
  podReceiverName?: string | null;
  podNotes?: string | null;
  podCapturedAt?: string | null;
  currentLocation?: string | null;
  notes?: string | null;
  customerName?: string;
  items: ShipmentItem[];
  events: ShipmentEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface PublicTrackingInfo {
  trackingNumber: string;
  trackingUrl: string;
  shipmentNumber: string;
  orderNumber?: string;
  sellerOrderNumber?: string;
  shopName?: string;
  courierCode: string;
  courierName: string;
  serviceType: string;
  status: ShipmentStatus;
  estimatedDeliveryAt: string;
  deliveredAt?: string | null;
  pickupScheduledAt?: string | null;
  pickedUpAt?: string | null;
  deliveryAttempts: number;
  maxDeliveryAttempts: number;
  lastFailureReason?: string | null;
  nextRetryAt?: string | null;
  currentLocation?: string | null;
  destinationSummary: {
    city: string;
    state: string;
    postalCode: string;
    recipientName?: string;
  } | null;
  isAuthenticatedDetail: boolean;
  podImageUrl?: string | null;
  podReceiverName?: string | null;
  podCapturedAt?: string | null;
  items?: ShipmentItem[];
  events: ShipmentEvent[];
}

export interface CreateShipmentPayload {
  sellerOrderId: string;
  courierCode?: CourierCode | string;
  serviceType?: ServiceType | string;
  weightGrams?: number;
  dimensionsCm?: { length: number; width: number; height: number };
  notes?: string;
  items?: Array<{ orderItemId: string; quantity: number }>;
  autoSchedulePickup?: boolean;
  pickupSlot?: string;
}

export interface ShipmentPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
