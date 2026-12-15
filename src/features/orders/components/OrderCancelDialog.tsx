"use client";

import React, { useState, useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import Button from "@/components/ui/Button";

export interface OrderCancelDialogProps {
  isOpen: boolean;
  orderId: string | null;
  orderNumber: string | null;
  onClose: () => void;
  onConfirm: (orderId: string, reason?: string) => Promise<void> | void;
  isCancelling?: boolean;
}

export const OrderCancelDialog: React.FC<OrderCancelDialogProps> = ({
  isOpen,
  orderId,
  orderNumber,
  onClose,
  onConfirm,
  isCancelling = false,
}) => {
  const [reason, setReason] = useState("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isCancelling) {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isCancelling, onClose]);

  if (!isOpen || !orderId) return null;

  const handleConfirm = async () => {
    await onConfirm(orderId, reason.trim() || undefined);
    setReason("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={isCancelling ? undefined : onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl transition-all z-10 border border-slate-100">
        <button
          onClick={onClose}
          disabled={isCancelling}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
            <AlertTriangle size={24} />
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900">Cancel Order?</h3>
            <p className="text-sm text-slate-500">
              Are you sure you want to cancel order{" "}
              <span className="font-semibold text-slate-800">#{orderNumber || orderId}</span>?
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
          Cancelling will automatically release your reserved items back into inventory. This action cannot be undone.
        </p>

        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Reason for cancellation (optional)
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={isCancelling}
            placeholder="e.g. Changed my mind, found better price, entered wrong details..."
            rows={2}
            maxLength={300}
            className="w-full text-xs rounded-xl border border-slate-200 p-2.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
          />
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isCancelling}
          >
            Keep Order
          </Button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isCancelling}
            className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCancelling ? "Cancelling..." : "Yes, Cancel Order"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderCancelDialog;
