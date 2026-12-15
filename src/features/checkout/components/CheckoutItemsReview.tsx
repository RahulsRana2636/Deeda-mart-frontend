"use client";

import React from "react";
import { Package } from "lucide-react";
import type { CheckoutItem } from "../types/checkout.types";
import Badge from "@/components/ui/Badge";

interface CheckoutItemsReviewProps {
  items: CheckoutItem[];
}

export const CheckoutItemsReview: React.FC<CheckoutItemsReviewProps> = ({ items }) => {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Package className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 leading-snug">
              Order Items ({items.reduce((acc, it) => acc + it.quantity, 0)})
            </h2>
            <p className="text-xs text-slate-500">
              Verified for fulfillment & inventory availability
            </p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {items.map((item) => {
          const hasDiscount = item.discount > 0 && item.originalUnitPrice > item.unitPrice;

          return (
            <div
              key={item.productId}
              className="py-4 first:pt-4 last:pb-0 flex items-start gap-3.5 sm:gap-4"
            >
              {/* Product Thumbnail */}
              <div className="relative h-16 w-16 sm:h-18 sm:w-18 shrink-0 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center p-1">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      const fallback = e.currentTarget.nextElementSibling;
                      if (fallback) fallback.classList.remove("hidden");
                    }}
                  />
                ) : null}
                <div className={`${item.imageUrl ? "hidden" : "flex"} flex-col items-center justify-center text-slate-400`}>
                  <Package className="h-6 w-6 text-slate-300" />
                </div>
              </div>

              {/* Product Details */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-3">
                  <h3 className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-2">
                    {item.name}
                  </h3>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-bold text-slate-900">
                      ₹{item.subtotal.toLocaleString("en-IN")}
                    </span>
                    {hasDiscount && (
                      <div className="text-[11px] text-slate-400 line-through">
                        ₹{(item.originalUnitPrice * item.quantity).toLocaleString("en-IN")}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-2 flex items-center gap-2 flex-wrap text-xs text-slate-500">
                  <Badge
                    variant={item.availability === "In Stock" || !item.availability ? "success" : "danger"}
                    size="sm"
                    dot
                  >
                    {item.availability || "In Stock"}
                  </Badge>

                  <span>•</span>
                  <span>Qty: <strong className="text-slate-800 font-semibold">{item.quantity}</strong></span>

                  <span>•</span>
                  <span>
                    ₹{item.unitPrice.toLocaleString("en-IN")}/unit
                  </span>

                  {item.discount > 0 && (
                    <>
                      <span>•</span>
                      <Badge variant="success" size="sm">
                        Saved ₹{item.discount.toLocaleString("en-IN")}
                      </Badge>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CheckoutItemsReview;
