"use client";

import React, { useEffect, useState } from "react";
import { MapPin, Plus, AlertCircle, X, Check, Star } from "lucide-react";
import type { Address } from "@/features/addresses/types";
import { useAddressStore } from "@/features/addresses/store/useAddressStore";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";

interface AddressRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  addresses: Address[];
  selectedAddressId?: string | null;
  onAddNewAddress: () => void;
  onSelectAddressAndProceed: (address: Address) => void;
}

export const AddressRequiredModal: React.FC<AddressRequiredModalProps> = ({
  isOpen,
  onClose,
  addresses,
  selectedAddressId,
  onAddNewAddress,
  onSelectAddressAndProceed,
}) => {
  const setDefaultAddress = useAddressStore((state) => state.setDefaultAddress);
  const isSettingDefault = useAddressStore((state) => state.isSettingDefault);
  const settingDefaultId = useAddressStore((state) => state.settingDefaultId);

  const [selectedId, setSelectedId] = useState<string>("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);

      // Pre-select: prioritize current selected address, then default address, then first available
      const activeAddr =
        (selectedAddressId && addresses.find((a) => a.id === selectedAddressId)) ||
        addresses.find((a) => a.isDefault) ||
        addresses[0];

      if (activeAddr) {
        setSelectedId(activeAddr.id);
      }
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, addresses, selectedAddressId]);

  if (!isOpen) return null;

  const hasAddresses = addresses.length > 0;
  const currentSelected =
    addresses.find((a) => a.id === selectedId) ??
    (selectedAddressId ? addresses.find((a) => a.id === selectedAddressId) : null) ??
    addresses.find((a) => a.isDefault) ??
    addresses[0] ??
    null;

  const handleConfirmAndProceed = () => {
    if (currentSelected) {
      onSelectAddressAndProceed(currentSelected);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      {/* Modal Dialog Card */}
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl transition-all border border-slate-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 p-5 sm:p-6 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {hasAddresses ? "Select Delivery Address" : "Delivery Address Required"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasAddresses
                  ? "Choose or set your default delivery location for checkout"
                  : "Please add a delivery location to proceed with checkout"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1">
          {!hasAddresses ? (
            <div className="py-2">
              <EmptyState
                icon={AlertCircle}
                title="No delivery address found"
                description="We need a delivery address to calculate accurate shipping charges, verify stock in your local warehouse, and finalize checkout."
                actionLabel="Add Delivery Address"
                onAction={onAddNewAddress}
                actionIcon={<Plus className="h-4 w-4" />}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Your Saved Addresses
              </p>

              {addresses.map((address) => {
                const isSelected = (currentSelected?.id === address.id);
                const isDefault = Boolean(address.isDefault);
                const isBusySetting = isSettingDefault && settingDefaultId === address.id;

                return (
                  <div
                    key={address.id}
                    onClick={() => setSelectedId(address.id)}
                    className={`group relative flex cursor-pointer items-start justify-between rounded-xl border p-4 transition-all ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/20 shadow-xs ring-1 ring-indigo-600/30"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0 pr-2">
                      {/* Radio Selection Indicator */}
                      <div className="mt-0.5 shrink-0">
                        <div
                          className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? "border-indigo-600 bg-indigo-600 text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                        </div>
                      </div>

                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900">
                            {address.recipientName}
                          </span>
                          <Badge variant="neutral" size="sm">
                            {address.label || "Home"}
                          </Badge>
                          {isDefault && (
                            <Badge variant="success" size="sm" dot>
                              Default
                            </Badge>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">
                          {address.houseBuilding}, {address.street ? `${address.street}, ` : ""}
                          {address.city}, {address.state} - {address.postalCode}
                        </p>

                        <p className="text-[11px] text-slate-400">
                          Phone: <span className="text-slate-600 font-medium">{address.phone}</span>
                        </p>

                        {/* Set as Default Action */}
                        {!isDefault && (
                          <div className="pt-1.5">
                            <button
                              type="button"
                              disabled={isBusySetting}
                              onClick={(e) => {
                                e.stopPropagation();
                                void setDefaultAddress(address.id);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              <Star className="h-3 w-3" />
                              <span>{isBusySetting ? "Setting default..." : "Set as default"}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={onAddNewAddress}
                  className="w-full border-dashed"
                >
                  Add Another Address
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 sm:px-6 flex items-center justify-between shrink-0">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>

          {hasAddresses && (
            <Button
              variant="primary"
              size="md"
              disabled={!currentSelected}
              onClick={handleConfirmAndProceed}
              icon={<Check className="h-4 w-4" />}
              iconPosition="right"
            >
              Deliver to this Address
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddressRequiredModal;

