"use client";

import React from "react";
import { MapPin, Plus } from "lucide-react";
import EmptyState from "@/components/ui/EmptyState";

interface AddressEmptyProps {
  onAddAddress?: () => void;
  className?: string;
}

export const AddressEmpty: React.FC<AddressEmptyProps> = ({
  onAddAddress,
  className = "",
}) => {
  return (
    <div className={`w-full ${className}`}>
      <EmptyState
        icon={MapPin}
        title="No saved addresses yet"
        description="Add your home, office, or frequently used delivery locations with our interactive pin locator for quick checkout."
        actionLabel={onAddAddress ? "Add New Address" : undefined}
        onAction={onAddAddress}
        actionIcon={<Plus className="w-4 h-4" />}
      />
    </div>
  );
};

export default AddressEmpty;
