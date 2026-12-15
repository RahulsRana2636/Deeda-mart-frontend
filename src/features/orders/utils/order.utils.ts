import type { Order, OrderStatus, PaymentStatus, SellerOrder } from '../types/order.types';

/**
 * Formats standard Indian Rupee amounts for customer and shopkeeper display.
 * e.g. 2849 -> "₹2,849.00"
 */
export function formatPrice(amount?: number | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '₹0.00';
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Backward-compatible alias for existing order components
export const formatPaise = formatPrice;

/**
 * Formats ISO 8601 date strings to readable local date and time.
 * e.g. "2026-11-21T13:41:57.955Z" -> "21 Nov 2026, 07:11 PM"
 */
export function formatOrderDate(isoString?: string | null): string {
  if (!isoString) return '—';

  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '—';

    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return '—';
  }
}

/**
 * Determines whether a customer is permitted to cancel their order.
 * Allowed: pending_payment, placed, processing.
 * Terminal/Forbidden: shipped, partially_shipped, delivered, partially_delivered, cancelled.
 */
export function isOrderCancellable(status?: OrderStatus | string): boolean {
  if (!status) return false;
  return ['pending_payment', 'placed', 'processing'].includes(status);
}

/**
 * Returns human-readable label for order status.
 */
export function getOrderStatusLabel(status?: OrderStatus | string): string {
  switch (status) {
    case 'pending_payment':
      return 'Awaiting Payment';
    case 'payment_failed':
      return 'Failed';
    case 'pending':
      return 'Pending Review';
    case 'placed':
      return 'Placed';
    case 'accepted':
      return 'Accepted';
    case 'processing':
      return 'Processing';
    case 'packed':
      return 'Packed';
    case 'ready_for_pickup':
      return 'Ready for Pickup';
    case 'partially_shipped':
      return 'Partially Shipped';
    case 'shipped':
      return 'Shipped';
    case 'partially_delivered':
      return 'Partially Delivered';
    case 'delivered':
      return 'Delivered';
    case 'rejected':
      return 'Rejected';
    case 'cancelled':
      return 'Cancelled';
    case 'partially_cancelled':
      return 'Partially Cancelled';
    case 'returned':
      return 'Returned';
    case 'partially_returned':
      return 'Partially Returned';
    default:
      return status ? status.replace(/_/g, ' ') : 'Unknown';
  }
}

/**
 * Returns human-readable label for a payment method.
 */
export function getPaymentMethodLabel(paymentMethod?: string | null): string {
  switch (paymentMethod?.toLowerCase()) {
    case 'cod':
      return 'Cash on Delivery (COD)';
    case 'card':
      return 'Card';
    case 'upi':
      return 'UPI';
    case 'netbanking':
      return 'Net Banking';
    case 'wallet':
      return 'Wallet';
    case 'emi':
      return 'EMI';
    default:
      return 'Not Specified';
  }
}

/**
 * Returns human-readable short badge label for a payment method.
 */
export function getPaymentMethodShortLabel(paymentMethod?: string | null): string {
  switch (paymentMethod?.toLowerCase()) {
    case 'cod':
      return 'COD';
    case 'card':
      return 'Card';
    case 'upi':
      return 'UPI';
    case 'netbanking':
      return 'Net Banking';
    case 'wallet':
      return 'Wallet';
    case 'emi':
      return 'EMI';
    default:
      return 'Online';
  }
}

/**
 * Returns human-readable label for payment status without wrongly conflating unpaid online orders with COD.
 */
export function getPaymentStatusLabel(
  status?: PaymentStatus | string,
  paymentMethod?: string | null,
): string {
  switch (status) {
    case 'unpaid':
      return paymentMethod?.toLowerCase() === 'cod' ? 'Pay on Delivery' : 'Unpaid';
    case 'authorized':
      return 'Authorized';
    case 'paid':
      return 'Paid';
    case 'failed':
      return 'Payment Failed';
    case 'refunded':
      return 'Refunded';
    case 'partially_refunded':
      return 'Partially Refunded';
    default:
      return status ? status.replace(/_/g, ' ') : 'Unknown';
  }
}

export function formatExpectedDeliveryDate(isoString?: string | null): string {
  if (!isoString) return '—';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return '—';
  }
}

export function getPackageExpectedDeliveryText(
  sellerOrder: SellerOrder,
  parentOrderStatus?: string,
): string | null {
  if (
    parentOrderStatus === 'payment_failed' ||
    sellerOrder.status === 'payment_failed' ||
    sellerOrder.status === 'cancelled' ||
    sellerOrder.status === 'rejected'
  ) {
    return null;
  }

  if (sellerOrder.status === 'returned' || sellerOrder.status === 'partially_returned') {
    const dateText = formatExpectedDeliveryDate(sellerOrder.returnedAt || sellerOrder.updatedAt);
    const labelPrefix = sellerOrder.status === 'partially_returned' ? 'Partially returned' : 'Returned';
    return dateText !== '—' ? `${labelPrefix} on ${dateText}` : labelPrefix;
  }

  if (sellerOrder.status === 'delivered') {
    const dateText = formatExpectedDeliveryDate(sellerOrder.deliveredAt || sellerOrder.updatedAt);
    return dateText !== '—' ? `Delivered on ${dateText}` : 'Delivered';
  }

  const etaIso =
    sellerOrder.expectedDeliveryAt ||
    (sellerOrder.createdAt
      ? new Date(Date.parse(sellerOrder.createdAt) + 5 * 24 * 60 * 60 * 1000).toISOString()
      : null);

  if (!etaIso) return null;
  const formatted = formatExpectedDeliveryDate(etaIso);
  if (formatted === '—') return null;

  if (parentOrderStatus === 'pending_payment' || sellerOrder.status === 'pending') {
    return `Est. delivery after payment: ${formatted}`;
  }
  return `Expected delivery by ${formatted}`;
}

export function getOrderExpectedDeliverySummary(order: Order): {
  label: string;
  value: string;
  tone: 'neutral' | 'success' | 'danger' | 'amber';
} {
  if (order.status === 'payment_failed') {
    return { label: 'Delivery Status', value: 'Not placed (Payment failed)', tone: 'danger' };
  }
  if (order.status === 'cancelled') {
    return { label: 'Delivery Status', value: 'Order cancelled', tone: 'danger' };
  }

  const packages = order.sellerOrders || [];
  if (order.status === 'returned' || order.status === 'partially_returned') {
    const returnedDates = packages
      .map((p) => p.returnedAt || (p.status === 'returned' || p.status === 'partially_returned' ? p.updatedAt : null))
      .filter((d): d is string => Boolean(d))
      .sort();
    const latestReturn = returnedDates[returnedDates.length - 1];
    const isPartial = order.status === 'partially_returned';
    return {
      label: isPartial ? 'Partially Returned' : 'Returned',
      value: latestReturn
        ? `Returned on ${formatExpectedDeliveryDate(latestReturn)}`
        : isPartial
          ? 'One or more items returned & refunded'
          : 'Order returned & refunded',
      tone: 'amber',
    };
  }

  if (order.status === 'delivered') {
    const deliveredDates = packages
      .map((p) => p.deliveredAt)
      .filter((d): d is string => Boolean(d))
      .sort();
    const latest = deliveredDates[deliveredDates.length - 1];
    return {
      label: 'Delivered',
      value: latest ? `Delivered on ${formatExpectedDeliveryDate(latest)}` : 'All packages delivered',
      tone: 'success',
    };
  }

  if (order.status === 'pending_payment') {
    return {
      label: 'Expected Delivery',
      value: 'Confirmed once payment is completed',
      tone: 'amber',
    };
  }

  const activeEtas = packages
    .filter((p) => !['cancelled', 'rejected', 'payment_failed'].includes(p.status))
    .map((p) => p.expectedDeliveryAt || (p.createdAt ? new Date(Date.parse(p.createdAt) + 5 * 86400000).toISOString() : null))
    .filter((d): d is string => Boolean(d))
    .sort();

  const targetEta =
    activeEtas[activeEtas.length - 1] ||
    (order.createdAt ? new Date(Date.parse(order.createdAt) + 5 * 86400000).toISOString() : null);

  return {
    label: 'Expected Delivery',
    value: targetEta ? `By ${formatExpectedDeliveryDate(targetEta)}` : '3–5 business days',
    tone: 'neutral',
  };
}

/**
 * Generates a standard client-side UUID v4 for the Idempotency-Key header.
 */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback UUID v4 generator
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
