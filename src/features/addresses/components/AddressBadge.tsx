"use client";

import React from "react";
import { Home, Briefcase, MapPin, CheckCircle2 } from "lucide-react";
import Badge, { type BadgeVariant, type BadgeSize } from "@/components/ui/Badge";

interface AddressBadgeProps {
  label: string;
  isDefault?: boolean;
  size?: BadgeSize;
  className?: string;
}

export const AddressBadge: React.FC<AddressBadgeProps> = ({
  label,
  isDefault = false,
  size = "md",
  className = "",
}) => {
  const normalized = label.trim().toLowerCase();

  let variant: BadgeVariant = "default";
  let Icon = MapPin;

  if (normalized === "home") {
    variant = "primary";
    Icon = Home;
  } else if (normalized === "work" || normalized === "office") {
    variant = "warning";
    Icon = Briefcase;
  } else {
    variant = "neutral";
    Icon = MapPin;
  }

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <Badge variant={variant} size={size} className="gap-1 font-semibold">
        <Icon className={size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} />
        <span>{label}</span>
      </Badge>

      {isDefault && (
        <Badge
          variant="success"
          size={size}
          className="gap-1 font-semibold border-emerald-300/80 bg-emerald-50 text-emerald-800 shadow-2xs"
        >
          <CheckCircle2 className={size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} />
          <span>Default</span>
        </Badge>
      )}
    </div>
  );
};

export default AddressBadge;
