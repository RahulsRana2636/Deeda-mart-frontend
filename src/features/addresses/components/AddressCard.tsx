"use client";

import React from "react";
import { User, Phone, MapPin, Check, Star, Edit3, Trash2, Loader2 } from "lucide-react";
import type { Address } from "../types";
import AddressBadge from "./AddressBadge";
import Button from "@/components/ui/Button";
import { useAddressStore } from "../store/useAddressStore";

export interface AddressCardProps {
  address: Address;
  isSelected?: boolean;
  onSelect?: (address: Address) => void;
  onEdit?: (address: Address) => void;
  onDelete?: (address: Address) => void;
  onSetDefault?: (addressId: string) => void;
  showActions?: boolean;
  className?: string;
}

export const AddressCard: React.FC<AddressCardProps> = ({
  address,
  isSelected = false,
  onSelect,
  onEdit,
  onDelete,
  onSetDefault,
  showActions = true,
  className = "",
}) => {
  const setDefaultAddress = useAddressStore((state) => state.setDefaultAddress);
  const settingDefaultId = useAddressStore((state) => state.settingDefaultId);

  const handleSetDefault = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onSetDefault) {
      onSetDefault(address.id);
    } else {
      await setDefaultAddress(address.id);
    }
  };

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
      onClick={() => onSelect?.(address)}
      className={`group relative flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 ${
        isSelected || address.isDefault
          ? "border-indigo-500 bg-linear-to-b from-indigo-50/40 via-white to-white shadow-xs"
          : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-md"
      } ${onSelect ? "cursor-pointer" : ""} ${className}`}
    >
      <div>
        {/* Top Header: Badge & Make Default */}
        <div className="flex items-start justify-between gap-3">
          <AddressBadge
            label={address.label}
            isDefault={address.isDefault}
            size="md"
          />

          {showActions && !address.isDefault && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSetDefault}
              disabled={Boolean(settingDefaultId)}
              className="text-xs text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
              icon={
                settingDefaultId === address.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                ) : (
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                )
              }
            >
              {settingDefaultId === address.id ? "Setting default..." : "Set as default"}
            </Button>
          )}
        </div>

        {/* Recipient & Contact Details */}
        <div className="mt-3.5 space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <User className="w-4 h-4 text-slate-400 shrink-0" />
            <span>{address.recipientName}</span>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{address.phone}</span>
          </div>
        </div>

        {/* Full Address Details */}
        <div className="mt-3 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
          <MapPin className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-medium text-slate-800">{addressLine}</p>
            <p className="text-slate-500">{cityStateZip}</p>
            <p className="text-[11px] font-medium text-slate-400">{address.country}</p>
          </div>
        </div>
      </div>

      {/* Card Action Buttons (Edit / Delete) */}
      {showActions && (onEdit || onDelete) && (
        <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-3">
          {onEdit && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(address);
              }}
              icon={<Edit3 className="w-3.5 h-3.5" />}
              className="text-xs text-slate-600 hover:text-indigo-600 hover:bg-indigo-50"
            >
              Edit
            </Button>
          )}

          {onDelete && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(address);
              }}
              icon={<Trash2 className="w-3.5 h-3.5" />}
              className="text-xs text-slate-500 hover:text-rose-600 hover:bg-rose-50"
            >
              Delete
            </Button>
          )}
        </div>
      )}

      {/* Selected Indicator Checkmark */}
      {isSelected && (
        <div className="absolute right-3 bottom-3 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xs">
          <Check className="w-3.5 h-3.5" />
        </div>
      )}
    </div>
  );
};

export default AddressCard;
