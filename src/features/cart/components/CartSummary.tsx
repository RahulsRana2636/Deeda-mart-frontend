
'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Lock, ArrowRight, ShieldCheck, Tag, ArrowLeft, TicketPercent } from 'lucide-react';
import type { CartItem } from '../types/cart.types';
import { formatPrice } from '@/lib/data-normalizers';
import Button from '@/components/ui/Button';
import { CouponPickerBox, useCouponStore } from '@/features/coupons';

export default function CartSummary({
  items,
  onProceedToCheckout,
}: {
  items: CartItem[];
  onProceedToCheckout?: () => void;
}) {
  const { appliedCoupon, appliedCouponCode, revalidateAppliedCoupon, fetchEligibleCoupons } =
    useCouponStore();

  const itemSignature = items.map((it) => `${it.product_id}:${it.quantity}`).join(',');

  useEffect(() => {
    if (items.length > 0) {
      void fetchEligibleCoupons();
      if (appliedCouponCode) {
        void revalidateAppliedCoupon();
      }
    }
  }, [itemSignature, items.length, appliedCouponCode, fetchEligibleCoupons, revalidateAppliedCoupon]);

  const subtotal = items.reduce((sum, item) => {
    const p = (Array.isArray(item.product) ? item.product[0] : item.product) || {};
    return sum + (Number(p.price) || 0) * item.quantity;
  }, 0);

  const sellingTotal = items.reduce((sum, item) => {
    const p = (Array.isArray(item.product) ? item.product[0] : item.product) || {};
    const price = Number(p.price) || 0;
    const discount = Number(p.discount_price) || 0;
    const effectivePrice =
      discount > 0 && discount < price ? discount : price;

    return sum + effectivePrice * item.quantity;
  }, 0);

  const productSavings = Math.max(0, subtotal - sellingTotal);
  const couponSavings = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const total = Math.max(0, sellingTotal - couponSavings);
  const totalQuantity = items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  return (
    <aside className="bg-white border border-slate-200/90 rounded-2xl p-7 sm:p-8 shadow-sm w-full max-w-xl mx-auto lg:max-w-none space-y-5">
      <h2 className="text-lg font-bold text-slate-900 pb-4 border-b border-slate-100">
        Order Summary
      </h2>

      <CouponPickerBox compact />

      {/* Summary Line Items with Generous Padding Between Text */}
      <div className="py-2 space-y-3.5 text-sm sm:text-base">
        <div className="flex items-center justify-between text-slate-600 py-0.5">
          <span>Subtotal ({totalQuantity} {totalQuantity === 1 ? 'item' : 'items'})</span>
          <span className="font-semibold text-slate-900">
            ₹{formatPrice(subtotal)}
          </span>
        </div>

        {productSavings > 0 && (
          <div className="flex items-center justify-between text-emerald-700 py-0.5">
            <span className="flex items-center gap-2 font-medium">
              <Tag size={15} className="shrink-0" />
              Product savings
            </span>
            <span className="font-semibold">
              −₹{formatPrice(productSavings)}
            </span>
          </div>
        )}

        {couponSavings > 0 && appliedCoupon && (
          <div className="flex items-center justify-between text-emerald-700 py-0.5">
            <span className="flex items-center gap-2 font-medium">
              <TicketPercent size={15} className="shrink-0" />
              Coupon ({appliedCoupon.code})
            </span>
            <span className="font-semibold">
              −₹{formatPrice(couponSavings)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-slate-600 py-0.5">
          <span>Estimated Delivery</span>
          <span className="text-slate-700 font-medium text-xs sm:text-sm">Calculated at checkout</span>
        </div>

        {/* Estimated Total Section */}
        <div className="pt-5 mt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-base sm:text-lg font-bold text-slate-900">
              Estimated Total
            </span>
            <span className="text-xl sm:text-2xl font-black text-slate-900">
              ₹{formatPrice(total)}
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-500 leading-relaxed">
            Final taxes and fulfillment details calculated at checkout.
          </p>
        </div>
      </div>

      {/* Proceed to Checkout CTA Button */}
      <div className="mt-7 mb-5">
        <Button
          variant="primary"
          size="lg"
          icon={<ArrowRight size={16} />}
          iconPosition="right"
          onClick={onProceedToCheckout}
          className="w-full h-12 sm:h-13 rounded-xl text-sm sm:text-base font-semibold shadow-xs"
        >
          Proceed to Checkout
        </Button>
      </div>

      {/* Security & Buyer Protection */}
      <div className="pt-5 border-t border-slate-100 space-y-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-500">
          <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
          <span>100% Genuine Guarantee & Buyer Protection</span>
        </div>
        <div className="flex items-center gap-2.5 text-xs text-slate-500">
          <Lock size={16} className="text-indigo-600 shrink-0" />
          <span>Encrypted 256-bit Secure Checkout</span>
        </div>
      </div>
    </aside>
  );
}
