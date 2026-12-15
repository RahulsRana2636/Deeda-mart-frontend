'use client';

import React from 'react';
import {
  Clock,
  CheckCircle2,
  Package,
  Truck,
  CheckCheck,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import type { OrderStatus, OrderStatusHistoryItem } from '../types/order.types';
import { OrderStatusBadge } from './OrderStatusBadge';
import { formatOrderDate, getOrderStatusLabel } from '../utils/order.utils';

interface OrderTimelineProps {
  currentStatus: OrderStatus | string;
  statusHistory?: OrderStatusHistoryItem[];
  className?: string;
}

interface StepItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
}

const LIFECYCLE_STEPS: StepItem[] = [
  { id: 'pending_payment', label: 'Order Created', icon: Clock },
  { id: 'placed', label: 'Order Placed', icon: CheckCircle2 },
  { id: 'processing', label: 'Processing', icon: Package },
  { id: 'shipped', label: 'Shipped', icon: Truck },
  { id: 'delivered', label: 'Delivered', icon: CheckCheck },
];

function getStepIndex(status: string): number {
  switch (status) {
    case 'pending_payment':
    case 'pending':
      return 0;
    case 'placed':
    case 'accepted':
      return 1;
    case 'processing':
    case 'packed':
    case 'ready_for_pickup':
      return 2;
    case 'partially_shipped':
    case 'shipped':
      return 3;
    case 'partially_delivered':
    case 'delivered':
      return 4;
    default:
      return 0;
  }
}

function getTimelineStatusLabel(status: string, isOnlinePrePayment: boolean): string {
  if (status === 'pending' && isOnlinePrePayment) {
    return 'Awaiting Payment';
  }
  return getOrderStatusLabel(status);
}

export const OrderTimeline: React.FC<OrderTimelineProps> = ({
  currentStatus,
  statusHistory = [],
  className = '',
}) => {
  const isCancelled =
    currentStatus === 'cancelled' || currentStatus === 'partially_cancelled';
  const isReturned =
    currentStatus === 'returned' || currentStatus === 'partially_returned';
  const isPaymentFailed = currentStatus === 'payment_failed';
  const currentStep = getStepIndex(currentStatus);

  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs ${className}`}>
      <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center justify-between">
        <span>Order Tracking & History</span>
        <OrderStatusBadge status={currentStatus} />
      </h3>

      {/* Progress Milestone Bar */}
      {isPaymentFailed ? (
        <div className="mb-8 rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3">
          <XCircle className="h-6 w-6 text-rose-600 shrink-0" />
          <div>
            <h4 className="text-sm font-semibold text-rose-900">Payment Failed</h4>
            <p className="text-xs text-rose-700 mt-0.5">
              Payment was not completed for this order, so it was not placed and reserved stock has been released.
            </p>
          </div>
        </div>
      ) : isReturned ? (
        <div className="mb-8 rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3">
          <RotateCcw className="h-6 w-6 text-amber-600 shrink-0" />
          <div>
            <h4 className="text-sm font-semibold text-amber-900">
              {currentStatus === 'returned' ? 'Order Returned & Refunded' : 'Order Partially Returned'}
            </h4>
            <p className="text-xs text-amber-800 mt-0.5">
              {currentStatus === 'returned'
                ? 'Items in this order have been returned and refunded.'
                : 'One or more items in this order have been returned or refunded.'}
            </p>
          </div>
        </div>
      ) : isCancelled ? (
        <div className="mb-8 rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3">
          <XCircle className="h-6 w-6 text-rose-600 shrink-0" />
          <div>
            <h4 className="text-sm font-semibold text-rose-900">
              {currentStatus === 'cancelled' ? 'Order Cancelled' : 'Order Partially Cancelled'}
            </h4>
            <p className="text-xs text-rose-700 mt-0.5">
              This order has been cancelled and any reserved items have been returned to stock.
            </p>
          </div>
        </div>
      ) : (
        <div className="mb-8">
          <div className="relative">
            {/* Background connecting bar */}
            <div className="absolute top-4 left-6 right-6 h-0.5 bg-slate-200 -z-0 hidden sm:block" />
            {/* Active connecting bar */}
            <div
              className="absolute top-4 left-6 h-0.5 bg-indigo-600 -z-0 transition-all duration-500 hidden sm:block"
              style={{
                width: `${(currentStep / (LIFECYCLE_STEPS.length - 1)) * 100}%`,
                maxWidth: 'calc(100% - 3rem)',
              }}
            />

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 relative z-10">
              {LIFECYCLE_STEPS.map((step, idx) => {
                const isCompleted = idx < currentStep;
                const isCurrent = idx === currentStep;
                const IconComponent = step.icon;

                let circleClass = 'bg-slate-100 text-slate-400 border-slate-200';
                if (isCompleted) {
                  circleClass = 'bg-indigo-600 text-white border-indigo-600';
                } else if (isCurrent) {
                  circleClass = 'bg-white text-indigo-600 border-2 border-indigo-600 ring-4 ring-indigo-50';
                }

                return (
                  <div key={step.id} className="flex flex-col items-center text-center">
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${circleClass}`}
                    >
                      <IconComponent size={14} className="shrink-0" />
                    </div>
                    <span
                      className={`text-xs mt-2 font-medium ${
                        isCurrent
                          ? 'text-indigo-600 font-semibold'
                          : isCompleted
                          ? 'text-slate-800'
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
        </div>
      )}

      {/* Chronological Status Events Log */}
      <div className="mt-6 border-t border-slate-100 pt-5">
        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
          Status Activity Log
        </h4>

        {statusHistory.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No historical status records available.</p>
        ) : (
          <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {statusHistory.map((item, idx) => {
              const isLatest = idx === 0;
              const isOnlinePrePayment =
                item.reason?.toLowerCase().includes('online payment') ||
                statusHistory.some(
                  (h) => h.newStatus === 'pending_payment' || h.newStatus === 'payment_failed',
                );
              return (
                <div key={item.id} className="relative group">
                  {/* Timeline Node Dot */}
                  <div
                    className={`absolute -left-6 top-1.5 h-2.5 w-2.5 rounded-full border-2 bg-white transition-all ${
                      isLatest
                        ? 'border-indigo-600 ring-3 ring-indigo-100'
                        : 'border-slate-300'
                    }`}
                  />

                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-800">
                        {item.previousStatus ? (
                          <>
                            <span>{getTimelineStatusLabel(item.previousStatus, isOnlinePrePayment)}</span>
                            {' → '}
                            <span className="text-indigo-600">
                              {getTimelineStatusLabel(item.newStatus, isOnlinePrePayment)}
                            </span>
                          </>
                        ) : (
                          <span>{getTimelineStatusLabel(item.newStatus, isOnlinePrePayment)}</span>
                        )}
                      </span>

                      {item.sellerOrderId && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          Package update
                        </span>
                      )}
                    </div>

                    <time className="text-[11px] text-slate-400 shrink-0">
                      {formatOrderDate(item.createdAt)}
                    </time>
                  </div>

                  {item.reason && (
                    <p className="text-xs text-slate-600 mt-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100/80 leading-relaxed">
                      {item.reason}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderTimeline;
