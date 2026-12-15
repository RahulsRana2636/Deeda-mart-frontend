'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  X,
  Store,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  Package,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import type { SellerOrder, OrderStatusHistoryItem } from '../types/order.types';
import { orderApi } from '../services/orderApi';
import { shipmentApi } from '@/features/shipments/services/shipmentApi';
import type { Shipment } from '@/features/shipments/types/shipment.types';
import { CourierBadge, ShipmentStatusBadge } from '@/features/shipments/components/ShipmentStatusBadge';
import { ShipmentTimeline } from '@/features/shipments/components/ShipmentTimeline';
import { OrderStatusBadge } from './OrderStatusBadge';
import { formatOrderDate, getOrderStatusLabel } from '../utils/order.utils';

interface OrderPackageTrackingModalProps {
  isOpen: boolean;
  orderId: string;
  sellerOrder: SellerOrder | null;
  onClose: () => void;
}

const PACKAGE_STEPS = [
  { key: 'placed', label: 'Placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'processing', label: 'Processing' },
  { key: 'packed', label: 'Packed' },
  { key: 'ready_for_pickup', label: 'Ready' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

function getPackageStepIndex(status: string): number {
  if (status === 'pending') return 0;
  const idx = PACKAGE_STEPS.findIndex((step) => step.key === status);
  return idx >= 0 ? idx : 0;
}

function getCustomerHistoryStatusLabel(status: string, isOnlinePrePayment: boolean): string {
  if (status === 'pending' && isOnlinePrePayment) {
    return 'Awaiting Payment';
  }
  return getOrderStatusLabel(status);
}

export const OrderPackageTrackingModal: React.FC<OrderPackageTrackingModalProps> = ({
  isOpen,
  orderId,
  sellerOrder,
  onClose,
}) => {
  const [history, setHistory] = useState<OrderStatusHistoryItem[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !orderId || !sellerOrder?.id) {
      return;
    }

    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLoading(true);
      setError(null);
    });

    Promise.all([
      orderApi.getOrderStatus(orderId, sellerOrder.id),
      shipmentApi.getByOrderId(orderId).catch(() => [] as Shipment[]),
    ])
      .then(([res, orderShipments]) => {
        if (active) {
          setHistory(res.statusHistory || []);
          setShipments(orderShipments.filter((s) => s.sellerOrderId === sellerOrder.id));
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load tracking updates.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, orderId, sellerOrder?.id, sellerOrder?.status]);

  if (!isOpen || !sellerOrder) return null;

  const isPaymentFailed = sellerOrder.status === 'payment_failed';
  const isClosed = sellerOrder.status === 'rejected' || sellerOrder.status === 'cancelled';
  const currentIdx = getPackageStepIndex(sellerOrder.status);
  const items = sellerOrder.items || [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl z-10 border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Truck size={18} className="text-indigo-600" />
                <span>Package Tracking</span>
              </h2>
              <OrderStatusBadge status={sellerOrder.status} size="sm" />
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 flex-wrap">
              <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                <Store size={13} className="text-indigo-500" />
                {sellerOrder.shopNameSnapshot}
              </span>
              <span className="font-mono">Ref: #{sellerOrder.sellerOrderNumber}</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            aria-label="Close tracking"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Package Items Preview */}
          {items.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Items in this Package ({items.length})
              </p>
              <div className="space-y-1.5">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1.5 font-medium truncate">
                      <Package size={12} className="text-slate-400 shrink-0" />
                      {item.productName}
                    </span>
                    <span className="font-semibold text-slate-900 shrink-0 ml-2">×{item.quantity}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Independent Package Stepper OR Closed Banner */}
          {isPaymentFailed ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3">
              <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <h4 className="font-bold text-rose-900">Payment Failed</h4>
                <p className="text-rose-600 mt-0.5">
                  Payment was not completed, so this package was not placed with the shopkeeper.
                </p>
              </div>
            </div>
          ) : isClosed ? (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3">
              <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <h4 className="font-bold text-rose-900">
                  {sellerOrder.status === 'rejected'
                    ? 'Package Rejected by Shopkeeper'
                    : 'Package Cancelled'}
                </h4>
                {sellerOrder.rejectionReason && (
                  <p className="text-rose-800 mt-1">
                    <strong>Reason:</strong> {sellerOrder.rejectionReason}
                  </p>
                )}
                <p className="text-rose-600 mt-0.5">
                  This package will not be dispatched. Any applicable refund will be processed for this package.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">
                Delivery Progress
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {PACKAGE_STEPS.map((step, index) => {
                  const isCompleted = index <= currentIdx;
                  const isCurrent = index === currentIdx;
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

          {/* Courier Shipments for this Package */}
          {shipments.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Courier Shipments ({shipments.length})
              </h3>
              {shipments.map((shp) => (
                <div key={shp.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {shp.trackingNumber}
                      </span>
                      <ShipmentStatusBadge status={shp.status} size="sm" />
                      <CourierBadge courierName={shp.courierName} serviceType={shp.serviceType} />
                    </div>
                    <Link
                      href={`/track/${encodeURIComponent(shp.trackingNumber)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      <span>Open Tracking Page</span>
                      <ExternalLink size={12} />
                    </Link>
                  </div>

                  <ShipmentTimeline
                    status={shp.status}
                    events={shp.events || []}
                    deliveryAttempts={shp.deliveryAttempts}
                    maxDeliveryAttempts={shp.maxDeliveryAttempts}
                    lastFailureReason={shp.lastFailureReason}
                    nextRetryAt={shp.nextRetryAt}
                    podImageUrl={shp.podImageUrl}
                    podReceiverName={shp.podReceiverName}
                    podCapturedAt={shp.podCapturedAt}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Package Activity Timeline */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Package Tracking History
            </h3>

            {loading ? (
              <p className="text-xs text-slate-400">Loading package tracking history...</p>
            ) : error ? (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            ) : history.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No tracking updates recorded yet.</p>
            ) : (
              <div className="relative pl-5 space-y-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
                {history.map((event) => {
                  const isOnlinePrePayment =
                    event.reason?.toLowerCase().includes('online payment') ||
                    history.some(
                      (h) =>
                        h.newStatus === 'pending_payment' || h.newStatus === 'payment_failed',
                    );
                  const label = event.previousStatus
                    ? `${getCustomerHistoryStatusLabel(event.previousStatus, isOnlinePrePayment)} → ${getCustomerHistoryStatusLabel(event.newStatus, isOnlinePrePayment)}`
                    : getCustomerHistoryStatusLabel(event.newStatus, isOnlinePrePayment);

                  return (
                    <div key={event.id} className="relative">
                      <div className="absolute -left-5 top-1.5 h-3 w-3 rounded-full bg-white border-2 border-indigo-500" />
                      <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-900">{label}</span>
                            {event.sellerOrderId && (
                              <span className="text-[10px] font-medium bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100">
                                Package update
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Clock size={11} />
                            {formatOrderDate(event.createdAt)}
                          </span>
                        </div>
                        {event.reason && (
                          <p className="text-xs text-slate-600 mt-1">{event.reason}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

export default OrderPackageTrackingModal;
