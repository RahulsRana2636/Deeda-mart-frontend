'use client';

import React, { useEffect, useState } from 'react';
import {
  TicketPercent,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp,
  Store,
  Sparkles,
  UserCheck,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import { useCouponStore } from '../store/useCouponStore';
import type { AppliedCouponPreview, EligibleCoupon } from '../types/coupon.types';

interface CouponPickerBoxProps {
  onCouponChanged?: (applied: AppliedCouponPreview | null) => void;
  compact?: boolean;
  disabled?: boolean;
}

function formatExpiry(expiresAt: string | null): string | null {
  if (!expiresAt) return null;
  const d = new Date(expiresAt);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatOfferLabel(c: EligibleCoupon): string {
  if (c.discountType === 'fixed') {
    return `FLAT ₹${Number(c.discountValue).toLocaleString('en-IN')} OFF`;
  }
  const cap = c.maxDiscountAmount
    ? ` up to ₹${Number(c.maxDiscountAmount).toLocaleString('en-IN')}`
    : '';
  return `${Number(c.discountValue)}% OFF${cap}`;
}

export const CouponPickerBox: React.FC<CouponPickerBoxProps> = ({
  onCouponChanged,
  compact = false,
  disabled = false,
}) => {
  const {
    appliedCoupon,
    eligibleCoupons,
    loadingEligible,
    validating,
    couponError,
    fetchEligibleCoupons,
    applyCoupon,
    removeCoupon,
    clearError,
  } = useCouponStore();

  const [codeInput, setCodeInput] = useState('');
  const [showOffers, setShowOffers] = useState(false);

  useEffect(() => {
    void fetchEligibleCoupons();
  }, [fetchEligibleCoupons]);

  const handleApplyCode = async (targetCode?: string) => {
    const codeToApply = (targetCode ?? codeInput).trim().toUpperCase();
    if (!codeToApply) {
      toast.warning('Please enter a coupon code.');
      return;
    }

    try {
      const result = await applyCoupon(codeToApply);
      setCodeInput(result.code);
      setShowOffers(false);
      toast.success(
        `Coupon ${result.code} applied! Saving ₹${result.discountAmount.toLocaleString('en-IN')}`,
      );
      onCouponChanged?.(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to apply coupon.';
      toast.error(msg);
    }
  };

  const handleRemove = () => {
    removeCoupon();
    setCodeInput('');
    toast.info('Coupon removed.');
    onCouponChanged?.(null);
  };

  const eligibleCount = eligibleCoupons.filter((c) => c.isEligible).length;

  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-white ${
        compact ? 'p-4' : 'p-4 sm:p-5'
      } space-y-3`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <TicketPercent size={16} />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900">
              Coupons & Promo Codes
            </h3>
            <p className="text-[11px] text-slate-500">
              {eligibleCount > 0
                ? `${eligibleCount} eligible ${eligibleCount === 1 ? 'offer' : 'offers'} available`
                : 'Enter a promo code to unlock savings'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowOffers((prev) => !prev)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
        >
          <span>{showOffers ? 'Hide offers' : `View offers (${eligibleCoupons.length})`}</span>
          {showOffers ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Applied Banner OR Input */}
      {appliedCoupon ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <CheckCircle2 size={17} className="text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-200">
                  {appliedCoupon.code}
                </span>
                <span className="text-xs font-bold text-emerald-800">
                  -₹{appliedCoupon.discountAmount.toLocaleString('en-IN')} saved
                </span>
              </div>
              <p className="text-[11px] text-emerald-700 mt-1 truncate">
                {appliedCoupon.title}
                {appliedCoupon.scope === 'shop' && appliedCoupon.shopName
                  ? ` · ${appliedCoupon.shopName}`
                  : ' · Platform-wide offer'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={handleRemove}
            className="p-1.5 rounded-md text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer shrink-0"
            title="Remove coupon"
            aria-label="Remove coupon"
          >
            <X size={15} />
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              suppressHydrationWarning
              type="text"
              value={codeInput}
              disabled={disabled || validating}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase());
                if (couponError) clearError();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleApplyCode();
                }
              }}
              placeholder="Enter coupon code (e.g. SAVE20)"
              maxLength={32}
              className="flex-1 h-9 px-3 text-xs font-mono uppercase rounded-lg border border-slate-300 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none bg-white text-slate-900 placeholder:normal-case placeholder:font-sans"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={validating}
              disabled={disabled || !codeInput.trim()}
              onClick={() => void handleApplyCode()}
              className="h-9 px-4 text-xs font-bold shrink-0"
            >
              Apply
            </Button>
          </div>

          {couponError && (
            <div className="flex items-start gap-1.5 text-[11px] text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
              <AlertCircle size={13} className="shrink-0 mt-0.5" />
              <span>{couponError}</span>
            </div>
          )}
        </div>
      )}

      {/* Available Coupons Drawer */}
      {showOffers && (
        <div className="pt-2 border-t border-slate-100 space-y-2 max-h-72 overflow-y-auto pr-0.5">
          {loadingEligible ? (
            <p className="text-xs text-slate-400 py-2 text-center">
              Checking available offers...
            </p>
          ) : eligibleCoupons.length === 0 ? (
            <p className="text-xs text-slate-400 py-2 text-center">
              No active coupons available for your current items.
            </p>
          ) : (
            eligibleCoupons.map((coupon) => {
              const isApplied = appliedCoupon?.code === coupon.code;
              const expiryText = formatExpiry(coupon.expiresAt);

              return (
                <div
                  key={coupon.couponId}
                  className={`rounded-lg border p-3 transition-colors ${
                    coupon.isEligible
                      ? 'border-slate-200 bg-slate-50/60 hover:border-indigo-300'
                      : 'border-slate-200/70 bg-slate-50/30 opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 border-dashed">
                          {coupon.code}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-700">
                          {formatOfferLabel(coupon)}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-slate-800">{coupon.title}</p>
                      {coupon.description && (
                        <p className="text-[11px] text-slate-500 leading-snug">
                          {coupon.description}
                        </p>
                      )}

                      <div className="flex items-center gap-2 flex-wrap text-[10px] text-slate-500 pt-0.5">
                        {coupon.scope === 'shop' ? (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded border border-amber-200">
                            <Store size={10} />
                            {coupon.shopName || 'Shop Offer'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                            <Sparkles size={10} />
                            Platform-wide
                          </span>
                        )}

                        {coupon.firstOrderOnly && (
                          <span className="inline-flex items-center gap-1 bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200">
                            First Order
                          </span>
                        )}

                        {coupon.isUserSpecific && (
                          <span className="inline-flex items-center gap-1 bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded border border-sky-200">
                            <UserCheck size={10} />
                            Exclusive
                          </span>
                        )}

                        {coupon.minOrderValue > 0 && (
                          <span>
                            Min ₹{Number(coupon.minOrderValue).toLocaleString('en-IN')}
                          </span>
                        )}

                        {expiryText && (
                          <span className="inline-flex items-center gap-0.5">
                            <Clock size={10} />
                            Exp {expiryText}
                          </span>
                        )}
                      </div>

                      {!coupon.isEligible && coupon.ineligibilityReason && (
                        <p className="text-[11px] font-medium text-amber-700 pt-0.5">
                          {coupon.ineligibilityReason}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      {coupon.isEligible ? (
                        <Button
                          type="button"
                          size="sm"
                          variant={isApplied ? 'outline' : 'primary'}
                          disabled={disabled || validating || isApplied}
                          onClick={() => void handleApplyCode(coupon.code)}
                          className="h-7 px-2.5 text-[11px]"
                        >
                          {isApplied
                            ? 'Applied'
                            : `Save ₹${coupon.estimatedDiscount.toLocaleString('en-IN')}`}
                        </Button>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-400">
                          Not eligible
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default CouponPickerBox;
