import { create } from "zustand";
import { checkoutApi } from "../services/checkoutApi";
import type {
  CheckoutPreview,
  PaymentMethod,
} from "../types/checkout.types";

interface CheckoutState {
  preview: CheckoutPreview | null;
  loading: boolean;
  error: string | null;
  selectedAddressId: string | null;
  selectedPaymentMethod: PaymentMethod;

  fetchPreview: (
    addressId?: string,
    couponCode?: string,
    redeemLoyaltyPoints?: boolean,
  ) => Promise<void>;
  setSelectedAddressId: (
    addressId: string,
    couponCode?: string,
    redeemLoyaltyPoints?: boolean,
  ) => void;
  setSelectedPaymentMethod: (method: PaymentMethod) => void;
  reset: () => void;
}

const initialState = {
  preview: null,
  loading: false,
  error: null,
  selectedAddressId: null,
  selectedPaymentMethod: "cod" as PaymentMethod,
};

export const useCheckoutStore = create<CheckoutState>((set, get) => ({
  ...initialState,

  fetchPreview: async (
    addressId?: string,
    couponCode?: string,
    redeemLoyaltyPoints?: boolean,
  ) => {
    set({ loading: true, error: null });

    try {
      const activeAddressId =
        addressId && addressId !== "undefined" && addressId !== "null"
          ? addressId
          : undefined;

      const activeCouponCode =
        couponCode && couponCode !== "undefined" && couponCode !== "null"
          ? couponCode.trim().toUpperCase()
          : undefined;

      const preview = await checkoutApi.getPreview(
        activeAddressId,
        activeCouponCode,
        redeemLoyaltyPoints,
      );

      set({
        preview,
        loading: false,
        error: null,
        selectedAddressId: preview.address?.id ?? null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load checkout preview.";
      set({ loading: false, error: message, selectedAddressId: null });
    }
  },

  setSelectedAddressId: (
    addressId: string,
    couponCode?: string,
    redeemLoyaltyPoints?: boolean,
  ) => {
    set({ selectedAddressId: addressId });
    void get().fetchPreview(addressId, couponCode, redeemLoyaltyPoints);
  },

  setSelectedPaymentMethod: (method: PaymentMethod) => {
    set({ selectedPaymentMethod: method });
  },

  reset: () => {
    set({ ...initialState });
  },
}));
