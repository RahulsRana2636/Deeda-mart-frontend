'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  X,
  Store,
  MapPin,
  Phone,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  Tag,
  History,
  ShieldAlert,
  CheckSquare,
  Square,
  Truck,
  Plus,
  FileDown,
  FileText,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import { documentApi } from '@/features/documents';
import type { DocumentRecord } from '@/features/documents';
import { shipmentApi } from '@/features/shipments/services/shipmentApi';
import type { Shipment } from '@/features/shipments/types/shipment.types';
import { CreateShipmentModal } from '@/features/shipments/components/CreateShipmentModal';
import { ShipmentManagementCard } from '@/features/shipments/components/ShipmentManagementCard';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  PaymentMethodBadge,
} from '@/features/orders/components/OrderStatusBadge';
import {
  formatPaise,
  formatOrderDate,
  getOrderStatusLabel,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
} from '@/features/orders/utils/order.utils';
import type { OrderStatusHistoryItem } from '@/features/orders/types/order.types';
import { shopkeeperOrderApi } from '../services/shopkeeperOrderApi';
import type { SellerOrderWithItems } from '../types/shopkeeperOrder.types';

interface ShopkeeperOrderDetailsModalProps {
  isOpen: boolean;
  order: SellerOrderWithItems | null;
  onClose: () => void;
  onQuickTransition: (order: SellerOrderWithItems, nextStatus: string) => void;
  onOpenRejectModal: (order: SellerOrderWithItems) => void;
  isUpdating?: boolean;
}

const PIPELINE_STEPS = [
  { key: 'placed', label: 'Placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'processing', label: 'Processing' },
  { key: 'packed', label: 'Packed' },
  { key: 'ready_for_pickup', label: 'Ready' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

function getPipelineIndex(status: string): number {
  if (status === 'pending') return 0;
  const idx = PIPELINE_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

function getNextPrimaryAction(
  status: string,
): { status: string; label: string } | null {
  switch (status) {
    case 'pending':
    case 'placed':
      return { status: 'accepted', label: 'Accept Order' };
    case 'accepted':
      return { status: 'processing', label: 'Start Processing' };
    case 'processing':
      return { status: 'packed', label: 'Mark as Packed' };
    case 'packed':
      return { status: 'ready_for_pickup', label: 'Mark Ready for Pickup' };
    case 'ready_for_pickup':
      return { status: 'shipped', label: 'Mark Dispatched / Shipped' };
    case 'shipped':
      return { status: 'delivered', label: 'Mark Delivered' };
    default:
      return null;
  }
}

export const ShopkeeperOrderDetailsModal: React.FC<ShopkeeperOrderDetailsModalProps> = ({
  isOpen,
  order,
  onClose,
  onQuickTransition,
  onOpenRejectModal,
  isUpdating = false,
}) => {
  const [history, setHistory] = useState<OrderStatusHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [checkedItemIds, setCheckedItemIds] = useState<Record<string, boolean>>({});
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [shipmentsLoading, setShipmentsLoading] = useState(false);
  const [isCreateShipmentOpen, setIsCreateShipmentOpen] = useState(false);
  const [sellerInvoice, setSellerInvoice] = useState<DocumentRecord | null>(null);
  const [invoiceBusy, setInvoiceBusy] = useState(false);

  useEffect(() => {
    if (!isOpen || !order?.orderId) {
      return;
    }

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setCheckedItemIds({});
      setHistoryLoading(true);
      setShipmentsLoading(true);
      setHistoryError(null);
    });

    shopkeeperOrderApi
      .getSellerOrderHistory(order.orderId, order.id)
      .then((res) => {
        if (active) {
          setHistory(res.statusHistory || []);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setHistoryError(err instanceof Error ? err.message : 'Unable to load order history.');
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    shipmentApi
      .getByOrderId(order.orderId)
      .then((list) => {
        if (active) {
          setShipments(list.filter((s) => s.sellerOrderId === order.id));
        }
      })
      .catch(() => {
        if (active) setShipments([]);
      })
      .finally(() => {
        if (active) setShipmentsLoading(false);
      });

    documentApi
      .getOrderDocuments(order.orderId)
      .then((docs) => {
        if (!active) return;
        const matched = docs.find(
          (d) =>
            d.sellerOrderId === order.id &&
            ['seller_tax_invoice', 'seller_bill_of_supply', 'seller_retail_invoice'].includes(
              d.documentType,
            ),
        );
        setSellerInvoice(matched || null);
      })
      .catch(() => {
        if (active) setSellerInvoice(null);
      });

    return () => {
      active = false;
    };
  }, [isOpen, order?.id, order?.orderId, order?.status]);

  if (!isOpen || !order) return null;

  const items = order.items || [];
  const address = order.shippingAddressSnapshot;
  const isClosed =
    order.status === 'cancelled' ||
    order.status === 'rejected' ||
    order.status === 'payment_failed';
  const isReturned =
    order.status === 'returned' || order.status === 'partially_returned';
  const isPayableReady =
    order.paymentMethod === 'cod' || order.paymentStatus === 'paid';
  const currentStepIdx = getPipelineIndex(order.status);
  const primaryAction = isPayableReady && order.status !== 'pending' && order.status !== 'payment_failed'
    ? getNextPrimaryAction(order.status)
    : null;
  const canReject =
    isPayableReady &&
    order.status !== 'pending' &&
    order.status !== 'payment_failed' &&
    ['placed', 'accepted'].includes(order.status);

  const toggleItemCheck = (itemId: string) => {
    setCheckedItemIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={isUpdating ? undefined : onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl z-10 border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 font-mono">
                #{order.sellerOrderNumber || order.id.slice(0, 8)}
              </h2>
              <OrderStatusBadge status={order.status} size="sm" />
              {order.paymentStatus && (
                <PaymentStatusBadge
                  status={order.paymentStatus}
                  paymentMethod={order.paymentMethod}
                  size="sm"
                />
              )}
              <PaymentMethodBadge method={order.paymentMethod} size="sm" />
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 flex-wrap">
              <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                <Store size={13} className="text-indigo-500" />
                {order.shopNameSnapshot}
              </span>
              {order.parentOrderNumber && (
                <span>Checkout Ref: #{order.parentOrderNumber}</span>
              )}
              <span>Placed {formatOrderDate(order.createdAt)}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            aria-label="Close details"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Fulfillment Pipeline Progress / Closed Banner */}
          {isClosed ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3">
              <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <h4 className="font-bold text-rose-900">
                  {order.status === 'rejected'
                    ? 'Order Rejected by Shopkeeper'
                    : order.status === 'payment_failed'
                      ? 'Online Payment Failed'
                      : 'Order Cancelled'}
                </h4>
                {order.rejectionReason && (
                  <p className="text-rose-800 mt-1">
                    <strong>Reason:</strong> {order.rejectionReason}
                  </p>
                )}
                <p className="text-rose-600 mt-0.5">
                  Reserved inventory has been restored automatically. Customer PII is masked for closed orders.
                </p>
              </div>
            </div>
          ) : isReturned ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
              <RotateCcw className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <h4 className="font-bold text-amber-900">
                  {order.status === 'returned'
                    ? 'Order Returned & Refunded'
                    : 'Order Partially Returned'}
                </h4>
                <p className="text-amber-800 mt-0.5">
                  {order.status === 'returned'
                    ? 'All items in this package have been returned and refunded.'
                    : 'One or more items in this package have been returned and refunded.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">
                Fulfillment Pipeline
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {PIPELINE_STEPS.map((step, index) => {
                  const isCompleted = index <= currentStepIdx;
                  const isCurrent = index === currentStepIdx;
                  return (
                    <div key={step.key} className="flex flex-col items-center text-center">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border transition-colors ${
                          isCurrent
                            ? 'bg-indigo-600 text-white border-indigo-600 ring-4 ring-indigo-100'
                            : isCompleted
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-400 border-slate-200'
                        }`}
                      >
                        {isCompleted && !isCurrent ? <CheckCircle2 size={14} /> : index + 1}
                      </div>
                      <span
                        className={`text-[10px] mt-1.5 leading-tight ${
                          isCurrent
                            ? 'font-bold text-indigo-700'
                            : isCompleted
                              ? 'font-semibold text-slate-700'
                              : 'text-slate-400'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Customer Shipping & Notes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Shipping Address */}
            <div className="rounded-xl border border-slate-200 p-4 bg-white">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2.5">
                <MapPin size={14} className="text-indigo-500" />
                <span>Customer Shipping Information</span>
              </h3>

              {address ? (
                <div className="text-xs text-slate-700 space-y-1">
                  <p className="font-bold text-slate-900 text-sm">
                    {address.recipientName || order.customerName || 'Customer'}
                  </p>
                  {isClosed ? (
                    <div className="flex items-center gap-1.5 text-slate-500 py-1">
                      <ShieldAlert size={13} className="text-amber-500 shrink-0" />
                      <span>Street address & phone redacted (order closed)</span>
                    </div>
                  ) : (
                    <>
                      <p>{address.houseBuilding}</p>
                      {address.street && <p>{address.street}</p>}
                      {(address.locality || address.landmark) && (
                        <p>{[address.locality, address.landmark].filter(Boolean).join(', ')}</p>
                      )}
                    </>
                  )}
                  <p>
                    {address.city}
                    {address.district ? `, ${address.district}` : ''}, {address.state} -{' '}
                    <span className="font-semibold text-slate-900">{address.postalCode}</span>
                  </p>
                  <p>{address.country}</p>
                  {!isClosed && (order.customerPhone || address.phone) && (
                    <div className="pt-2 mt-2 border-t border-slate-100 flex items-center gap-1.5 font-semibold text-slate-800">
                      <Phone size={12} className="text-indigo-500" />
                      <span>{order.customerPhone || address.phone}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  {order.customerName ? `Customer: ${order.customerName}` : 'Shipping address unavailable.'}
                </p>
              )}
            </div>

            {/* Package Totals & Customer Notes */}
            <div className="rounded-xl border border-slate-200 p-4 bg-white flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Package Summary
                </h3>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Items Subtotal</span>
                    <span className="font-medium text-slate-800">{formatPaise(order.subtotal)}</span>
                  </div>
                  {order.discountTotal > 0 && (
                    (order.couponDiscountTotal ?? 0) > 0 ? (
                      <>
                        {(order.productDiscountTotal ?? 0) > 0 && (
                          <div className="flex justify-between text-emerald-600">
                            <span>Product Discount</span>
                            <span>-{formatPaise(order.productDiscountTotal ?? 0)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-emerald-700">
                          <span>
                            Coupon{order.couponSnapshot?.code ? ` (${order.couponSnapshot.code})` : ''}
                            {(order.platformCouponSubsidy ?? 0) > 0
                              ? ' · Platform Funded'
                              : ' · Seller Funded'}
                          </span>
                          <span>-{formatPaise(order.couponDiscountTotal ?? 0)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between text-emerald-600">
                        <span>Discount</span>
                        <span>-{formatPaise(order.discountTotal)}</span>
                      </div>
                    )
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping Share</span>
                    <span className="font-medium text-slate-800">{formatPaise(order.shippingTotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Payment Method</span>
                    <span className="font-semibold text-slate-900">
                      {getPaymentMethodLabel(order.paymentMethod)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Payment Status</span>
                    <span className="font-semibold text-slate-900">
                      {getPaymentStatusLabel(order.paymentStatus || 'unpaid', order.paymentMethod)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-2 border-t border-slate-100">
                    <span>Package Total</span>
                    <span>{formatPaise(order.totalAmount)}</span>
                  </div>
                </div>
              </div>

              {order.orderNotes && (
                <div className="mt-3 p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900">
                  <span className="font-semibold block text-[11px] uppercase tracking-wider text-amber-700">
                    Customer Note
                  </span>
                  {order.orderNotes}
                </div>
              )}
            </div>
          </div>

          {/* Items Checklist */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Items to Pack ({items.length})
              </h3>
              {!isClosed && items.length > 0 && (
                <span className="text-[11px] text-slate-500">
                  {Object.values(checkedItemIds).filter(Boolean).length}/{items.length} checked
                </span>
              )}
            </div>

            <div className="divide-y divide-slate-100">
              {items.map((item) => {
                const variantEntries = Object.entries(item.selectedVariant || {});
                const isChecked = Boolean(checkedItemIds[item.id]);

                return (
                  <div
                    key={item.id}
                    className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isChecked ? 'bg-emerald-50/40' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {!isClosed && (
                        <button
                          type="button"
                          onClick={() => toggleItemCheck(item.id)}
                          className="text-slate-400 hover:text-indigo-600 cursor-pointer shrink-0"
                          title="Toggle pack check"
                        >
                          {isChecked ? (
                            <CheckSquare size={18} className="text-emerald-600" />
                          ) : (
                            <Square size={18} />
                          )}
                        </button>
                      )}

                      <div className="h-12 w-12 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 relative flex items-center justify-center">
                        {item.productImageUrl ? (
                          <Image
                            src={item.productImageUrl}
                            alt={item.productName}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : (
                          <Package size={18} className="text-slate-400" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                          {item.productName}
                        </p>
                        {variantEntries.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap mt-1">
                            {variantEntries.map(([k, v]) => (
                              <span
                                key={k}
                                className="inline-flex items-center gap-1 text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded"
                              >
                                <Tag size={9} />
                                {k}: {String(v)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-5 shrink-0 text-xs">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">Qty</span>
                        <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                          ×{item.quantity}
                        </span>
                      </div>
                      <div className="text-right w-20">
                        <span className="text-[10px] text-slate-400 block">Line Total</span>
                        <span className="font-bold text-slate-900">{formatPaise(item.lineTotal)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shipments & Courier Fulfillment (Phase 7) */}
          {!isClosed && isPayableReady && (
            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                    <Truck size={14} className="text-indigo-600" />
                    <span>Shipments & Courier Dispatch ({shipments.length})</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Create one or multiple split shipments, print PDF labels, schedule pickups, and upload POD.
                  </p>
                </div>
                {['accepted', 'processing', 'packed', 'ready_for_pickup', 'shipped'].includes(order.status) && (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setIsCreateShipmentOpen(true)}
                    icon={<Plus size={13} />}
                  >
                    Create Shipment
                  </Button>
                )}
              </div>

              {shipmentsLoading ? (
                <p className="text-xs text-slate-400">Loading shipments...</p>
              ) : shipments.length === 0 ? (
                <p className="text-xs text-slate-500 italic">
                  No shipments created yet. Accept/pack the order and click &ldquo;Create Shipment&rdquo; to assign a courier.
                </p>
              ) : (
                <div className="space-y-3">
                  {shipments.map((shp) => (
                    <ShipmentManagementCard
                      key={shp.id}
                      shipment={shp}
                      onUpdated={(updated) =>
                        setShipments((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Order Activity History */}
          <div className="rounded-xl border border-slate-200 p-4 bg-white">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-3">
              <History size={14} className="text-indigo-500" />
              <span>Order Activity History</span>
            </h3>

            {historyLoading ? (
              <p className="text-xs text-slate-400">Loading order timeline...</p>
            ) : historyError ? (
              <p className="text-xs text-rose-600">{historyError}</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No recorded status transitions yet.</p>
            ) : (
              <div className="space-y-3">
                {history.map((evt) => (
                  <div key={evt.id} className="flex items-start gap-2.5 text-xs">
                    <Clock size={13} className="text-slate-400 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-semibold text-slate-800">
                          {evt.previousStatus
                            ? `${getOrderStatusLabel(evt.previousStatus)} → ${getOrderStatusLabel(evt.newStatus)}`
                            : getOrderStatusLabel(evt.newStatus)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatOrderDate(evt.createdAt)}
                        </span>
                      </div>
                      {evt.reason && <p className="text-slate-500 mt-0.5">{evt.reason}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Quick Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <Button size="sm" variant="outline" onClick={onClose} disabled={isUpdating}>
            Close
          </Button>

          <div className="flex items-center gap-2 flex-wrap">
            {!isClosed && isPayableReady && (
              sellerInvoice ? (
                <Button
                  size="sm"
                  variant="outline"
                  loading={invoiceBusy}
                  onClick={async () => {
                    setInvoiceBusy(true);
                    try {
                      await documentApi.downloadDocumentPdf(
                        sellerInvoice.id,
                        sellerInvoice.documentNumber,
                      );
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : 'Download failed');
                    } finally {
                      setInvoiceBusy(false);
                    }
                  }}
                  icon={<FileDown size={14} />}
                >
                  Invoice {sellerInvoice.documentNumber}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  loading={invoiceBusy}
                  onClick={async () => {
                    if (!order.orderId) return;
                    setInvoiceBusy(true);
                    try {
                      const issued = await documentApi.issueSellerInvoice(order.orderId, order.id);
                      toast.success(`Issued invoice ${issued.documentNumber}`);
                      const docs = await documentApi.getOrderDocuments(order.orderId);
                      const matched = docs.find(
                        (d) => d.id === issued.id || d.sellerOrderId === order.id,
                      );
                      setSellerInvoice(matched || null);
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : 'Unable to issue invoice');
                    } finally {
                      setInvoiceBusy(false);
                    }
                  }}
                  icon={<FileText size={14} />}
                >
                  Generate Invoice
                </Button>
              )
            )}
            {canReject && (
              <Button
                size="sm"
                variant="danger"
                disabled={isUpdating}
                onClick={() => onOpenRejectModal(order)}
                icon={<XCircle size={14} />}
              >
                Reject Order
              </Button>
            )}
            {primaryAction && (
              <Button
                size="sm"
                variant="primary"
                className={
                  primaryAction.status === 'accepted'
                    ? '!bg-emerald-600 hover:!bg-emerald-700 active:!bg-emerald-800 !text-white !border-transparent'
                    : ''
                }
                loading={isUpdating}
                onClick={() => onQuickTransition(order, primaryAction.status)}
                icon={<CheckCircle2 size={14} />}
              >
                {primaryAction.label}
              </Button>
            )}
          </div>
        </div>
      </div>

      <CreateShipmentModal
        isOpen={isCreateShipmentOpen}
        sellerOrder={order}
        existingShipments={shipments}
        onClose={() => setIsCreateShipmentOpen(false)}
        onCreated={(created) => setShipments((prev) => [created, ...prev])}
      />
    </div>
  );
};

export default ShopkeeperOrderDetailsModal;
