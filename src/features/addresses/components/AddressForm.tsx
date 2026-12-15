"use client";

import React from "react";
import dynamic from "next/dynamic";
import {
  User,
  Phone,
  Home,
  Briefcase,
  MapPin,
  Building2,
  Check,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { Address } from "../types";
import { useAddressForm } from "../hooks/useAddressForm";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

interface AddressFormProps {
  initialAddress?: Address | null;
  onSuccess?: () => void;
  onCancel?: () => void;
  className?: string;
}

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20";

const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600";

const AddressMapPicker = dynamic(() => import("./AddressMapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-500">
      Loading interactive map...
    </div>
  ),
});

export const AddressForm: React.FC<AddressFormProps> = ({
  initialAddress,
  onSuccess,
  onCancel,
  className = "",
}) => {
  const {
    values,
    updateField,
    validationErrors,
    isSubmitting,
    isEditMode,
    error,
    successMessage,
    submit,
  } = useAddressForm(initialAddress);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const succeeded = await submit();

    if (succeeded) {
      onSuccess?.();
    }
  };

  const labelPresets = [
    { label: "Home", icon: Home },
    { label: "Work", icon: Briefcase },
    { label: "Other", icon: MapPin },
  ];

  const renderInput = (
    field: keyof Omit<typeof values, "isDefault">,
    label: string,
    required = false,
    type = "text",
    placeholder = "",
  ) => {
    const hasError = Boolean(validationErrors[field]);

    return (
      <div key={field} className="space-y-1">
        <label htmlFor={field} className={labelClass}>
          {label}
          {required && <span className="ml-1 text-rose-500">*</span>}
        </label>

        <input
          id={field}
          name={field}
          type={type}
          placeholder={placeholder}
          value={values[field]}
          onChange={(event) => updateField(field, event.target.value)}
          required={required}
          maxLength={field === "phone" ? 20 : undefined}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${field}-error` : undefined}
          className={`${inputClass} ${
            hasError
              ? "border-rose-400 bg-rose-50/20 focus:border-rose-500 focus:ring-rose-500/20"
              : ""
          }`}
        />

        {hasError && (
          <p
            id={`${field}-error`}
            className="flex items-center gap-1 text-xs text-rose-600"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{validationErrors[field]}</span>
          </p>
        )}
      </div>
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`space-y-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8 ${className}`}
    >
      {/* Form Header */}
      <div className="border-b border-slate-100 pb-5">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {isEditMode ? "Edit Delivery Address" : "Delivery Address"}
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          {isEditMode
            ? "Update your recipient details or adjust the map pin for this address."
            : "Select on the map or enter your address details below. Fields with * are required."}
        </p>
      </div>

      {/* Notifications */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-xs sm:text-sm text-rose-800"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs sm:text-sm text-emerald-800"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Section 1: Contact Details */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <User className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Contact Details
          </h3>
        </div>

        {/* Address Label Chips */}
        <div>
          <span className={labelClass}>Address Type</span>
          <div className="flex flex-wrap gap-2 pt-1 pb-3">
            {labelPresets.map((preset) => {
              const Icon = preset.icon;
              const isSelected =
                values.label.toLowerCase() === preset.label.toLowerCase();

              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => updateField("label", preset.label)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {renderInput(
            "recipientName",
            "Recipient Name",
            true,
            "text",
            "e.g. Rahul Sharma",
          )}
          {renderInput(
            "phone",
            "Phone Number",
            true,
            "tel",
            "e.g. 9876543210",
          )}
        </div>
      </section>

      {/* Section 2: Interactive Map Picker */}
      <section className="space-y-4">
        <AddressMapPicker
          latitude={values.latitude}
          longitude={values.longitude}
          onLocationChange={(fields) => {
            for (const [field, value] of Object.entries(fields)) {
              if (value !== undefined) {
                updateField(field as keyof typeof values, value);
              }
            }
          }}
        />
      </section>

      {/* Section 3: Detailed Address Info */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Building2 className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Address Details
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {renderInput(
            "houseBuilding",
            "Flat / House / Building No.",
            true,
            "text",
            "e.g. Flat 402, Sunshine Heights",
          )}
          {renderInput(
            "street",
            "Street / Road",
            false,
            "text",
            "e.g. MG Road",
          )}
          {renderInput(
            "landmark",
            "Landmark",
            false,
            "text",
            "e.g. Near City Mall",
          )}
          {renderInput(
            "locality",
            "Locality / Area",
            false,
            "text",
            "e.g. Sector 14",
          )}
          {renderInput(
            "city",
            "City",
            true,
            "text",
            "e.g. Chandigarh",
          )}
          {renderInput(
            "district",
            "District",
            false,
            "text",
            "e.g. Mohali",
          )}
          {renderInput(
            "state",
            "State",
            true,
            "text",
            "e.g. Punjab",
          )}
          {renderInput(
            "postalCode",
            "Postal Code (PIN)",
            true,
            "text",
            "e.g. 160014",
          )}
          {renderInput(
            "country",
            "Country",
            true,
            "text",
            "India",
          )}
        </div>

        {/* Set as Default Address Option */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-all hover:bg-slate-50">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              id="address-is-default-checkbox"
              checked={values.isDefault}
              onChange={(e) => updateField("isDefault", e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
            <div className="flex-1">
              <span className="text-xs sm:text-sm font-semibold text-slate-900 block">
                Make this my default delivery address
              </span>
              <span className="text-[11px] sm:text-xs text-slate-500 block mt-0.5">
                Automatically use this address for orders, shipping calculation, and checkout.
              </span>
            </div>
            {values.isDefault && (
              <Badge variant="success" size="sm" dot className="shrink-0">
                Default
              </Badge>
            )}
          </label>
        </div>
      </section>


      {/* Action Buttons */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCancel}
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={isSubmitting}
          icon={<Check className="w-4 h-4" />}
          className="w-full sm:w-auto shadow-md shadow-indigo-600/20"
        >
          {isSubmitting
            ? isEditMode
              ? "Updating address..."
              : "Saving address..."
            : isEditMode
              ? "Update address"
              : "Save address"}
        </Button>
      </div>
    </form>
  );
};

export default AddressForm;
