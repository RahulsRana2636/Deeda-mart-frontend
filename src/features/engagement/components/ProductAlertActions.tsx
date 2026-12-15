'use client';

import React, { useEffect, useState } from 'react';
import { Bell, BellRing, TrendingDown, Check, X } from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useEngagementStore } from '../store/useEngagementStore';
import { formatPrice } from '@/lib/data-normalizers';

interface ProductAlertActionsProps {
  productId: string;
  inStock: boolean;
  effectivePrice: number;
}

export const ProductAlertActions: React.FC<ProductAlertActionsProps> = ({
  productId,
  inStock,
  effectivePrice,
}) => {
  const { user, openAuthModal } = useAuthStore();
  const {
    alertStatusByProduct,
    alertActionLoading,
    fetchProductAlertStatus,
    subscribeAlert,
    unsubscribeAlert,
  } = useEngagementStore();

  const [showTargetInput, setShowTargetInput] = useState(false);
  const [targetPriceInput, setTargetPriceInput] = useState('');

  useEffect(() => {
    if (user && productId) {
      void fetchProductAlertStatus(productId);
    }
  }, [user, productId, fetchProductAlertStatus]);

  const status = alertStatusByProduct[productId];
  const backInStockActive = Boolean(status?.backInStockSubscribed);
  const priceDropActive = Boolean(status?.priceDropSubscribed);
  const activeTargetPrice = status?.priceDropSubscription?.targetPrice;

  const backInStockBusy = Boolean(alertActionLoading[`${productId}:back_in_stock`]);
  const priceDropBusy = Boolean(alertActionLoading[`${productId}:price_drop`]);

  const handleBackInStockToggle = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    if (backInStockActive) {
      await unsubscribeAlert(productId, 'back_in_stock');
    } else {
      await subscribeAlert({ productId, alertType: 'back_in_stock' });
    }
  };

  const handlePriceDropSubscribe = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    const parsedTarget =
      targetPriceInput.trim() !== '' ? Number(targetPriceInput.trim()) : null;
    const ok = await subscribeAlert({
      productId,
      alertType: 'price_drop',
      targetPrice: parsedTarget,
    });
    if (ok) {
      setShowTargetInput(false);
    }
  };

  const handlePriceDropUnsubscribe = async () => {
    if (!user) return;
    await unsubscribeAlert(productId, 'price_drop');
    setTargetPriceInput('');
  };

  return (
    <div className="mt-4 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        {!inStock && (
          <button
            type="button"
            onClick={handleBackInStockToggle}
            disabled={backInStockBusy}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer disabled:opacity-60 ${
              backInStockActive
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
            }`}
          >
            {backInStockActive ? (
              <>
                <BellRing size={14} className="text-emerald-600" />
                <span>Restock Alert Active (Click to Cancel)</span>
              </>
            ) : (
              <>
                <Bell size={14} className="text-amber-600" />
                <span>Notify Me When Back in Stock</span>
              </>
            )}
          </button>
        )}

        {priceDropActive ? (
          <button
            type="button"
            onClick={handlePriceDropUnsubscribe}
            disabled={priceDropBusy}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer disabled:opacity-60"
          >
            <Check size={14} className="text-indigo-600" />
            <span>
              {activeTargetPrice
                ? `Price Alert Active (≤ ₹${formatPrice(activeTargetPrice)})`
                : 'Price Drop Alert Active'}
            </span>
            <X size={13} className="ml-0.5 text-indigo-500" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal();
                return;
              }
              setShowTargetInput((prev) => !prev);
            }}
            disabled={priceDropBusy}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-slate-700 hover:text-indigo-700 transition-all cursor-pointer disabled:opacity-60"
          >
            <TrendingDown size={14} className="text-indigo-600" />
            <span>Track Price Drop</span>
          </button>
        )}
      </div>

      {showTargetInput && !priceDropActive && (
        <form
          onSubmit={handlePriceDropSubscribe}
          className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-2.5"
        >
          <div className="flex-1 min-w-0">
            <label
              htmlFor={`target-price-${productId}`}
              className="block text-[11px] font-semibold text-slate-700 mb-1"
            >
              Optional target price (current: ₹{formatPrice(effectivePrice)})
            </label>
            <input
              id={`target-price-${productId}`}
              type="number"
              min="1"
              step="0.01"
              max={effectivePrice > 1 ? effectivePrice - 0.01 : undefined}
              value={targetPriceInput}
              onChange={(e) => setTargetPriceInput(e.target.value)}
              placeholder="Leave empty for any price drop"
              className="w-full h-8.5 px-2.5 text-xs bg-white border border-slate-300 rounded-md outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0 sm:pt-4">
            <button
              type="submit"
              disabled={priceDropBusy}
              className="h-8.5 px-3 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {priceDropBusy ? 'Saving...' : 'Enable Alert'}
            </button>
            <button
              type="button"
              onClick={() => setShowTargetInput(false)}
              className="h-8.5 px-2.5 rounded-md border border-slate-300 bg-white text-slate-600 text-xs font-medium hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ProductAlertActions;
