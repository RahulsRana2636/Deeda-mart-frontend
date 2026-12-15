"use client";

import React, { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useAddressStore } from "../store/useAddressStore";
import AddressCard from "./AddressCard";
import AddressEmpty from "./AddressEmpty";
import { Skeleton } from "@/components/ui/Skeleton";
import Button from "@/components/ui/Button";
import type { Address } from "../types";

export interface AddressListProps {
  onSelect?: (address: Address) => void;
  onEdit?: (address: Address) => void;
  onDelete?: (address: Address) => void;
  selectedId?: string;
  onAddAddress?: () => void;
  className?: string;
}

export const AddressList: React.FC<AddressListProps> = ({
  onSelect,
  onEdit,
  onDelete,
  selectedId,
  onAddAddress,
  className = "",
}) => {
  const addresses = useAddressStore((state) => state.addresses);
  const isFetching = useAddressStore((state) => state.isFetching);
  const fetchError = useAddressStore((state) => state.fetchError);
  const fetchAddresses = useAddressStore((state) => state.fetchAddresses);

  useEffect(() => {
    void fetchAddresses().catch(() => {});
  }, [fetchAddresses]);

  // Loading Skeleton State
  if (isFetching && addresses.length === 0) {
    return (
      <div className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${className}`}>
        {[1, 2].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
          >
            <div className="flex justify-between items-center">
              <Skeleton className="h-6 w-20 rounded-md" />
              <Skeleton className="h-5 w-16 rounded-md" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Error State
  if (fetchError && addresses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/60 p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-semibold text-rose-950">
          Failed to load addresses
        </h4>
        <p className="mt-1 max-w-sm text-xs text-rose-700">
          {fetchError}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void fetchAddresses()}
          className="mt-4 border-rose-300 bg-white text-rose-800 hover:bg-rose-50"
          icon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Retry
        </Button>
      </div>
    );
  }

  // Empty State
  if (addresses.length === 0) {
    return <AddressEmpty onAddAddress={onAddAddress} className={className} />;
  }

  // Populated Grid State
  return (
    <div className={`space-y-4 ${className}`}>
      {fetchError && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {addresses.map((address) => (
          <AddressCard
            key={address.id}
            address={address}
            isSelected={selectedId === address.id}
            onSelect={onSelect}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </div>
  );
};

export default AddressList;
