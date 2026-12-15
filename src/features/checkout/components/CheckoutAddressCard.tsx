"use client";

import React from "react";
import { MapPin, Phone, ChevronRight, Truck } from "lucide-react";
import type { CheckoutAddress } from "../types/checkout.types";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

interface CheckoutAddressCardProps {
  address: CheckoutAddress | null;
  onChangeAddress: () => void;
}

export const CheckoutAddressCard: React.FC<CheckoutAddressCardProps> = ({
  address,
  onChangeAddress,
}) => {
  if (!address) {
    return (
      <EmptyState
        icon={MapPin}
        title="No delivery address selected"
        description="Please select a delivery address to proceed with checkout"
        actionLabel="Select an address"
        onAction={onChangeAddress}
        actionIcon={<ChevronRight size={14} />}
      />
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <MapPin className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 leading-snug">
              Delivery Address
            </h2>
            <p className="text-xs text-slate-500">
              Orders will be shipped to this location
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={<ChevronRight size={13} />}
          iconPosition="right"
          onClick={onChangeAddress}
        >
          Change
        </Button>
      </div>

      {/* Address Details */}
      <div className="pt-4 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-bold text-slate-900">
            {address.recipientName}
          </span>
          <Badge variant="success" size="sm" dot>
            Verified
          </Badge>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">
          {address.houseBuilding}
          {address.street ? `, ${address.street}` : ""}
          {address.landmark ? ` (Near ${address.landmark})` : ""}
          {address.locality ? `, ${address.locality}` : ""}
          {address.village ? `, ${address.village}` : ""}, {address.city}, {address.state} - <span className="font-semibold text-slate-800">{address.postalCode}</span>
        </p>

        <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
          <Phone size={13} className="text-slate-400 shrink-0" />
          <span>Mobile: <strong className="text-slate-700 font-medium">{address.phone}</strong></span>
        </div>
      </div>

      {/* Delivery Guarantee Banner */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-600">
        <Truck size={14} className="text-indigo-600 shrink-0" />
        <span>Estimated Delivery: <strong className="text-slate-900 font-semibold">Standard Dispatch (2-3 business days)</strong></span>
      </div>
    </div>
  );
};

export default CheckoutAddressCard;
