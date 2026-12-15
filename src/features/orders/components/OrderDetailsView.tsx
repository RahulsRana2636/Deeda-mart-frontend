'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  MapPin,
  CreditCard,
  Receipt,
  AlertCircle,
  XCircle,
  ShieldCheck,
  RefreshCw,
  RotateCcw,
  FileDown,
  Truck,
  Wallet,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useOrderStore } from '../store/useOrderStore';
import { useCartStore } from '@/features/cart/store/useCartStore';
import { orderApi } from '../services/orderApi';
import { OrderStatusBadge, PaymentStatusBadge, PaymentMethodBadge } from './OrderStatusBadge';
import OrderItemsTable from './OrderItemsTable';
import OrderPackageTrackingModal from './OrderPackageTrackingModal';
import OrderCancelDialog from './OrderCancelDialog';
import ReorderResultModal from './ReorderResultModal';
import {
  RequestReturnModal,
  RequestRefundModal,
  RaiseDisputeModal,
} from '@/features/post-purchase/components/CustomerPostPurchaseModals';
import { ProductReviewModal } from '@/features/reviews/components/ProductReviewModal';
import { ShopReviewModal } from '@/features/reviews/components/ShopReviewModal';
import { useReviewStore } from '@/features/reviews/store/useReviewStore';
import type { ProductReview, ShopReview } from '@/features/reviews/types/review.types';
import type { OrderItem, SellerOrder, ReorderOrderResult } from '../types/order.types';
import {
  formatPaise,
  formatOrderDate,
  isOrderCancellable,
  getPaymentMethodLabel,
  getOrderExpectedDeliverySummary,
} from '../utils/order.utils';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

interface OrderDetailsViewProps {
  orderId?: string;
}

export const OrderDetailsView: React.FC<OrderDetailsViewProps> = ({ orderId: propOrderId }) => {
  const router = useRouter();
  const params = useParams();
  const rawOrderId = propOrderId || (params?.orderId as string);

  const {
    currentOrder,
    loading,
    cancellingOrderId,
    reorderingOrderId,
    error,
    fetchOrderById,
    cancelOrder,
    reorderOrder,
  } = useOrderStore();

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [trackingPackage, setTrackingPackage] = useState<SellerOrder | null>(null);
  const [returnPackage, setReturnPackage] = useState<SellerOrder | null>(null);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
  const [reorderResultModal, setReorderResultModal] = useState<ReorderOrderResult | null>(null);
  const { myReviews, fetchMyReviews } = useReviewStore();
  const [productReviewTarget, setProductReviewTarget] = useState<{
    item: OrderItem;
    sellerOrder: SellerOrder;
    existingReview?: ProductReview | null;
  } | null>(null);
  const [shopReviewTarget, setShopReviewTarget] = useState<{
    sellerOrder: SellerOrder;
    existingReview?: ShopReview | null;
  } | null>(null);

  const loadOrderDetails = useCallback(async (id: string) => {
    try {
      await fetchOrderById(id);
    } catch {
      // Error is tracked in store
    }
  }, [fetchOrderById]);

  useEffect(() => {
    if (rawOrderId) {
      void loadOrderDetails(rawOrderId);
    }
  }, [rawOrderId, loadOrderDetails]);

  useEffect(() => {
    if (currentOrder?.sellerOrders?.some((so) => ['delivered', 'partially_returned', 'returned'].includes(so.status) || Boolean(so.deliveredAt))) {
      void fetchMyReviews().catch(() => {});
    }
  }, [currentOrder, fetchMyReviews]);

  const handleConfirmCancel = async (orderId: string, reason?: string) => {
    try {
      await cancelOrder(orderId, reason);
      toast.success('Order cancelled successfully. Reserved items have been released.');
      setIsCancelModalOpen(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to cancel order.';
      toast.error(message);
    }
  };

  const handleCancelPackage = async (pkg: SellerOrder) => {
    if (!currentOrder) return;
    const confirmed = window.confirm(`Cancel package #${pkg.sellerOrderNumber} (${pkg.shopNameSnapshot})?`);
    if (!confirmed) return;
    try {
      await orderApi.cancelSellerOrder(currentOrder.orderId, pkg.id, 'Customer cancelled package prior to shipment');
      toast.success(`Package #${pkg.sellerOrderNumber} cancelled.`);
      await loadOrderDetails(currentOrder.orderId);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel package.');
    }
  };

  const handleReorder = async () => {
    if (!currentOrder) return;
    try {
      const result = await reorderOrder(currentOrder.orderId);
      void useCartStore.getState().fetchCart();

      if (
        result.skippedItems.length > 0 ||
        result.adjustedItems.length > 0 ||
        result.totalAddedQuantity === 0
      ) {
        setReorderResultModal(result);
      } else {
        toast.success(`Added ${result.totalAddedQuantity} item(s) to your cart!`);
        router.push('/cart');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reorder items.';
      toast.error(message);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!currentOrder) return;
    setIsDownloadingInvoice(true);
    try {
      await orderApi.downloadInvoice(currentOrder.orderId, currentOrder.orderNumber);
      toast.success(`Downloaded invoice for #${currentOrder.orderNumber}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to download invoice.';
      toast.error(message);
    } finally {
      setIsDownloadingInvoice(false);
    }
  };

  // Loading skeleton state
  if (loading && !currentOrder) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-32" />
        </div>
        <div className="flex justify-between items-center pb-4 border-b border-slate-200">
          <div className="space-y-2">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
          <div className="lg:col-span-4 space-y-6">
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  // Not found or error state
  if (error && !currentOrder) {
    return (
      <div className="max-w-md mx-auto my-12 text-center">
        <EmptyState
          icon={AlertCircle}
          title="Order Not Found"
          description={error || "We couldn't retrieve the details for this order."}
          actionLabel="Back to My Orders"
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
  const isPaymentFailed =
    currentOrder.status === 'payment_failed' || currentOrder.paymentStatus === 'failed';
  const hasInTransitOrFulfilled = sellerOrders.some((so) =>
    ['shipped', 'delivered', 'returned'].includes(so.status),
  );
  const hasActiveCancellablePackage = sellerOrders.some((so) =>
    ['pending', 'placed', 'accepted', 'processing', 'packed', 'ready_for_pickup'].includes(so.status),
  );
  const canCancel =
    !isPaymentFailed &&
    !hasInTransitOrFulfilled &&
    (sellerOrders.length === 0
      ? isOrderCancellable(currentOrder.status)
      : hasActiveCancellablePackage);

  return (
    <div className="space-y-8">
      {/* Top Navigation & Actions Bar */}
      <div>
        <Link
          href="/my-orders"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors mb-4 group"
        >
          <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to My Orders</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Order #{currentOrder.orderNumber}
              </h1>
              {(isPaymentFailed ||
                currentOrder.status === 'pending_payment' ||
                currentOrder.status === 'cancelled' ||
                currentOrder.status === 'returned' ||
                currentOrder.status === 'partially_returned') && (
                <OrderStatusBadge status={currentOrder.status} size="md" />
              )}
              <PaymentStatusBadge
                status={currentOrder.paymentStatus}
                paymentMethod={currentOrder.paymentMethod}
                size="md"
              />
              <PaymentMethodBadge method={currentOrder.paymentMethod} size="md" />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Placed on {formatOrderDate(currentOrder.createdAt)}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {sellerOrders.some((so) => (so.items || []).length > 0) && (
              <Button
                size="sm"
                variant="outline"
                loading={reorderingOrderId === currentOrder.orderId}
                onClick={handleReorder}
                icon={<RotateCcw size={14} />}
              >
                Reorder
              </Button>
            )}

            {!isPaymentFailed && (
              <Button
                size="sm"
                variant="outline"
                loading={isDownloadingInvoice}
                onClick={handleDownloadInvoice}
                icon={<FileDown size={14} />}
              >
                Download Invoice
              </Button>
            )}

            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadOrderDetails(currentOrder.orderId)}
              icon={<RefreshCw size={14} />}
              title="Refresh order details"
            >
              Refresh
            </Button>

            {canCancel && (
              <Button
                size="sm"
                variant="outline"
                className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
                onClick={() => setIsCancelModalOpen(true)}
                icon={<XCircle size={14} />}
              >
                Cancel Order
              </Button>
            )}

            {(currentOrder.paymentStatus === 'paid' || currentOrder.paymentStatus === 'partially_refunded') &&
              (currentOrder.status === 'cancelled' || currentOrder.status === 'partially_cancelled') && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsRefundModalOpen(true)}
                  icon={<Wallet size={14} />}
                >
                  Request Refund
                </Button>
              )}

            {!isPaymentFailed && currentOrder.status !== 'pending_payment' && (
              <Button
                size="sm"
                variant="outline"
                className="text-amber-700 border-amber-200 hover:bg-amber-50"
                onClick={() => setIsDisputeModalOpen(true)}
                icon={<ShieldAlert size={14} />}
              >
                Raise Dispute
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (8 cols): Expected Delivery, Packages, & Order Timeline */}
        <div className="lg:col-span-8 space-y-6">
          {/* Expected Delivery Banner */}
          {(() => {
            const eta = getOrderExpectedDeliverySummary(currentOrder);
            const bannerClass =
              eta.tone === 'success'
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                : eta.tone === 'danger'
                  ? 'bg-rose-50/80 border-rose-200 text-rose-900'
                  : eta.tone === 'amber'
                    ? 'bg-amber-50/80 border-amber-200 text-amber-900'
                    : 'bg-indigo-50/70 border-indigo-200 text-indigo-900';

            return (
              <div className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${bannerClass}`}>
                <div className="flex items-center gap-3">
                  <Truck size={18} className="shrink-0" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
                      {eta.label}
                    </p>
                    <p className="text-sm font-bold">{eta.value}</p>
                  </div>
                </div>
                <span className="text-xs font-medium opacity-80 hidden sm:inline">
                  {sellerOrders.length} {sellerOrders.length === 1 ? 'package' : 'packages'}
                </span>
              </div>
            );
          })()}

          {/* Packages breakdown */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center justify-between">
              <span>Order Packages ({sellerOrders.length})</span>
            </h2>

            {sellerOrders.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400 italic">
                No package details available for this order.
              </div>
            ) : (
              (() => {
                const productReviewsByItemId: Record<string, ProductReview> = {};
                for (const pr of myReviews?.productReviews || []) {
                  productReviewsByItemId[pr.orderItemId] = pr;
                }
                const shopReviewsBySellerOrderId: Record<string, ShopReview> = {};
                for (const sr of myReviews?.shopReviews || []) {
                  shopReviewsBySellerOrderId[sr.sellerOrderId] = sr;
                }

                return sellerOrders.map((so) => (
                  <OrderItemsTable
                    key={so.id}
                    sellerOrder={so}
                    parentOrderStatus={currentOrder.status}
                    onTrackPackage={(pkg) => setTrackingPackage(pkg)}
                    onRequestReturn={(pkg) => setReturnPackage(pkg)}
                    onCancelPackage={sellerOrders.length > 1 ? handleCancelPackage : undefined}
                    existingShopReview={shopReviewsBySellerOrderId[so.id] || null}
                    existingProductReviewsByItemId={productReviewsByItemId}
                    onRateShop={(pkg, existing) =>
                      setShopReviewTarget({ sellerOrder: pkg, existingReview: existing })
                    }
                    onRateProduct={(item, pkg, existing) =>
                      setProductReviewTarget({
                        item,
                        sellerOrder: pkg,
                        existingReview: existing,
                      })
                    }
                  />
                ));
              })()
            )}
          </div>
        </div>

        {/* Right Column (4 cols): Shipping Address, Payment Status, Order Summary */}
        <div className="lg:col-span-4 space-y-6">
          {/* Shipping Address Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
              <MapPin size={16} className="text-indigo-600" />
              <span>Delivery Address</span>
            </h3>

            {address ? (
              <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
                <p className="font-semibold text-slate-900 text-sm">{address.recipientName}</p>
                <p>{address.houseBuilding}</p>
                {address.street && <p>{address.street}</p>}
                {(address.locality || address.landmark) && (
                  <p>
                    {[address.locality, address.landmark].filter(Boolean).join(', ')}
                  </p>
                )}
                <p>
                  {address.city}
                  {address.district ? `, ${address.district}` : ''}, {address.state} -{' '}
                  <span className="font-semibold text-slate-800">{address.postalCode}</span>
                </p>
                <p>{address.country}</p>
                <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-slate-700">
                  <span className="text-slate-400">Phone:</span>
                  <span className="font-medium">{address.phone}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Address details unavailable.</p>
            )}
          </div>

          {/* Payment Status Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
              <CreditCard size={16} className="text-indigo-600" />
              <span>Payment Details</span>
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Status</span>
                <PaymentStatusBadge
                  status={currentOrder.paymentStatus}
                  paymentMethod={currentOrder.paymentMethod}
                  size="sm"
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Method</span>
                <span className="font-semibold text-slate-800">
                  {getPaymentMethodLabel(currentOrder.paymentMethod)}
                </span>
              </div>

              {currentOrder.paymentDetails?.gatewayPaymentId && (
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-500">Payment Ref</span>
                  <span className="font-mono font-medium text-slate-700 truncate">
                    {currentOrder.paymentDetails.gatewayPaymentId}
                  </span>
                </div>
              )}

              {currentOrder.paymentDetails?.refundId && (
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-500">Refund Ref</span>
                  <span className="font-mono font-medium text-amber-800 truncate">
                    {currentOrder.paymentDetails.refundId}
                  </span>
                </div>
              )}

              {currentOrder.paymentDetails?.paidAt && (
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-500">Paid On</span>
                  <span className="font-medium text-slate-700">
                    {formatOrderDate(currentOrder.paymentDetails.paidAt)}
                  </span>
                </div>
              )}

              {currentOrder.paymentStatus === 'refunded' ? (
                <div className="rounded-lg bg-amber-50/80 border border-amber-200 p-3 text-[11px] text-amber-900 leading-relaxed">
                  <p className="font-semibold flex items-center gap-1.5 mb-0.5">
                    <ShieldCheck size={13} className="text-amber-600 shrink-0" />
                    Refund Initiated
                  </p>
                  Payment could not be confirmed in time, so an automatic refund has been initiated to your original payment method (3–5 business days).
                </div>
              ) : currentOrder.paymentStatus === 'paid' ? (
                <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/80 p-3 text-[11px] text-emerald-800 leading-relaxed">
                  <p className="font-semibold flex items-center gap-1.5 mb-0.5 text-emerald-900">
                    <ShieldCheck size={13} className="text-emerald-600 shrink-0" />
                    Payment Received
                  </p>
                  Your online payment has been received and confirmed.
                </div>
              ) : isPaymentFailed ? (
                <div className="rounded-lg bg-rose-50/80 border border-rose-200 p-3 text-[11px] text-rose-800 leading-relaxed">
                  <p className="font-semibold flex items-center gap-1.5 mb-0.5 text-rose-900">
                    <AlertCircle size={13} className="text-rose-600 shrink-0" />
                    Payment Failed
                  </p>
                  This order was not placed because online payment was not completed. Please place a new order to try again.
                </div>
              ) : currentOrder.paymentMethod?.toLowerCase() === 'cod' ? (
                <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-3 text-[11px] text-amber-900 leading-relaxed">
                  <p className="font-semibold flex items-center gap-1.5 mb-0.5">
                    <ShieldCheck size={13} className="text-amber-600 shrink-0" />
                    Cash on Delivery
                  </p>
                  Please keep the payable amount ready when your order is delivered.
                </div>
              ) : (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600 leading-relaxed">
                  <p className="font-semibold flex items-center gap-1.5 mb-0.5 text-slate-800">
                    <ShieldCheck size={13} className="text-slate-500 shrink-0" />
                    Awaiting Payment Confirmation
                  </p>
                  Waiting for final confirmation from your bank or payment provider.
                </div>
              )}
            </div>
          </div>

          {/* Order Price Summary Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Receipt size={16} className="text-indigo-600" />
              <span>Order Summary</span>
            </h3>

            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span>Items Subtotal</span>
                <span className="font-medium text-slate-800">
                  {formatPaise(currentOrder.subtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span>Shipping Fee</span>
                <span className="font-medium text-slate-800">
                  {currentOrder.shippingTotal > 0
                    ? formatPaise(currentOrder.shippingTotal)
                    : 'Free'}
                </span>
              </div>

              {currentOrder.discountTotal > 0 && (
                (currentOrder.promotionDiscountTotal ?? 0) > 0 ||
                (currentOrder.couponDiscountTotal ?? 0) > 0 ||
                (currentOrder.loyaltyDiscountTotal ?? 0) > 0 ? (
                  <>
                    {(currentOrder.productDiscountTotal ?? 0) > 0 && (
                      <div className="flex items-center justify-between text-emerald-600">
                        <span>Product Savings</span>
                        <span className="font-medium">
                          -{formatPaise(currentOrder.productDiscountTotal ?? 0)}
                        </span>
                      </div>
                    )}
                    {(currentOrder.promotionDiscountTotal ?? 0) > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-rose-600">
                          <span className="font-medium">Promotions &amp; Offers</span>
                          <span className="font-semibold">
                            -{formatPaise(currentOrder.promotionDiscountTotal ?? 0)}
                          </span>
                        </div>
                        {Array.isArray(currentOrder.promotionSnapshot) &&
                          currentOrder.promotionSnapshot.length > 0 && (
                            <div className="pl-2 space-y-0.5 text-[11px] text-slate-500">
                              {currentOrder.promotionSnapshot.map((ps) => (
                                <div key={ps.promotionId} className="flex justify-between">
                                  <span>{ps.title}</span>
                                  <span>-{formatPaise(ps.discountAmount)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                      </div>
                    )}
                    {(currentOrder.couponDiscountTotal ?? 0) > 0 && (
                      <div className="flex items-center justify-between text-emerald-700">
                        <span className="flex items-center gap-1.5 font-medium">
                          <span>Coupon</span>
                          {(currentOrder.couponCodeSnapshot || currentOrder.couponSnapshot?.code) && (
                            <span className="font-mono text-[10px] font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                              {currentOrder.couponCodeSnapshot || currentOrder.couponSnapshot?.code}
                            </span>
                          )}
                        </span>
                        <span className="font-semibold">
                          -{formatPaise(currentOrder.couponDiscountTotal ?? 0)}
                        </span>
                      </div>
                    )}
                    {(currentOrder.loyaltyDiscountTotal ?? 0) > 0 && (
                      <div className="flex items-center justify-between text-amber-700">
                        <span className="font-medium">
                          Loyalty Points
                          {(currentOrder.loyaltyPointsRedeemed ?? 0) > 0
                            ? ` (${currentOrder.loyaltyPointsRedeemed} pts)`
                            : ''}
                        </span>
                        <span className="font-semibold">
                          -{formatPaise(currentOrder.loyaltyDiscountTotal ?? 0)}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-between text-emerald-600">
                    <span>Discount</span>
                    <span className="font-medium">
                      -{formatPaise(currentOrder.discountTotal)}
                    </span>
                  </div>
                )
              )}

              {(currentOrder.loyaltyPointsEarned ?? 0) > 0 && (
                <div className="flex items-center justify-between text-indigo-700 text-xs">
                  <span>Loyalty Points Earned</span>
                  <span className="font-semibold">+{currentOrder.loyaltyPointsEarned} pts</span>
                </div>
              )}

              {currentOrder.taxTotal > 0 && (
                <div className="flex items-center justify-between">
                  <span>Taxes</span>
                  <span className="font-medium text-slate-800">
                    {formatPaise(currentOrder.taxTotal)}
                  </span>
                </div>
              )}

              <div className="border-t border-slate-200 pt-3 mt-3 flex items-center justify-between text-sm">
                <span className="font-bold text-slate-900">Grand Total</span>
                <span className="font-bold text-base text-slate-900">
                  {formatPaise(currentOrder.grandTotal)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Independent Per-Package Tracking Modal */}
      <OrderPackageTrackingModal
        isOpen={Boolean(trackingPackage)}
        orderId={currentOrder.orderId}
        sellerOrder={trackingPackage}
        onClose={() => setTrackingPackage(null)}
      />

      {/* Cancellation Confirmation Dialog */}
      <OrderCancelDialog
        isOpen={isCancelModalOpen}
        orderId={currentOrder.orderId}
        orderNumber={currentOrder.orderNumber}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirm={handleConfirmCancel}
        isCancelling={Boolean(cancellingOrderId)}
      />

      {/* Partial/Skipped Reorder Result Dialog */}
      <ReorderResultModal
        result={reorderResultModal}
        onClose={() => setReorderResultModal(null)}
      />

      {/* Phase 8: Return / Exchange, Refund & Dispute Modals */}
      <RequestReturnModal
        isOpen={Boolean(returnPackage)}
        order={currentOrder}
        sellerOrder={returnPackage}
        onClose={() => setReturnPackage(null)}
        onSuccess={() => void loadOrderDetails(currentOrder.orderId)}
      />

      <RequestRefundModal
        isOpen={isRefundModalOpen}
        order={currentOrder}
        onClose={() => setIsRefundModalOpen(false)}
        onSuccess={() => void loadOrderDetails(currentOrder.orderId)}
      />

      <RaiseDisputeModal
        isOpen={isDisputeModalOpen}
        orderId={currentOrder.orderId}
        orderNumber={currentOrder.orderNumber}
        defaultAmount={currentOrder.grandTotal}
        onClose={() => setIsDisputeModalOpen(false)}
        onSuccess={() => void loadOrderDetails(currentOrder.orderId)}
      />

      {/* Phase 10: Verified Product & Shop Review Modals */}
      <ProductReviewModal
        isOpen={Boolean(productReviewTarget)}
        productId={productReviewTarget?.item.productId || ''}
        productName={productReviewTarget?.item.productName}
        defaultOrderItemId={productReviewTarget?.item.id}
        editingReview={productReviewTarget?.existingReview || null}
        onClose={() => setProductReviewTarget(null)}
        onSaved={() => {
          void fetchMyReviews(true);
        }}
      />

      <ShopReviewModal
        isOpen={Boolean(shopReviewTarget)}
        sellerOrderId={shopReviewTarget?.sellerOrder.id || null}
        shopName={
          shopReviewTarget?.sellerOrder.shopDetails?.name ||
          shopReviewTarget?.sellerOrder.shopNameSnapshot
        }
        editingReview={shopReviewTarget?.existingReview || null}
        onClose={() => setShopReviewTarget(null)}
        onSaved={() => {
          void fetchMyReviews(true);
        }}
      />
    </div>
  );
};

export default OrderDetailsView;
