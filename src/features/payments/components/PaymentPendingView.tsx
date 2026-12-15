"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { useCartStore } from "@/features/cart/store/useCartStore";
import { useOrderStore } from "@/features/orders/store/useOrderStore";
import { orderApi } from "@/features/orders/services/orderApi";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  PaymentMethodBadge,
} from "@/features/orders/components/OrderStatusBadge";
import { formatPaise, getPaymentMethodLabel } from "@/features/orders/utils/order.utils";
import { paymentApi } from "../services/paymentApi";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";

interface PaymentPendingViewProps {
  orderId: string;
  reason?: string;
  awaitingFailureWebhook?: boolean;
}

export const PaymentPendingView: React.FC<PaymentPendingViewProps> = ({
  orderId,
  reason,
  awaitingFailureWebhook = false,
}) => {
  const router = useRouter();
  const { currentOrder, loading, error, fetchOrderById } = useOrderStore();
  const initialSeconds = awaitingFailureWebhook ? 5 : 30;
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isFinalizingTimeout, setIsFinalizingTimeout] = useState(false);
  const timeoutTriggeredRef = useRef(false);
  const checkingRef = useRef(false);
  const redirectingRef = useRef(false);

  const handleResolvedStatus = useCallback(
    (orderStatus: string, paymentStatus: string): boolean => {
      if (redirectingRef.current) return true;

      if (paymentStatus === "paid" && orderStatus !== "payment_failed") {
        redirectingRef.current = true;
        void useCartStore.getState().fetchCart();
        void fetchOrderById(orderId);
        router.replace(`/payment/success?orderId=${orderId}`);
        return true;
      }

      if (paymentStatus === "refunded") {
        redirectingRef.current = true;
        router.replace(`/payment/failure?orderId=${orderId}&reason=refunded`);
        return true;
      }

      if (paymentStatus === "failed" || orderStatus === "payment_failed") {
        redirectingRef.current = true;
        const reasonQuery = reason ? `&reason=${encodeURIComponent(reason)}` : "";
        router.replace(`/payment/failure?orderId=${orderId}${reasonQuery}`);
        return true;
      }

      return false;
    },
    [orderId, fetchOrderById, router, reason],
  );

  const checkStatus = useCallback(
    async (lightweight = false) => {
      if (!orderId || checkingRef.current || redirectingRef.current) return;
      checkingRef.current = true;
      if (!lightweight) {
        setIsRefreshing(true);
      }

      try {
        if (lightweight) {
          const summary = await orderApi.getOrderStatus(orderId);
          handleResolvedStatus(summary.status, summary.paymentStatus);
        } else {
          const order = await fetchOrderById(orderId);
          handleResolvedStatus(order.status, order.paymentStatus);
        }
      } finally {
        checkingRef.current = false;
        if (!lightweight) {
          setIsRefreshing(false);
        }
      }
    },
    [orderId, fetchOrderById, handleResolvedStatus],
  );

  useEffect(() => {
    if (!orderId) return;
    router.prefetch(`/payment/success?orderId=${orderId}`);
    void checkStatus(false);
  }, [orderId, router, checkStatus]);

  useEffect(() => {
    if (currentOrder?.orderId === orderId) {
      handleResolvedStatus(currentOrder.status, currentOrder.paymentStatus);
    }
  }, [orderId, currentOrder, handleResolvedStatus]);

  // Adaptive fast webhook-only settlement polling (350ms burst for first 8s, 1000ms thereafter)
  const isFastPollingPhase = secondsLeft > initialSeconds - 8;
  useEffect(() => {
    if (!orderId || !currentOrder || currentOrder.status !== "pending_payment") {
      return;
    }

    const pollIntervalMs = isFastPollingPhase ? 350 : 1000;
    const timer = setInterval(() => {
      void checkStatus(true);
    }, pollIntervalMs);

    return () => clearInterval(timer);
  }, [orderId, currentOrder?.status, isFastPollingPhase, checkStatus]);

  // Countdown window; automatically fail transaction when webhook is disconnected or not received
  useEffect(() => {
    if (!orderId || !currentOrder || currentOrder.status !== "pending_payment") {
      return;
    }

    if (secondsLeft <= 0) {
      if (timeoutTriggeredRef.current) return;
      timeoutTriggeredRef.current = true;
      setIsFinalizingTimeout(true);

      const handleTimeout = async () => {
        try {
          const timeoutRes = await paymentApi.timeoutPayment({
            orderId,
            failureCode: awaitingFailureWebhook ? "GATEWAY_FAILED_NO_WEBHOOK" : "WEBHOOK_TIMEOUT",
            failureMessage: awaitingFailureWebhook
              ? reason || "Your payment could not be completed by your bank or card issuer."
              : "Payment confirmation timed out before we received final approval from your bank.",
          });

          try {
            await fetchOrderById(orderId);
          } catch {
            // Non-fatal
          }

          if (timeoutRes.paymentStatus === "paid" && timeoutRes.orderStatus === "placed") {
            router.replace(`/payment/success?orderId=${orderId}`);
            return;
          }

          if (timeoutRes.paymentStatus === "refunded") {
            const refundParam = timeoutRes.refundId
              ? `&refundId=${encodeURIComponent(timeoutRes.refundId)}`
              : "";
            router.replace(`/payment/failure?orderId=${orderId}&reason=refunded${refundParam}`);
            return;
          }

          if (timeoutRes.refundRequired) {
            router.replace(`/payment/failure?orderId=${orderId}&reason=refund_required`);
            return;
          }
        } catch {
          // Fall through to failure page if API failed transiently
        } finally {
          setIsFinalizingTimeout(false);
        }

        const failureReason =
          awaitingFailureWebhook && reason ? reason : "webhook_timeout";
        router.replace(
          `/payment/failure?orderId=${orderId}&reason=${encodeURIComponent(failureReason)}`,
        );
      };

      void handleTimeout();
      return;
    }

    const countdown = setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearTimeout(countdown);
  }, [
    orderId,
    currentOrder?.status,
    secondsLeft,
    awaitingFailureWebhook,
    reason,
    fetchOrderById,
    router,
  ]);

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

  return (
    <div className="max-w-2xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      {/* Pending Hero Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-amber-50 text-amber-600 border border-amber-200 mb-4 shadow-sm animate-pulse">
          <Clock size={40} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Payment Awaiting Confirmation
        </h1>
        <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
          {reason === "dismissed"
            ? "The payment checkout was closed before completion. Your order is preserved and ready whenever you want to pay."
            : "We are awaiting final confirmation from the payment gateway or bank. Your order has been registered."}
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

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="flex justify-between items-center py-2 border-b border-slate-100 text-sm">
            <span className="text-slate-500">Total Payable</span>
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

          <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-4 text-xs text-amber-900 leading-relaxed space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">Verifying Your Payment</p>
              <span className="font-mono font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                {isFinalizingTimeout ? "Finalizing..." : `${secondsLeft}s remaining`}
              </span>
            </div>
            <p className="text-amber-800">
              We are waiting for final confirmation from your bank or payment provider before placing your order.
            </p>
            <p className="text-amber-800">
              Please do not close or refresh this page. If confirmation is not received within {initialSeconds} seconds, this order will be marked as failed and any deducted amount will be automatically refunded.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="bg-slate-50/80 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Button
            size="md"
            variant="outline"
            loading={isRefreshing}
            onClick={() => void checkStatus(false)}
            icon={<RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />}
          >
            Refresh Status
          </Button>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Link href={`/orders/${currentOrder.orderId}`} className="flex-1 sm:flex-initial">
              <Button size="md" variant="ghost" className="w-full">
                View Order
              </Button>
            </Link>

            <Link href="/my-orders" className="flex-1 sm:flex-initial">
              <Button size="md" variant="ghost" className="w-full">
                My Orders
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPendingView;
