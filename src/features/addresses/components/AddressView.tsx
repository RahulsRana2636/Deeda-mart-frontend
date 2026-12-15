"use client";

import React from "react";
import { User, Phone, MapPin, Edit3 } from "lucide-react";
import type { Address } from "../types";
import AddressBadge from "./AddressBadge";
import Button from "@/components/ui/Button";

export interface AddressViewProps {
  address: Address;
  onEdit?: () => void;
  className?: string;
}

export const AddressView: React.FC<AddressViewProps> = ({
  address,
  onEdit,
  className = "",
}) => {
  const addressLine = [
    address.houseBuilding,
    address.street,
    address.landmark ? `Near ${address.landmark}` : null,
    address.locality,
    address.village,
  ]
    .filter(Boolean)
    .join(", ");

  const cityStateZip = [
    address.city,
    address.district,
    address.state,
    address.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <AddressBadge
          label={address.label}
          isDefault={address.isDefault}
          size="sm"
        />

        {onEdit && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onEdit}
            icon={<Edit3 className="w-3.5 h-3.5" />}
            className="text-xs text-slate-500 hover:text-indigo-600"
          >
            Edit
          </Button>
        )}
      </div>

      <div className="mt-3 space-y-1">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <User className="h-4 w-4 text-slate-400 shrink-0" />
          <span>{address.recipientName}</span>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span>{address.phone}</span>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
        <div>
          <p className="font-medium text-slate-800">{addressLine}</p>
          <p className="text-slate-500">{cityStateZip}</p>
          <p className="text-[11px] text-slate-400">{address.country}</p>
        </div>
      </div>
    </div>
  );
};

export default AddressView;
