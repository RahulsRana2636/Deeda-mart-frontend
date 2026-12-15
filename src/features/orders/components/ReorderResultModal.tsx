'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, AlertTriangle, XCircle, ShoppingCart, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import type { ReorderOrderResult } from '../types/order.types';

interface ReorderResultModalProps {
  result: ReorderOrderResult | null;
  onClose: () => void;
}

function getSkipReasonText(reason: string): string {
  switch (reason) {
    case 'OUT_OF_STOCK':
      return 'Out of stock';
    case 'UNAVAILABLE':
      return 'Currently unavailable';
    case 'MAX_STOCK_ALREADY_IN_CART':
      return 'Max available stock is already in your cart';
    case 'PRODUCT_REMOVED':
      return 'No longer listed in store';
    default:
      return 'Unavailable';
  }
}

export const ReorderResultModal: React.FC<ReorderResultModalProps> = ({
  result,
  onClose,
}) => {
  const router = useRouter();
  if (!result) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div>
            <h3 className="text-base font-bold text-slate-900">Reorder Summary</h3>
            <p className="text-xs text-slate-500">Order #{result.orderNumber}</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[65vh] overflow-y-auto text-xs">
          <p className="text-slate-700 leading-relaxed">{result.message}</p>

          {result.addedItems.length > 0 && (
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2">
              <p className="font-semibold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-600" />
                Added to Cart ({result.addedItems.length})
              </p>
              <ul className="space-y-1 text-emerald-800">
                {result.addedItems.map((it) => (
                  <li key={it.productId} className="flex justify-between gap-2">
                    <span className="truncate">{it.productName}</span>
                    <span className="font-semibold shrink-0">+{it.addedQuantity}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.adjustedItems.length > 0 && (
            <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-3.5 space-y-2">
              <p className="font-semibold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle size={14} className="text-amber-600" />
                Quantity Adjusted ({result.adjustedItems.length})
              </p>
              <ul className="space-y-1 text-amber-800">
                {result.adjustedItems.map((it) => (
                  <li key={it.productId} className="flex justify-between gap-2">
                    <span className="truncate">{it.productName}</span>
                    <span className="shrink-0">
                      Added {it.addedQuantity} of {it.requestedQuantity} (stock: {it.availableStock})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.skippedItems.length > 0 && (
            <div className="rounded-xl bg-rose-50/80 border border-rose-200 p-3.5 space-y-2">
              <p className="font-semibold text-rose-900 flex items-center gap-1.5">
                <XCircle size={14} className="text-rose-600" />
                Could Not Be Added ({result.skippedItems.length})
              </p>
              <ul className="space-y-1 text-rose-800">
                {result.skippedItems.map((it, idx) => (
                  <li key={`${it.productId || 'missing'}-${idx}`} className="flex justify-between gap-2">
                    <span className="truncate">{it.productName}</span>
                    <span className="shrink-0">{getSkipReasonText(it.reason)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
          {result.totalAddedQuantity > 0 && (
            <Button
              size="sm"
              variant="primary"
              icon={<ShoppingCart size={14} />}
              onClick={() => {
                onClose();
                router.push('/cart');
              }}
            >
              Go to Cart
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReorderResultModal;
