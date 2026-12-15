"use client";

import React from "react";
import { ShieldCheck, Lock, ArrowRight, Truck, TicketPercent, Flame, Coins } from "lucide-react";
import type { CheckoutSummary, PaymentMethod } from "../types/checkout.types";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

interface CheckoutOrderSummaryProps {
  summary: CheckoutSummary;
  itemCount: number;
  onPlaceOrder: () => void;
  isSubmitting?: boolean;
  paymentMethod?: PaymentMethod;
}

export const CheckoutOrderSummary: React.FC<CheckoutOrderSummaryProps> = ({
  summary,
  itemCount,
  onPlaceOrder,
  isSubmitting = false,
  paymentMethod = "cod",
}) => {
  const promoSavings = summary.promotionDiscount ?? 0;
  const couponSavings = summary.couponDiscount ?? summary.appliedCoupon?.discountAmount ?? 0;
  const loyaltySavings = summary.loyaltyDiscount ?? summary.loyalty?.loyaltyDiscountAmount ?? 0;
  const productSavings =
    summary.productDiscount !== undefined
      ? summary.productDiscount
      : Math.max(0, summary.discount - promoSavings - couponSavings - loyaltySavings);

  return (
    <aside className="sticky top-24 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
      <h2 className="text-base sm:text-lg font-bold text-slate-900 pb-4 border-b border-slate-100">
        Order Summary
      </h2>

      {/* Pricing Breakdown */}
      <div className="py-4 space-y-3 text-xs sm:text-sm">
        <div className="flex items-center justify-between text-slate-600">
          <span>Items Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})</span>
          <span className="font-semibold text-slate-900">
            ₹{summary.originalSubtotal.toLocaleString("en-IN")}
          </span>
        </div>

        {productSavings > 0 && (
          <div className="flex items-center justify-between text-emerald-600">
            <span className="flex items-center gap-1 font-medium">
              Product Savings
            </span>
            <span className="font-bold">
              -₹{productSavings.toLocaleString("en-IN")}
            </span>
          </div>
        )}

        {promoSavings > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-rose-600">
              <span className="flex items-center gap-1.5 font-medium">
                <Flame size={14} className="shrink-0" />
                <span>Promotions &amp; Offers</span>
              </span>
              <span className="font-bold">
                -₹{promoSavings.toLocaleString("en-IN")}
              </span>
            </div>
            {summary.appliedPromotions && summary.appliedPromotions.length > 0 && (
              <div className="pl-5 space-y-0.5 text-[11px] text-slate-500">
                {summary.appliedPromotions.map((ap) => (
                  <div key={ap.promotionId} className="flex justify-between">
                    <span className="truncate pr-2">{ap.title}</span>
                    <span>-₹{ap.discountAmount.toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {couponSavings > 0 && (
          <div className="flex items-center justify-between text-emerald-700">
            <span className="flex items-center gap-1.5 font-medium">
              <TicketPercent size={14} className="shrink-0" />
              <span>
                Coupon{summary.appliedCoupon?.code ? ` (${summary.appliedCoupon.code})` : ""}
              </span>
            </span>
            <span className="font-bold">
              -₹{couponSavings.toLocaleString("en-IN")}
            </span>
          </div>
        )}

        {loyaltySavings > 0 && (
          <div className="flex items-center justify-between text-amber-700">
            <span className="flex items-center gap-1.5 font-medium">
              <Coins size={14} className="shrink-0" />
              <span>
                Loyalty Points{summary.loyalty?.pointsToRedeem ? ` (${summary.loyalty.pointsToRedeem} pts)` : ""}
              </span>
            </span>
            <span className="font-bold">
              -₹{loyaltySavings.toLocaleString("en-IN")}
            </span>
          </div>
        )}

        {summary.couponError && !summary.appliedCoupon && (
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            {summary.couponError}
          </p>
        )}

        <div className="flex items-center justify-between text-slate-600">
          <span className="flex items-center gap-1.5">
            <Truck size={13} className="text-slate-400" />
            <span>Delivery Fee</span>
          </span>
          <span className="font-semibold text-slate-900">
            {summary.deliveryCharge > 0
              ? `₹${summary.deliveryCharge}`
              : "Free"}
          </span>
        </div>

        {/* Grand Total */}
        <div className="pt-4 mt-2 border-t border-slate-200">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-base font-bold text-slate-900 block">
                Total Payable
              </span>
              <span className="text-[11px] text-slate-400">
                Inclusive of all taxes
              </span>
            </div>
            <span className="text-2xl font-black text-slate-900">
              ₹{summary.total.toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      </div>

      {/* Place Order CTA */}
      <div className="mt-4 mb-5">
        <Button
          variant="primary"
          size="lg"
          loading={isSubmitting}
          icon={<ArrowRight size={16} />}
          iconPosition="right"
          onClick={onPlaceOrder}
          className="w-full h-12 sm:h-13 rounded-xl text-sm sm:text-base font-semibold shadow-xs"
        >
          {paymentMethod === "cod"
            ? "Place Order (Cash on Delivery)"
            : `Proceed to Pay ₹${summary.total.toLocaleString("en-IN")}`}
        </Button>
      </div>

      {/* Savings Notification Badge */}
      {summary.discount > 0 && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-center">
          <Badge variant="success" size="sm" className="bg-transparent border-0 font-semibold text-emerald-800">
            🎉 You are saving ₹{summary.discount.toLocaleString("en-IN")} on this order!
          </Badge>
        </div>
      )}

      {/* Trust & Buyer Protection Badges */}
      <div className="pt-4 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
          <span>100% Genuine Guarantee & Buyer Protection</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Lock size={16} className="text-indigo-600 shrink-0" />
          <span>256-Bit SSL Encrypted Secure Checkout</span>
        </div>
      </div>
    </aside>
  );
};

export default CheckoutOrderSummary;
