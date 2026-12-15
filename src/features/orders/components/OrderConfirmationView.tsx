'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  CheckCircle,
  Package,
  MapPin,
  Clock,
  ArrowRight,
  ExternalLink,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useOrderStore } from '../store/useOrderStore';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  PaymentMethodBadge,
} from './OrderStatusBadge';
import { formatPaise, formatOrderDate, getPaymentMethodLabel } from '../utils/order.utils';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

interface OrderConfirmationViewProps {
  orderId?: string;
}

export const OrderConfirmationView: React.FC<OrderConfirmationViewProps> = ({
  orderId: propOrderId,
}) => {
  const router = useRouter();
  const params = useParams();
  const rawOrderId = propOrderId || (params?.orderId as string);

  const { currentOrder, loading, error, fetchOrderById } = useOrderStore();

  useEffect(() => {
    if (rawOrderId && (!currentOrder || currentOrder.orderId !== rawOrderId)) {
      void fetchOrderById(rawOrderId);
    }
  }, [rawOrderId, currentOrder, fetchOrderById]);

  if (loading && !currentOrder) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4 space-y-6">
        <div className="text-center space-y-3">
          <Skeleton className="h-16 w-16 rounded-full mx-auto" />
          <Skeleton className="h-8 w-64 mx-auto" />
          <Skeleton className="h-4 w-96 mx-auto" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error && !currentOrder) {
    return (
      <div className="max-w-md mx-auto my-16 text-center px-4">
        <EmptyState
          icon={ShieldAlert}
          title="Order Confirmation Unavailable"
          description={error || "We couldn't retrieve confirmation details for this order."}
          actionLabel="View My Orders"
          onAction={() => router.push('/my-orders')}
        />
      </div>
    );
  }

  if (!currentOrder) {
    return null;
  }

  const address = currentOrder.shippingAddressSnapshot;
  const sellerOrders = currentOrder.sellerOrders || [];
  const allItems = sellerOrders.flatMap((so) => so.items || []);
  const isPaymentFailed =
    currentOrder.status === 'payment_failed' || currentOrder.paymentStatus === 'failed';
  const isCod = currentOrder.paymentMethod?.toLowerCase() === 'cod';

  return (
    <div className="max-w-3xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      {/* Hero Header */}
      <div className="text-center mb-8">
        {isPaymentFailed ? (
          <>
            <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-rose-50 text-rose-600 border border-rose-200 mb-4 shadow-sm">
              <XCircle size={40} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Payment Failed
            </h1>
            <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
              This order could not be placed because online payment failed or was not completed.
            </p>
          </>
        ) : (
          <>
            <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 mb-4 shadow-sm animate-bounce-short">
              <CheckCircle size={40} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Order Placed Successfully!
            </h1>
            <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
              Thank you for shopping with Deeda-Mart. We have received your order and notified the sellers.
            </p>
          </>
        )}
      </div>

      {/* Main Confirmation Box */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Order Meta Header */}
        <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
              Order Number
            </span>
            <span className="text-sm font-mono font-bold text-slate-900">
              #{currentOrder.orderNumber}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <OrderStatusBadge status={currentOrder.status} size="sm" />
            <PaymentStatusBadge
              status={currentOrder.paymentStatus}
              paymentMethod={currentOrder.paymentMethod}
              size="sm"
            />
            <PaymentMethodBadge method={currentOrder.paymentMethod} size="sm" />
          </div>
        </div>

        {/* Payment notice banner */}
        {currentOrder.paymentStatus === 'paid' ? (
          <div className="px-6 py-4 bg-emerald-50/60 border-b border-emerald-100 flex items-start gap-3">
            <CheckCircle size={18} className="text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-800 leading-relaxed">
              <span className="font-semibold block text-emerald-900">
                Payment Received ({getPaymentMethodLabel(currentOrder.paymentMethod)})
              </span>
              Your online payment has been received and confirmed.
            </div>
          </div>
        ) : isPaymentFailed ? (
          <div className="px-6 py-4 bg-rose-50/60 border-b border-rose-100 flex items-start gap-3">
            <ShieldAlert size={18} className="text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-800 leading-relaxed">
              <span className="font-semibold block text-rose-900">
                Payment Failed ({getPaymentMethodLabel(currentOrder.paymentMethod)})
              </span>
              Because online payment was not completed, this order was not placed.
            </div>
          </div>
        ) : isCod ? (
          <div className="px-6 py-4 bg-amber-50/60 border-b border-amber-100 flex items-start gap-3">
            <Clock size={18} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-800 leading-relaxed">
              <span className="font-semibold block text-amber-900">
                Cash on Delivery (COD)
              </span>
              Please keep the payable amount ready when your order arrives at your doorstep.
            </div>
          </div>
        ) : (
          <div className="px-6 py-4 bg-amber-50/60 border-b border-amber-100 flex items-start gap-3">
            <Clock size={18} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-800 leading-relaxed">
              <span className="font-semibold block text-amber-900">
                Awaiting Payment Confirmation ({getPaymentMethodLabel(currentOrder.paymentMethod)})
              </span>
              We are waiting for final confirmation of your online payment.
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 space-y-6">
          {/* Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <div>
              <span className="text-slate-400 block mb-0.5">Placed On</span>
              <span className="font-semibold text-slate-800">
                {formatOrderDate(currentOrder.createdAt)}
              </span>
            </div>

            <div>
              <span className="text-slate-400 block mb-0.5">Total Amount</span>
              <span className="font-bold text-slate-900 text-sm">
                {formatPaise(currentOrder.grandTotal)}
              </span>
              {(currentOrder.promotionDiscountTotal ?? 0) > 0 && (
                <span className="block text-[11px] font-semibold text-rose-600 mt-0.5">
                  Promotions Saved: -{formatPaise(currentOrder.promotionDiscountTotal ?? 0)}
                </span>
              )}
              {(currentOrder.couponDiscountTotal ?? 0) > 0 && currentOrder.couponCodeSnapshot && (
                <span className="block text-[11px] font-semibold text-emerald-700 mt-0.5">
                  Coupon {currentOrder.couponCodeSnapshot}: -{formatPaise(currentOrder.couponDiscountTotal ?? 0)}
                </span>
              )}
              {(currentOrder.loyaltyDiscountTotal ?? 0) > 0 && (
                <span className="block text-[11px] font-semibold text-amber-700 mt-0.5">
                  Loyalty Points ({currentOrder.loyaltyPointsRedeemed ?? 0} pts): -{formatPaise(currentOrder.loyaltyDiscountTotal ?? 0)}
                </span>
              )}
            </div>

            <div>
              <span className="text-slate-400 block mb-0.5">Packages</span>
              <span className="font-semibold text-slate-800">
                {sellerOrders.length} {sellerOrders.length === 1 ? 'Package' : 'Packages'} ({allItems.length} {allItems.length === 1 ? 'item' : 'items'})
              </span>
            </div>
          </div>

          {/* Delivery Address Snapshot Preview */}
          {address && (
            <div className="flex items-start gap-3 pt-2">
              <MapPin size={18} className="text-indigo-600 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 leading-relaxed">
                <span className="font-semibold text-slate-900 block text-sm mb-0.5">
                  Delivering to: {address.recipientName}
                </span>
                <p>
                  {address.houseBuilding}
                  {address.street ? `, ${address.street}` : ''}
                </p>
                <p>
                  {address.city}, {address.state} - {address.postalCode}
                </p>
                <p className="text-slate-500 mt-1">Phone: {address.phone}</p>
              </div>
            </div>
          )}

          {/* Packages breakdown preview */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Included Packages ({sellerOrders.length})
            </h3>
            <div className="space-y-2">
              {sellerOrders.map((so) => (
                <div
                  key={so.id}
                  className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Package size={14} className="text-slate-400" />
                    <span className="font-semibold text-slate-800">
                      {so.shopNameSnapshot}
                    </span>
                    <span className="text-slate-400">({so.items?.length || 0} items)</span>
                  </div>
                  <span className="font-bold text-slate-900">{formatPaise(so.totalAmount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="bg-slate-50/80 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Link href={`/orders/${currentOrder.orderId}`} className="w-full sm:w-auto">
            <Button
              size="md"
              variant="primary"
              className="w-full sm:w-auto"
              icon={<ExternalLink size={15} />}
              iconPosition="right"
            >
              View Order Details & Tracking
            </Button>
          </Link>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Link href="/my-orders" className="flex-1 sm:flex-initial">
              <Button size="md" variant="outline" className="w-full">
                My Orders
              </Button>
            </Link>

            <Link href="/" className="flex-1 sm:flex-initial">
              <Button
                size="md"
                variant="ghost"
                className="w-full"
                icon={<ArrowRight size={14} />}
                iconPosition="right"
              >
                Shop More
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationView;
