'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Package,
  Store,
  ChevronRight,
  XCircle,
  RotateCcw,
  FileDown,
  Truck,
} from 'lucide-react';
import type { Order } from '../types/order.types';
import { OrderStatusBadge, PaymentStatusBadge, PaymentMethodBadge } from './OrderStatusBadge';
import {
  formatPaise,
  formatOrderDate,
  isOrderCancellable,
  getOrderExpectedDeliverySummary,
} from '../utils/order.utils';
import Button from '@/components/ui/Button';

interface OrderCardProps {
  order: Order;
  onCancelClick?: (orderId: string, orderNumber: string) => void;
  onReorderClick?: (orderId: string) => void;
  isReordering?: boolean;
  onDownloadInvoice?: (orderId: string, orderNumber: string) => void;
  isDownloadingInvoice?: boolean;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  onCancelClick,
  onReorderClick,
  isReordering = false,
  onDownloadInvoice,
  isDownloadingInvoice = false,
}) => {
  const sellerOrders = order.sellerOrders || [];

  // Gather preview items across all packages
  const allItems = sellerOrders.flatMap((so) => so.items || []);
  const totalItemCount = allItems.reduce((acc, it) => acc + (it.quantity || 1), 0);
  const previewItems = allItems.slice(0, 4);
  const remainingItemsCount = totalItemCount - previewItems.length;

  // Distinct shop names
  const shopNames = Array.from(new Set(sellerOrders.map((s) => s.shopNameSnapshot).filter(Boolean)));
  const canCancel = isOrderCancellable(order.status);
  const isPaymentFailed = order.status === 'payment_failed' || order.paymentStatus === 'failed';
  const canDownloadInvoice = !isPaymentFailed;
  const deliverySummary = getOrderExpectedDeliverySummary(order);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col">
      {/* Order Header */}
      <div className="bg-slate-50/80 px-4 sm:px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
              Order Placed
            </span>
            <span className="text-xs font-semibold text-slate-800">
              {formatOrderDate(order.createdAt)}
            </span>
          </div>

          <div className="hidden sm:block h-6 w-px bg-slate-200" />

          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
              Order Number
            </span>
            <span className="text-xs font-mono font-bold text-slate-900">
              #{order.orderNumber}
            </span>
          </div>
        </div>

        {/* Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <OrderStatusBadge status={order.status} size="sm" />
          <PaymentStatusBadge
            status={order.paymentStatus}
            paymentMethod={order.paymentMethod}
            size="sm"
          />
          <PaymentMethodBadge method={order.paymentMethod} size="sm" />
        </div>
      </div>

      {/* Card Content Body */}
      <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between gap-4">
        {/* Package info & ETA */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          {shopNames.length > 0 && (
            <div className="flex items-center gap-2 text-slate-600 min-w-0">
              <Store size={14} className="text-slate-400 shrink-0" />
              <span className="font-medium shrink-0">
                {sellerOrders.length} {sellerOrders.length === 1 ? 'Package' : 'Packages'} from:
              </span>
              <span className="font-semibold text-slate-800 line-clamp-1">
                {shopNames.join(', ')}
              </span>
            </div>
          )}

          {!isPaymentFailed && order.status !== 'cancelled' && (
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                deliverySummary.tone === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : deliverySummary.tone === 'amber'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <Truck size={12} className="shrink-0" />
              <span>
                {deliverySummary.label}: {deliverySummary.value}
              </span>
            </div>
          )}
        </div>

        {/* Preview Thumbnails and items preview */}
        <div className="flex items-center gap-3 py-1 overflow-x-auto">
          {previewItems.map((item, idx) => (
            <div
              key={`${item.id}-${idx}`}
              className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden relative shrink-0 flex items-center justify-center group"
              title={`${item.productName} (x${item.quantity})`}
            >
              {item.productImageUrl ? (
                <Image
                  src={item.productImageUrl}
                  alt={item.productName}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <Package size={22} className="text-slate-400" />
              )}
              {item.quantity > 1 && (
                <span className="absolute bottom-1 right-1 bg-slate-900/80 text-white text-[10px] font-bold px-1.5 py-0.2 rounded">
                  x{item.quantity}
                </span>
              )}
            </div>
          ))}

          {remainingItemsCount > 0 && (
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex items-center justify-center shrink-0 text-slate-500 font-semibold text-xs">
              +{remainingItemsCount} more
            </div>
          )}

          {allItems.length === 0 && (
            <div className="text-xs text-slate-400 italic">No package item preview available</div>
          )}
        </div>
      </div>

      {/* Card Footer: Total & Actions */}
      <div className="bg-slate-50/40 px-4 sm:px-6 py-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] text-slate-500 block">Total Amount ({totalItemCount} {totalItemCount === 1 ? 'item' : 'items'})</span>
          <span className="text-base sm:text-lg font-bold text-slate-900">
            {formatPaise(order.grandTotal)}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {allItems.length > 0 && onReorderClick && (
            <Button
              size="sm"
              variant="outline"
              loading={isReordering}
              onClick={() => onReorderClick(order.orderId)}
              icon={<RotateCcw size={13} />}
            >
              Reorder
            </Button>
          )}

          {canDownloadInvoice && onDownloadInvoice && (
            <Button
              size="sm"
              variant="outline"
              loading={isDownloadingInvoice}
              onClick={() => onDownloadInvoice(order.orderId, order.orderNumber)}
              icon={<FileDown size={13} />}
            >
              Invoice
            </Button>
          )}

          {canCancel && onCancelClick && (
            <Button
              size="sm"
              variant="outline"
              className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
              onClick={() => onCancelClick(order.orderId, order.orderNumber)}
              icon={<XCircle size={14} />}
            >
              Cancel Order
            </Button>
          )}

          <Link href={`/orders/${order.orderId}`}>
            <Button
              size="sm"
              variant="secondary"
              icon={<ChevronRight size={14} />}
              iconPosition="right"
            >
              View Details
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderCard;
