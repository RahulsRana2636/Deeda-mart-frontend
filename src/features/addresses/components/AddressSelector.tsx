"use client";

import React, { useEffect } from "react";
import { MapPin, Plus, Settings2, CheckCircle2, Star, Loader2, X } from "lucide-react";
import { useAddressStore } from "../store/useAddressStore";
import type { Address } from "../types";
import AddressBadge from "./AddressBadge";
import Button from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

interface AddressSelectorProps {
  onSelect: (address: Address) => void;
  onAddAddress: () => void;
  onManageAddresses: () => void;
  onClose?: () => void;
  className?: string;
}

export const AddressSelector: React.FC<AddressSelectorProps> = ({
  onSelect,
  onAddAddress,
  onManageAddresses,
  onClose,
  className = "",
}) => {
  const addresses = useAddressStore((state) => state.addresses);
  const isFetching = useAddressStore((state) => state.isFetching);
  const fetchError = useAddressStore((state) => state.fetchError);
  const fetchAddresses = useAddressStore((state) => state.fetchAddresses);
  const setDefaultAddress = useAddressStore((state) => state.setDefaultAddress);
  const settingDefaultId = useAddressStore((state) => state.settingDefaultId);
  const error = useAddressStore((state) => state.error);

  useEffect(() => {
    if (addresses.length === 0) {
      void fetchAddresses().catch(() => {});
    }
  }, [addresses.length, fetchAddresses]);

  return (
    <div
      className={`w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl ${className}`}
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <MapPin className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 leading-snug">
              Delivery location
            </h2>
            <p className="text-xs text-slate-500">
              Select where you'd like your order delivered
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
            aria-label="Close delivery location selector"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Loading Skeleton */}
      {isFetching && addresses.length === 0 && (
        <div className="space-y-2.5 py-2">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-slate-100 p-3 space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      )}

      {/* Fetch Error */}
      {fetchError && addresses.length === 0 && (
        <div className="my-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-xs text-rose-700">
          <p>{fetchError}</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void fetchAddresses()}
            className="mt-2 text-rose-800 hover:bg-rose-100 text-xs px-2"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isFetching && !fetchError && addresses.length === 0 && (
        <div className="py-6 text-center text-xs text-slate-500 space-y-1">
          <p className="font-medium text-slate-700">No saved addresses yet</p>
          <p>Add a new address to continue</p>
        </div>
      )}

      {/* Scrollable Address Items */}
      {addresses.length > 0 && (
        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {addresses.map((address) => {
            const isDefault = address.isDefault;

            return (
              <div
                key={address.id}
                onClick={() => onSelect(address)}
                className={`group relative rounded-xl border p-3.5 transition-all cursor-pointer ${
                  isDefault
                    ? "border-indigo-500/80 bg-indigo-50/30 shadow-2xs"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <AddressBadge
                    label={address.label}
                    isDefault={isDefault}
                    size="sm"
                  />

                  {!isDefault && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        void setDefaultAddress(address.id);
                      }}
                      disabled={Boolean(settingDefaultId)}
                      className="h-6 px-2 text-[11px] text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                      icon={
                        settingDefaultId === address.id ? (
                          <Loader2 className="w-3 h-3 animate-spin text-indigo-600" />
                        ) : (
                          <Star className="w-3 h-3 text-amber-500" />
                        )
                      }
                    >
                      {settingDefaultId === address.id ? "Saving..." : "Make default"}
                    </Button>
                  )}
                </div>

                <div className="mt-2 text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">
                    {address.recipientName}
                  </p>
                  <p className="mt-0.5 text-slate-600 line-clamp-1">
                    {address.houseBuilding}, {address.city}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {address.state} · {address.postalCode}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <p className="mt-2 text-xs text-rose-600" role="alert">
          {error}
        </p>
      )}

      {/* Bottom Footer Actions */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAddAddress}
          className="flex-1 text-xs"
          icon={<Plus className="w-3.5 h-3.5" />}
        >
          Add new address
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onManageAddresses}
          className="text-xs text-slate-600 hover:text-slate-900"
          icon={<Settings2 className="w-3.5 h-3.5" />}
        >
          Manage
        </Button>
      </div>
    </div>
  );
};

export default AddressSelector;
