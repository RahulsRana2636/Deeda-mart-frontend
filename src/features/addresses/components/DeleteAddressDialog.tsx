"use client";

import React, { useEffect } from "react";
import { Trash2, AlertTriangle } from "lucide-react";
import Button from "@/components/ui/Button";
import type { Address } from "../types";

export interface DeleteAddressDialogProps {
  isOpen: boolean;
  address: Address | null;
  onClose: () => void;
  onConfirm: (addressId: string) => Promise<void> | void;
  isDeleting?: boolean;
}

export const DeleteAddressDialog: React.FC<DeleteAddressDialogProps> = ({
  isOpen,
  address,
  onClose,
  onConfirm,
  isDeleting = false,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) {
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
  }, [isOpen, isDeleting, onClose]);

  if (!isOpen || !address) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        onClick={isDeleting ? undefined : onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl transition-all space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <Trash2 className="h-6 w-6" />
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Delete Address
          </h3>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">
            Are you sure you want to delete this address? This action cannot be undone.
          </p>
        </div>

        {/* Address Preview Box */}
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs text-slate-700 space-y-0.5">
          <p className="font-semibold text-slate-900">
            {address.label} - {address.recipientName}
          </p>
          <p className="text-slate-600 truncate">{address.houseBuilding}, {address.city}</p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="danger"
            size="md"
            loading={isDeleting}
            onClick={() => onConfirm(address.id)}
            icon={<Trash2 className="w-4 h-4" />}
          >
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
};

export default DeleteAddressDialog;
