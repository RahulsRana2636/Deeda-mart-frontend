'use client';

import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, XCircle } from 'lucide-react';
import Button from '@/components/ui/Button';
import type { SellerOrderWithItems } from '../types/shopkeeperOrder.types';

interface ShopkeeperOrderRejectModalProps {
  isOpen: boolean;
  order: SellerOrderWithItems | null;
  onClose: () => void;
  onConfirmReject: (sellerOrderId: string, reason: string) => Promise<void>;
  isUpdating?: boolean;
}

const PRESET_REJECTION_REASONS = [
  'Item(s) out of stock',
  'Store closing / unable to fulfill in time',
  'Delivery area currently unserviceable',
  'Pricing or product variant discrepancy',
  'Other',
];

export const ShopkeeperOrderRejectModal: React.FC<ShopkeeperOrderRejectModalProps> = ({
  isOpen,
  order,
  onClose,
  onConfirmReject,
  isUpdating = false,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<string>(PRESET_REJECTION_REASONS[0]);
  const [customNotes, setCustomNotes] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPreset(PRESET_REJECTION_REASONS[0]);
    setCustomNotes('');
    setLocalError(null);
  }, [order, isOpen]);

  if (!isOpen || !order) return null;

  const isOther = selectedPreset === 'Other';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedNotes = customNotes.trim();
    if (isOther && !trimmedNotes) {
      setLocalError('Please specify the custom rejection reason.');
      return;
    }

    const finalReason = isOther
      ? trimmedNotes
      : trimmedNotes
        ? `${selectedPreset} — ${trimmedNotes}`
        : selectedPreset;

    try {
      setLocalError(null);
      await onConfirmReject(order.id, finalReason);
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reject order.';
      setLocalError(message);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={isUpdating ? undefined : onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl transition-all z-10 border border-slate-100">
        <button
          onClick={onClose}
          disabled={isUpdating}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg cursor-pointer"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="flex items-start gap-3.5 mb-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
            <XCircle size={20} />
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">Reject Seller Order</h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              Order #{order.sellerOrderNumber || order.id.slice(0, 8)}
            </p>
          </div>
        </div>

        <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 flex items-start gap-2.5">
          <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <p>
            Rejecting this package is permanent, automatically restores reserved product stock, and
            shares the reason with the customer.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Select Rejection Reason <span className="text-rose-500">*</span>
            </label>
            <div className="space-y-1.5">
              {PRESET_REJECTION_REASONS.map((preset) => (
                <label
                  key={preset}
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                    selectedPreset === preset
                      ? 'border-rose-300 bg-rose-50/70 text-rose-900 font-medium'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="rejectionPreset"
                    value={preset}
                    checked={selectedPreset === preset}
                    onChange={() => setSelectedPreset(preset)}
                    disabled={isUpdating}
                    className="text-rose-600 focus:ring-rose-500"
                  />
                  <span>{preset}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {isOther ? (
                <>
                  Explain Rejection Reason <span className="text-rose-500">*</span>
                </>
              ) : (
                'Additional Details (Optional)'
              )}
            </label>
            <textarea
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              disabled={isUpdating}
              placeholder="Provide helpful context for the customer..."
              rows={2}
              maxLength={350}
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none"
            />
          </div>

          {localError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {localError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isUpdating}
              onClick={onClose}
            >
              Keep Order
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="danger"
              loading={isUpdating}
              icon={<XCircle size={14} />}
            >
              Confirm Rejection
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ShopkeeperOrderRejectModal;
