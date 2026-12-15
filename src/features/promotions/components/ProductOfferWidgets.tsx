'use client';

import React, { useEffect, useState } from 'react';
import { Flame, Tag, Layers, Sparkles, Clock } from 'lucide-react';
import type { ProductActiveOfferSummary } from '../types/promotion.types';

function formatCountdown(expiresAt?: string | null): string | null {
  if (!expiresAt) return null;
  const diff = Date.parse(expiresAt) - Date.now();
  if (Number.isNaN(diff) || diff <= 0) return 'Ended';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((diff % (1000 * 60)) / 1000);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h left`;
  }
  return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function useCountdownLabel(expiresAt?: string | null): string | null {
  const [label, setLabel] = useState<string | null>(() => formatCountdown(expiresAt));

  useEffect(() => {
    if (!expiresAt) return;
    const initTimer = setTimeout(() => setLabel(formatCountdown(expiresAt)), 0);
    const timer = setInterval(() => {
      setLabel(formatCountdown(expiresAt));
    }, 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
    };
  }, [expiresAt]);

  return expiresAt ? label : null;
}

export const ProductCardOfferBadges: React.FC<{
  offers?: ProductActiveOfferSummary | null;
}> = ({ offers }) => {
  if (!offers) return null;

  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {offers.flashSale && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white">
          <Flame size={10} />
          Flash Deal
        </span>
      )}
      {offers.productOffer && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
          <Tag size={10} />
          {offers.productOffer.discountType === 'buy_x_get_y'
            ? `Buy ${offers.productOffer.buyQuantity} Get ${offers.productOffer.getQuantity}`
            : offers.productOffer.badgeText || offers.productOffer.title}
        </span>
      )}
      {offers.bulkTiers.length > 0 && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
          <Layers size={10} />
          Bulk Savings
        </span>
      )}
    </div>
  );
};

export const ProductDetailsOffersPanel: React.FC<{
  offers?: ProductActiveOfferSummary | null;
  currentQuantity: number;
  baseSellingPrice: number;
}> = ({ offers, currentQuantity, baseSellingPrice }) => {
  const flashCountdown = useCountdownLabel(offers?.flashSale?.expiresAt);

  if (
    !offers ||
    (!offers.flashSale &&
      !offers.productOffer &&
      offers.bulkTiers.length === 0 &&
      offers.campaigns.length === 0)
  ) {
    return null;
  }

  return (
    <div className="space-y-3 my-4">
      {offers.flashSale && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-rose-800 font-bold text-xs sm:text-sm">
              <Flame size={16} className="text-rose-600" />
              <span>{offers.flashSale.title}</span>
            </div>
            {flashCountdown && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-bold">
                <Clock size={11} />
                {flashCountdown}
              </span>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-rose-700">
            <span>
              Flash Price: <strong>₹{offers.flashSale.offerPrice.toLocaleString('en-IN')}</strong>
            </span>
            {offers.flashSale.remainingStock !== null && (
              <span className="font-semibold">
                Only {offers.flashSale.remainingStock} left at flash price
              </span>
            )}
          </div>
        </div>
      )}

      {offers.productOffer && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-amber-900">
            <Tag size={15} className="text-amber-600 shrink-0" />
            <div>
              <p className="font-bold">{offers.productOffer.title}</p>
              <p className="text-[11px] text-amber-700">
                {offers.productOffer.discountType === 'buy_x_get_y'
                  ? `Buy ${offers.productOffer.buyQuantity} Get ${offers.productOffer.getQuantity} at ${offers.productOffer.getDiscountPercent ?? 100}% off — applied automatically in cart`
                  : offers.productOffer.discountType === 'percentage'
                    ? `${offers.productOffer.discountValue}% instant offer`
                    : `Flat ₹${offers.productOffer.discountValue} off per unit`}
              </p>
            </div>
          </div>
        </div>
      )}

      {offers.bulkTiers.length > 0 && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 mb-2">
            <Layers size={15} className="text-indigo-600" />
            <span>Buy More, Save More (Bulk Purchase Discounts)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {offers.bulkTiers.map((tier) => {
              const active = currentQuantity >= tier.minQuantity;
              const pctSaved =
                baseSellingPrice > 0
                  ? Math.max(
                      0,
                      Math.round(
                        ((baseSellingPrice - tier.effectiveUnitPrice) / baseSellingPrice) * 100,
                      ),
                    )
                  : 0;
              return (
                <div
                  key={`${tier.promotionId}-${tier.minQuantity}`}
                  className={`rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-700 border-indigo-100'
                  }`}
                >
                  <p className="font-bold">{tier.minQuantity}+ units</p>
                  <p className={`text-[11px] ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                    ₹{tier.effectiveUnitPrice.toLocaleString('en-IN')}/unit
                    {pctSaved > 0 ? ` (${pctSaved}% off)` : ''}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {offers.campaigns.length > 0 && (
        <div className="space-y-1.5">
          {offers.campaigns.map((camp) => (
            <div
              key={camp.promotionId}
              className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
            >
              <Sparkles size={14} className="text-emerald-600 shrink-0" />
              <span>
                <strong>{camp.title}</strong>:{' '}
                {camp.discountType === 'percentage'
                  ? `${camp.discountValue}% off`
                  : `₹${camp.discountValue} off`}
                {camp.minOrderValue > 0
                  ? ` on orders ≥ ₹${camp.minOrderValue.toLocaleString('en-IN')}`
                  : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
