'use client';

import React, { useState, useMemo } from 'react';
import { X, AlertTriangle, PackageCheck } from 'lucide-react';
import Button from '@/components/ui/Button';
import type { AdjustmentMode, ProductInventoryItem } from '../types/inventory.types';

interface StockAdjustmentModalProps {
  item: ProductInventoryItem;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    productId: string;
    mode: AdjustmentMode;
    value: number;
    reason: string;
    notes?: string;
    lowStockThreshold?: number;
    idempotencyKey: string;
  }) => Promise<void>;
}

const REASONS = [
  { value: 'restock', label: 'New Restock / Purchase' },
  { value: 'cycle_count', label: 'Physical Cycle Count' },
  { value: 'damage', label: 'Damaged / Defective' },
  { value: 'shrinkage', label: 'Shrinkage / Loss' },
  { value: 'correction', label: 'Manual Correction' },
];

export const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({
  item,
  submitting,
  onClose,
  onSubmit,
}) => {
  const [mode, setMode] = useState<AdjustmentMode>('delta');
  const [rawValue, setRawValue] = useState<string>('0');
  const [reason, setReason] = useState<string>('restock');
  const [threshold, setThreshold] = useState<string>(String(item.lowStockThreshold ?? 5));
  const [notes, setNotes] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);

  const parsedValue = parseInt(rawValue, 10);
  const parsedThreshold = parseInt(threshold, 10);

  const preview = useMemo(() => {
    const val = Number.isInteger(parsedValue) ? parsedValue : 0;
    const nextOnHand = mode === 'set' ? val : item.quantity + val;
    const nextAvailable = nextOnHand - item.reservedQuantity;
    const invalidReserved = nextOnHand < item.reservedQuantity;
    const invalidNegative = nextOnHand < 0;
    return {
      nextOnHand,
      nextAvailable,
      invalidReserved,
      invalidNegative,
    };
  }, [mode, parsedValue, item.quantity, item.reservedQuantity]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!Number.isInteger(parsedValue)) {
      setLocalError('Please enter a valid integer quantity.');
      return;
    }
    if (preview.invalidNegative) {
      setLocalError('Resulting on-hand stock cannot be negative.');
      return;
    }
    if (preview.invalidReserved) {
      setLocalError(
        `Cannot reduce on-hand stock below ${item.reservedQuantity} reserved unit(s) held in active checkouts.`,
      );
      return;
    }
    if (!Number.isInteger(parsedThreshold) || parsedThreshold < 0) {
      setLocalError('Low-stock threshold must be a non-negative integer.');
      return;
    }

    const idempotencyKey = `adj_${item.productId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    await onSubmit({
      productId: item.productId,
      mode,
      value: parsedValue,
      reason,
      notes: notes.trim() || undefined,
      lowStockThreshold: parsedThreshold,
      idempotencyKey,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/60">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Adjust Stock & Threshold</h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-sm">{item.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Current Stock Breakdown */}
          <div className="grid grid-cols-3 gap-2.5 bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
            <div>
              <p className="text-[11px] font-medium text-slate-500">On-Hand</p>
              <p className="text-base font-bold text-slate-900">{item.quantity}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-amber-600">Reserved</p>
              <p className="text-base font-bold text-amber-700">{item.reservedQuantity}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-emerald-600">Available</p>
              <p className="text-base font-bold text-emerald-700">{item.availableQuantity}</p>
            </div>
          </div>

          {/* Adjustment Mode */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Adjustment Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode('delta');
                  setRawValue('0');
                }}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  mode === 'delta'
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Add / Subtract (+/- Delta)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('set');
                  setRawValue(String(item.quantity));
                }}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  mode === 'set'
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Set Exact On-Hand
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {mode === 'delta' ? 'Quantity Delta (+/-)' : 'New On-Hand Quantity'}
              </label>
              <input
                type="number"
                value={rawValue}
                onChange={(e) => setRawValue(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Low-Stock Threshold
              </label>
              <input
                type="number"
                min={0}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reason Code
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Audit Notes (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Reference invoice, supplier batch, or recount note..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Live Preview */}
          <div
            className={`rounded-lg p-3 border text-xs flex items-center justify-between ${
              preview.invalidNegative || preview.invalidReserved
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold">
              {preview.invalidNegative || preview.invalidReserved ? (
                <AlertTriangle size={14} />
              ) : (
                <PackageCheck size={14} />
              )}
              Projected Result:
            </span>
            <span className="font-bold">
              On-Hand: {preview.nextOnHand} | Available: {Math.max(0, preview.nextAvailable)}
            </span>
          </div>

          {localError && (
            <p className="text-xs text-rose-600 font-medium bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
              {localError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || preview.invalidNegative || preview.invalidReserved}
            >
              {submitting ? 'Applying...' : 'Apply Adjustment'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
