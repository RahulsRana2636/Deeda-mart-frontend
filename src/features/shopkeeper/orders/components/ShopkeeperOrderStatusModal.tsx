'use client';

import React, { useState, useEffect } from 'react';
import { X, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import type { SellerOrderStatus, SellerOrderWithItems } from '../types/shopkeeperOrder.types';
import { getOrderStatusLabel } from '@/features/orders/utils/order.utils';

interface ShopkeeperOrderStatusModalProps {
  isOpen: boolean;
  order: SellerOrderWithItems | null;
  onClose: () => void;
  onConfirm: (sellerOrderId: string, newStatus: string, reason?: string) => Promise<void>;
  isUpdating?: boolean;
}

/**
 * Valid state transitions enforced by the backend stored procedure
 */
export function getValidNextStatuses(currentStatus: string): SellerOrderStatus[] {
  switch (currentStatus) {
    case 'pending':
    case 'placed':
      return ['accepted', 'rejected', 'cancelled'];
    case 'accepted':
      return ['processing', 'rejected', 'cancelled'];
    case 'processing':
      return ['packed', 'cancelled'];
    case 'packed':
      return ['ready_for_pickup', 'cancelled'];
    case 'ready_for_pickup':
      return ['shipped', 'cancelled'];
    case 'shipped':
      return ['delivered'];
    default:
      return [];
  }
}

export const ShopkeeperOrderStatusModal: React.FC<ShopkeeperOrderStatusModalProps> = ({
  isOpen,
  order,
  onClose,
  onConfirm,
  isUpdating = false,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);

  const validStatuses = order ? getValidNextStatuses(order.status) : [];

  useEffect(() => {
    if (validStatuses.length > 0) {
      setSelectedStatus(validStatuses[0]);
    } else {
      setSelectedStatus('');
    }
    setReason('');
    setLocalError(null);
  }, [order]);

  if (!isOpen || !order) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStatus) {
      setLocalError('Please select a valid new status.');
      return;
    }
    if (selectedStatus === 'rejected' && !reason.trim()) {
      setLocalError('Please provide a rejection reason before rejecting this order.');
      return;
    }

    try {
      setLocalError(null);
      await onConfirm(order.id, selectedStatus, reason.trim() || undefined);
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update order status.';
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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <RefreshCw size={20} className={isUpdating ? 'animate-spin' : ''} />
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900">Update Fulfillment Status</h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              Order #{order.sellerOrderNumber || order.id.slice(0, 8)}
            </p>
          </div>
        </div>

        {/* Current status display */}
        <div className="mb-4 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs flex items-center justify-between">
          <span className="text-slate-500">Current Status:</span>
          <span className="font-semibold text-slate-900 capitalize">
            {getOrderStatusLabel(order.status)}
          </span>
        </div>

        {validStatuses.length === 0 ? (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800 flex items-start gap-2.5">
            <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Terminal Status</p>
              <p className="mt-0.5 text-amber-700">
                This order is in a final state ({order.status}) and cannot be transitioned further.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                New Fulfillment Status <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                disabled={isUpdating}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                {validStatuses.map((st) => (
                  <option key={st} value={st}>
                    {getOrderStatusLabel(st)}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                Only valid forward lifecycle states are permitted.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {selectedStatus === 'rejected' ? (
                  <>
                    Rejection Reason <span className="text-rose-500">*</span>
                  </>
                ) : (
                  'Note / Reason (Optional)'
                )}
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={isUpdating}
                placeholder="e.g. Package dispatched via Bluedart, AWB #123456..."
                rows={2}
                maxLength={250}
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 resize-none"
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
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                variant="primary"
                loading={isUpdating}
                icon={<CheckCircle2 size={14} />}
              >
                Apply Update
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ShopkeeperOrderStatusModal;
