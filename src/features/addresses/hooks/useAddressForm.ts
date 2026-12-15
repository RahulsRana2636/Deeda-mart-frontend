"use client";

import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useAddressStore } from "../store/useAddressStore";
import type { Address, CreateAddressPayload, UpdateAddressPayload } from "../types";

export interface AddressFormValues {
  label: string;
  recipientName: string;
  phone: string;
  houseBuilding: string;
  street: string;
  landmark: string;
  locality: string;
  village: string;
  city: string;
  district: string;
  state: string;
  postalCode: string;
  country: string;
  latitude: string;
  longitude: string;
  isDefault: boolean;
}

const initialValues: AddressFormValues = {
  label: "Home",
  recipientName: "",
  phone: "",
  houseBuilding: "",
  street: "",
  landmark: "",
  locality: "",
  village: "",
  city: "",
  district: "",
  state: "",
  postalCode: "",
  country: "India",
  latitude: "",
  longitude: "",
  isDefault: true,
};

export const useAddressForm = (initialAddress?: Address | null) => {
  const createAddress = useAddressStore((state) => state.createAddress);
  const updateAddress = useAddressStore((state) => state.updateAddress);
  const isCreating = useAddressStore((state) => state.isCreating);
  const isUpdating = useAddressStore((state) => state.isUpdating);
  const error = useAddressStore((state) => state.error);
  const clearError = useAddressStore((state) => state.clearError);

  const isEditMode = Boolean(initialAddress?.id);
  const isSubmitting = isEditMode ? isUpdating : isCreating;

  const [values, setValues] = useState<AddressFormValues>(() => {
    if (initialAddress) {
      return {
        label: initialAddress.label || "Home",
        recipientName: initialAddress.recipientName || "",
        phone: initialAddress.phone || "",
        houseBuilding: initialAddress.houseBuilding || "",
        street: initialAddress.street || "",
        landmark: initialAddress.landmark || "",
        locality: initialAddress.locality || "",
        village: initialAddress.village || "",
        city: initialAddress.city || "",
        district: initialAddress.district || "",
        state: initialAddress.state || "",
        postalCode: initialAddress.postalCode || "",
        country: initialAddress.country || "India",
        latitude: initialAddress.latitude != null ? String(initialAddress.latitude) : "",
        longitude: initialAddress.longitude != null ? String(initialAddress.longitude) : "",
        isDefault: Boolean(initialAddress.isDefault),
      };
    }
    return initialValues;
  });

  const [validationErrors, setValidationErrors] = useState<
    Partial<Record<keyof AddressFormValues, string>>
  >({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (initialAddress) {
      setValues({
        label: initialAddress.label || "Home",
        recipientName: initialAddress.recipientName || "",
        phone: initialAddress.phone || "",
        houseBuilding: initialAddress.houseBuilding || "",
        street: initialAddress.street || "",
        landmark: initialAddress.landmark || "",
        locality: initialAddress.locality || "",
        village: initialAddress.village || "",
        city: initialAddress.city || "",
        district: initialAddress.district || "",
        state: initialAddress.state || "",
        postalCode: initialAddress.postalCode || "",
        country: initialAddress.country || "India",
        latitude: initialAddress.latitude != null ? String(initialAddress.latitude) : "",
        longitude: initialAddress.longitude != null ? String(initialAddress.longitude) : "",
        isDefault: Boolean(initialAddress.isDefault),
      });
      setValidationErrors({});
    } else {
      setValues({ ...initialValues });
    }
  }, [initialAddress]);

  const updateField = (
    field: keyof AddressFormValues,
    value: string | boolean,
  ) => {
    setValues((current) => ({ ...current, [field]: value }));

    setValidationErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });

    setSuccessMessage(null);
    clearError();
  };

  const validate = (): boolean => {
    const nextErrors: Partial<
      Record<keyof AddressFormValues, string>
    > = {};

    const requiredFields: {
      field: keyof Omit<AddressFormValues, "isDefault">;
      label: string;
    }[] = [
      { field: "recipientName", label: "Recipient name" },
      { field: "phone", label: "Phone number" },
      { field: "houseBuilding", label: "House/building" },
      { field: "city", label: "City" },
      { field: "state", label: "State" },
      { field: "postalCode", label: "Postal code" },
    ];

    for (const item of requiredFields) {
      if (!values[item.field].trim()) {
        nextErrors[item.field] = `${item.label} is required.`;
      }
    }

    if (
      values.phone.trim() &&
      !/^[0-9+\-\s()]{7,20}$/.test(values.phone.trim())
    ) {
      nextErrors.phone = "Enter a valid phone number.";
    }

    if (
      values.postalCode.trim() &&
      values.postalCode.trim().length > 20
    ) {
      nextErrors.postalCode = "Postal code must be 20 characters or fewer.";
    }

    const hasLatitude = values.latitude.trim() !== "";
    const hasLongitude = values.longitude.trim() !== "";

    if (hasLatitude !== hasLongitude) {
      nextErrors.latitude =
        "Both latitude and longitude must be provided together.";
    }

    if (hasLatitude) {
      const latitude = Number(values.latitude);

      if (isNaN(latitude) || latitude < -90 || latitude > 90) {
        nextErrors.latitude =
          "Latitude must be a valid number between -90 and 90.";
      }
    }

    if (hasLongitude) {
      const longitude = Number(values.longitude);

      if (isNaN(longitude) || longitude < -180 || longitude > 180) {
        nextErrors.longitude =
          "Longitude must be a valid number between -180 and 180.";
      }
    }

    setValidationErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submit = async (): Promise<boolean> => {
    setSuccessMessage(null);
    clearError();

    if (!validate()) {
      toast.error("Please fill in all required address fields correctly.");
      return false;
    }

    const optionalText = (value: string) =>
      value.trim() || null;

    const payload: CreateAddressPayload = {
      label: values.label.trim() || "Home",
      recipientName: values.recipientName.trim(),
      phone: values.phone.trim(),
      houseBuilding: values.houseBuilding.trim(),
      street: optionalText(values.street),
      landmark: optionalText(values.landmark),
      locality: optionalText(values.locality),
      village: optionalText(values.village),
      city: values.city.trim(),
      district: optionalText(values.district),
      state: values.state.trim(),
      postalCode: values.postalCode.trim(),
      country: values.country.trim() || "India",
      latitude: values.latitude.trim()
        ? Number(values.latitude)
        : null,
      longitude: values.longitude.trim()
        ? Number(values.longitude)
        : null,
      isDefault: values.isDefault,
    };

    try {
      if (initialAddress?.id) {
        await updateAddress(initialAddress.id, payload as UpdateAddressPayload);
        setSuccessMessage("Your address was updated successfully.");
      } else {
        await createAddress(payload);
        setSuccessMessage("Your address was saved successfully.");
        setValues({ ...initialValues });
      }
      setValidationErrors({});
      return true;
    } catch {
      return false;
    }
  };

  const resetForm = () => {
    setValues({ ...initialValues });
    setValidationErrors({});
    setSuccessMessage(null);
    clearError();
  };

  return {
    values,
    updateField,
    validationErrors,
    isCreating,
    isUpdating,
    isSubmitting,
    isEditMode,
    error,
    successMessage,
    submit,
    resetForm,
  };
};
