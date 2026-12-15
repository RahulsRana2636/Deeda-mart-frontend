"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  XCircle,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { useOrderStore } from "@/features/orders/store/useOrderStore";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  PaymentMethodBadge,
} from "@/features/orders/components/OrderStatusBadge";
import { formatPaise, getPaymentMethodLabel } from "@/features/orders/utils/order.utils";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";

interface PaymentFailureViewProps {
  orderId: string;
  reason?: string;
  refundId?: string;
}

export const PaymentFailureView: React.FC<PaymentFailureViewProps> = ({
  orderId,
  reason,
  refundId,
}) => {
  const router = useRouter();
  const { currentOrder, loading, error, fetchOrderById } = useOrderStore();

  useEffect(() => {
    if (orderId) {
      void fetchOrderById(orderId);
    }
  }, [orderId, fetchOrderById]);

  if (loading && !currentOrder) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 space-y-6">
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
          title="Order Not Found"
          description={error || "We could not locate this order."}
          actionLabel="View My Orders"
          onAction={() => router.push("/my-orders")}
        />
      </div>
    );
  }

  if (!currentOrder) {
    return null;
  }

  const isRefunded =
    currentOrder.paymentStatus === "refunded" || reason === "refunded";
  const isRefundRequired =
    reason === "refund_required" ||
    (currentOrder.status === "payment_failed" && currentOrder.paymentStatus === "paid");

  const failureTitle = isRefunded
    ? "Order Failed — Refund Initiated"
    : "Payment Failed";

  const failureDescription = isRefunded
    ? "Your payment could not be confirmed in time, so this order was not placed. An automatic refund has been initiated to your original payment method."
    : isRefundRequired
      ? "Your payment was received, but automatic refund could not be completed right away. Our support team will process your refund shortly."
      : reason === "dismissed"
        ? "The payment window was closed before completing payment, so this order was not placed."
        : reason === "webhook_timeout"
          ? "We could not receive confirmation from your bank or payment provider in time, so this order was marked as failed and no amount was charged."
          : reason ||
            "The transaction was declined by your bank or card issuer. This order was not placed.";

  return (
    <div className="max-w-2xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      {/* Failure Hero Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-rose-50 text-rose-600 border border-rose-200 mb-4 shadow-sm">
          <XCircle size={40} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {failureTitle}
        </h1>
        <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
          {failureDescription}
        </p>
      </div>

      {/* Main Container */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Meta Header */}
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

        {/* Failure Details */}
        <div className="p-6 space-y-4">
          <div className="flex justify-between items-center py-2 border-b border-slate-100 text-sm">
            <span className="text-slate-500">Order Amount</span>
            <span className="font-bold text-slate-900">
              {formatPaise(currentOrder.grandTotal)}
            </span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-slate-100 text-sm">
            <span className="text-slate-500">Payment Method</span>
            <span className="font-semibold text-slate-900">
              {getPaymentMethodLabel(currentOrder.paymentMethod)}
            </span>
          </div>

          {isRefunded ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 leading-relaxed">
              <p className="font-semibold mb-1">
                Automatic Refund Initiated
                {refundId ? ` (Ref: ${refundId})` : ""}
              </p>
              <ul className="list-disc list-inside space-y-1 text-amber-800">
                <li>Because payment confirmation did not finish in time, this order was not placed.</li>
                <li>We have automatically initiated a full refund to your original payment method.</li>
                <li>Banks typically credit refunds within 3–5 business days.</li>
              </ul>
            </div>
          ) : isRefundRequired ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 leading-relaxed">
              <p className="font-semibold mb-1">Refund Reconciliation Pending</p>
              <ul className="list-disc list-inside space-y-1 text-amber-800">
                <li>Your payment was received, but an automatic refund could not be completed immediately.</li>
                <li>Please contact support with Order #{currentOrder.orderNumber} for priority refund processing.</li>
              </ul>
            </div>
          ) : (
            <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-4 text-xs text-rose-900 leading-relaxed">
              <p className="font-semibold mb-1">
                Order was not placed
              </p>
              <ul className="list-disc list-inside space-y-1 text-rose-800">
                <li>No amount was charged for this order, so it remains failed and was not sent to sellers.</li>
                <li>Please place a new order to try paying again with another card, UPI ID, or Cash on Delivery.</li>
              </ul>
            </div>
          )}
        </div>

        {/* Actions (No Retry button per policy) */}
        <div className="bg-slate-50/80 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Link href={`/orders/${currentOrder.orderId}`} className="w-full sm:w-auto">
            <Button size="md" variant="primary" className="w-full sm:w-auto">
              View Order Details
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

export default PaymentFailureView;
