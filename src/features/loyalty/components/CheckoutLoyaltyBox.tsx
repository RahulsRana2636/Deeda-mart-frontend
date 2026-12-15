'use client';

import React from 'react';
import { Coins, Sparkles } from 'lucide-react';
import type { CheckoutLoyaltyPreview } from '../types/loyalty.types';

interface CheckoutLoyaltyBoxProps {
  loyalty: CheckoutLoyaltyPreview | null | undefined;
  redeemEnabled: boolean;
  onToggleRedeem: (enabled: boolean) => void;
}

export const CheckoutLoyaltyBox: React.FC<CheckoutLoyaltyBoxProps> = ({
  loyalty,
  redeemEnabled,
  onToggleRedeem,
}) => {
  if (!loyalty || !loyalty.isEnabled) {
    return null;
  }

  const canRedeem =
    loyalty.availablePoints >= loyalty.minRedeemPoints && loyalty.maxRedeemablePoints > 0;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
            <Coins size={17} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Deeda Loyalty Points</h3>
            <p className="text-[11px] text-slate-500">
              Available: <strong>{loyalty.availablePoints.toLocaleString('en-IN')} pts</strong> (1 pt = ₹{loyalty.pointValueInr})
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={redeemEnabled}
            disabled={!canRedeem}
            onChange={(e) => onToggleRedeem(e.target.checked)}
            className="w-4 h-4 rounded accent-indigo-600 cursor-pointer disabled:opacity-40"
          />
          <span className="text-xs font-semibold text-slate-700">
            {redeemEnabled ? 'Applied' : 'Use Points'}
          </span>
        </label>
      </div>

      {canRedeem ? (
        <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
          {redeemEnabled && loyalty.loyaltyDiscountAmount > 0 ? (
            <span className="text-emerald-700 font-semibold">
              Redeeming {loyalty.pointsToRedeem.toLocaleString('en-IN')} points for ₹{loyalty.loyaltyDiscountAmount.toLocaleString('en-IN')} instant savings!
            </span>
          ) : (
            <span>
              You can redeem up to <strong>{loyalty.maxRedeemablePoints.toLocaleString('en-IN')} pts</strong> (max {loyalty.maxRedemptionPercent}% of item total).
            </span>
          )}
        </p>
      ) : (
        <p className="text-[11px] text-slate-500">
          Minimum {loyalty.minRedeemPoints} points needed to redeem (you have {loyalty.availablePoints} pts).
        </p>
      )}

      {loyalty.error && (
        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
          {loyalty.error}
        </p>
      )}

      {loyalty.pointsEarnedPending > 0 && (
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-1.5">
          <Sparkles size={13} />
          <span>
            You will earn <strong>+{loyalty.pointsEarnedPending} pts</strong> on this order once delivered!
          </span>
        </div>
      )}
    </div>
  );
};
