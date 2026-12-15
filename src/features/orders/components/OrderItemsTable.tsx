'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Store, Package, Tag, Truck, MapPin, ExternalLink, Camera, AlertTriangle, RotateCcw, XCircle, Star } from 'lucide-react';
import type { OrderItem, SellerOrder, SellerOrderShipmentSummary } from '../types/order.types';
import type { ProductReview, ShopReview } from '@/features/reviews/types/review.types';
import { OrderStatusBadge } from './OrderStatusBadge';
import { formatPaise, formatOrderDate, getPackageExpectedDeliveryText } from '../utils/order.utils';
import { CourierBadge, ShipmentStatusBadge } from '@/features/shipments/components/ShipmentStatusBadge';
import { PodPreviewModal } from '@/features/shipments/components/PodPreviewModal';
import Button from '@/components/ui/Button';

interface OrderItemsTableProps {
  sellerOrder: SellerOrder;
  parentOrderStatus?: string;
  onTrackPackage?: (sellerOrder: SellerOrder) => void;
  onRequestReturn?: (sellerOrder: SellerOrder) => void;
  onCancelPackage?: (sellerOrder: SellerOrder) => void;
  onRateShop?: (sellerOrder: SellerOrder, existingReview?: ShopReview | null) => void;
  onRateProduct?: (
    item: OrderItem,
    sellerOrder: SellerOrder,
    existingReview?: ProductReview | null,
  ) => void;
  existingShopReview?: ShopReview | null;
  existingProductReviewsByItemId?: Record<string, ProductReview>;
  className?: string;
}

export const OrderItemsTable: React.FC<OrderItemsTableProps> = ({
  sellerOrder,
  parentOrderStatus,
  onTrackPackage,
  onRequestReturn,
  onCancelPackage,
  onRateShop,
  onRateProduct,
  existingShopReview,
  existingProductReviewsByItemId,
  className = '',
}) => {
  const [podPreview, setPodPreview] = useState<SellerOrderShipmentSummary | null>(null);
  const items = sellerOrder.items || [];
  const displayStatus =
    sellerOrder.status === 'pending' && parentOrderStatus === 'pending_payment'
      ? 'pending_payment'
      : sellerOrder.status;
  const packageEtaText = getPackageExpectedDeliveryText(sellerOrder, parentOrderStatus);
  const hasReturnableItems =
    items.length > 0 &&
    items.some(
      (item) =>
        item.quantity - Math.max(item.refundedQuantity || 0, item.returnedQuantity || 0) > 0,
    );
  const canRequestReturn =
    Boolean(onRequestReturn) &&
    (sellerOrder.status === 'delivered' || sellerOrder.status === 'partially_returned') &&
    hasReturnableItems;
  const isDeliveredForReview =
    ['delivered', 'partially_returned', 'returned'].includes(sellerOrder.status) ||
    Boolean(sellerOrder.deliveredAt);
  const shopLocation = sellerOrder.shopDetails?.location;
  const shopCategory = sellerOrder.shopDetails?.category;

  return (
    <div className={`rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs ${className}`}>
      {/* Seller Order Package Header */}
      <div className="bg-slate-50/80 px-4 sm:px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
            <Store size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-slate-500 font-medium">Seller:</span>
              <Link
                href={`/shops/${sellerOrder.shopId}`}
                className="text-sm font-bold text-slate-900 hover:text-indigo-600 truncate transition-colors"
              >
                {sellerOrder.shopDetails?.name || sellerOrder.shopNameSnapshot}
              </Link>
              {shopCategory && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {shopCategory}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400">
              <span className="font-mono">Ref: #{sellerOrder.sellerOrderNumber}</span>
              {shopLocation && (
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MapPin size={10} className="shrink-0" />
                  {shopLocation}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <OrderStatusBadge status={displayStatus} size="sm" />
          {onTrackPackage && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onTrackPackage(sellerOrder)}
              icon={<Truck size={13} />}
            >
              View Tracking
            </Button>
          )}
          {canRequestReturn && onRequestReturn && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onRequestReturn(sellerOrder)}
              icon={<RotateCcw size={13} />}
            >
              Return / Exchange
            </Button>
          )}
          {isDeliveredForReview && onRateShop && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onRateShop(sellerOrder, existingShopReview)}
              icon={<Star size={13} className="text-amber-500" />}
            >
              {existingShopReview
                ? `Edit Shop Review (${existingShopReview.shopRating}★)`
                : 'Rate Shop & Delivery'}
            </Button>
          )}
          {onCancelPackage &&
            ['pending', 'placed', 'accepted', 'processing', 'packed', 'ready_for_pickup'].includes(sellerOrder.status) && (
              <Button
                size="sm"
                variant="outline"
                className="text-rose-600 border-rose-200 hover:bg-rose-50"
                onClick={() => onCancelPackage(sellerOrder)}
                icon={<XCircle size={13} />}
              >
                Cancel Package
              </Button>
            )}
        </div>
      </div>

      {/* Package delivery ETA bar */}
      {packageEtaText && (
        <div className="px-4 sm:px-6 py-2 bg-indigo-50/50 border-b border-indigo-100/80 text-xs text-indigo-900 flex items-center gap-2">
          <Truck size={13} className="text-indigo-600 shrink-0" />
          <span className="font-medium">{packageEtaText}</span>
        </div>
      )}

      {/* Active / Multi-Shipment Cards for this Seller Package */}
      {sellerOrder.shipments && sellerOrder.shipments.length > 0 && (
        <div className="px-4 sm:px-6 py-3 bg-slate-50/60 border-b border-slate-200 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Shipments ({sellerOrder.shipments.length})
          </p>
          <div className="grid grid-cols-1 gap-2">
            {sellerOrder.shipments.map((shp) => (
              <div
                key={shp.id}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-slate-900">{shp.trackingNumber}</span>
                    <ShipmentStatusBadge status={shp.status} size="sm" />
                    <CourierBadge courierName={shp.courierName} serviceType={shp.serviceType} />
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
                    <span>
                      {shp.status === 'delivered' && shp.deliveredAt
                        ? `Delivered ${formatOrderDate(shp.deliveredAt)}`
                        : `ETA ${formatOrderDate(shp.estimatedDeliveryAt).split(',')[0]}`}
                    </span>
                    {shp.currentLocation && <span>Hub: {shp.currentLocation}</span>}
                    {shp.status === 'delivery_failed' && shp.lastFailureReason && (
                      <span className="text-rose-600 font-medium inline-flex items-center gap-1">
                        <AlertTriangle size={11} />
                        {shp.lastFailureReason}
                      </span>
                    )}
                    {shp.podImageUrl && (
                      <button
                        type="button"
                        onClick={() => setPodPreview(shp)}
                        className="text-emerald-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Camera size={11} />
                        View POD
                      </button>
                    )}
                  </div>
                </div>
                <Link
                  href={`/track/${encodeURIComponent(shp.trackingNumber)}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-700 font-semibold text-[11px] hover:bg-indigo-100 transition-colors shrink-0 self-start sm:self-center"
                >
                  <span>Track Shipment</span>
                  <ExternalLink size={11} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Rejection reason alert for customer */}
      {sellerOrder.status === 'rejected' && sellerOrder.rejectionReason && (
        <div className="px-4 sm:px-6 py-2.5 bg-rose-50 border-b border-rose-100 text-xs text-rose-800 flex items-center gap-2">
          <span className="font-semibold shrink-0">Shopkeeper Rejection Reason:</span>
          <span>{sellerOrder.rejectionReason}</span>
        </div>
      )}

      {/* Items List */}
      <div className="divide-y divide-slate-100">
        {items.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 italic">
            No items listed in this package.
          </div>
        ) : (
          items.map((item) => {
            const variantEntries = Object.entries(item.selectedVariant || {});
            const hasVariants = variantEntries.length > 0;

            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
              >
                {/* Left: Product Image & Details */}
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  {item.productId ? (
                    <Link
                      href={`/products/${item.productId}`}
                      className="h-16 w-16 sm:h-18 sm:w-18 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 relative flex items-center justify-center hover:ring-2 hover:ring-indigo-200 transition-all"
                    >
                      {item.productImageUrl ? (
                        <Image
                          src={item.productImageUrl}
                          alt={item.productName}
                          fill
                          sizes="72px"
                          className="object-cover"
                        />
                      ) : (
                        <Package size={24} className="text-slate-400" />
                      )}
                    </Link>
                  ) : (
                    <div className="h-16 w-16 sm:h-18 sm:w-18 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 relative flex items-center justify-center">
                      {item.productImageUrl ? (
                        <Image
                          src={item.productImageUrl}
                          alt={item.productName}
                          fill
                          sizes="72px"
                          className="object-cover"
                        />
                      ) : (
                        <Package size={24} className="text-slate-400" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    {item.productId ? (
                      <Link
                        href={`/products/${item.productId}`}
                        className="text-sm font-semibold text-slate-900 hover:text-indigo-600 line-clamp-2 leading-snug transition-colors"
                      >
                        {item.productName}
                      </Link>
                    ) : (
                      <h4 className="text-sm font-semibold text-slate-900 line-clamp-2 leading-snug">
                        {item.productName}
                      </h4>
                    )}

                    {/* Variant & SKU tags */}
                    {(hasVariants || item.productSku) && (
                      <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                        {item.productSku && (
                          <span className="inline-flex items-center text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono">
                            SKU: {item.productSku}
                          </span>
                        )}
                        {variantEntries.map(([key, val]) => (
                          <span
                            key={key}
                            className="inline-flex items-center gap-1 text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium"
                          >
                            <Tag size={10} className="text-slate-400" />
                            <span className="capitalize">{key}:</span> {String(val)}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Price and Quantity for mobile */}
                    <div className="mt-1.5 sm:hidden flex items-center gap-2 text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">{formatPaise(item.unitPrice)}</span>
                      <span>×</span>
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded font-medium">{item.quantity}</span>
                    </div>

                    {isDeliveredForReview && item.productId && onRateProduct && (
                      <div className="mt-2">
                        {(() => {
                          const existingItemReview = existingProductReviewsByItemId?.[item.id];
                          return (
                            <button
                              type="button"
                              onClick={() => onRateProduct(item, sellerOrder, existingItemReview)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
                            >
                              <Star size={11} className="text-amber-500" fill="currentColor" />
                              <span>
                                {existingItemReview
                                  ? `Edit Product Review (${existingItemReview.rating}★)`
                                  : 'Write Product Review'}
                              </span>
                            </button>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Quantity, Unit Price, Line Total (Desktop) */}
                <div className="hidden sm:flex items-center gap-8 text-right shrink-0">
                  <div className="text-xs text-slate-500">
                    <span className="text-slate-400 text-[11px] block">Unit Price</span>
                    <span className="font-medium text-slate-700">{formatPaise(item.unitPrice)}</span>
                  </div>

                  <div className="text-xs text-slate-500 text-center">
                    <span className="text-slate-400 text-[11px] block">Qty</span>
                    <span className="font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                      {item.quantity}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-slate-900 w-24">
                    {formatPaise(item.lineTotal)}
                  </div>
                </div>

                {/* Line total on mobile */}
                <div className="sm:hidden flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                  <span className="text-slate-500">Total</span>
                  <span className="font-bold text-slate-900">{formatPaise(item.lineTotal)}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Package Subtotal Footer */}
      <div className="bg-slate-50/50 px-4 sm:px-6 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <span>
            Package Subtotal: <strong className="text-slate-800">{formatPaise(sellerOrder.subtotal)}</strong>
          </span>
          {sellerOrder.shippingTotal > 0 && (
            <span>
              Shipping: <strong className="text-slate-800">{formatPaise(sellerOrder.shippingTotal)}</strong>
            </span>
          )}
        </div>
        <div>
          Package Total: <strong className="text-sm text-slate-900">{formatPaise(sellerOrder.totalAmount)}</strong>
        </div>
      </div>
      <PodPreviewModal
        isOpen={Boolean(podPreview)}
        imageUrl={podPreview?.podImageUrl || null}
        receiverName={podPreview?.podReceiverName}
        capturedAt={podPreview?.deliveredAt}
        trackingNumber={podPreview?.trackingNumber}
        onClose={() => setPodPreview(null)}
      />
    </div>
  );
};

export default OrderItemsTable;
