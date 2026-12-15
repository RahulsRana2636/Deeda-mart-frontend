import { create } from "zustand";
import { toast } from "react-toastify";
import {
  createAddress as createAddressApi,
  getAddresses as getAddressesApi,
  setDefaultAddress as setDefaultAddressApi,
  updateAddress as updateAddressApi,
  deleteAddress as deleteAddressApi,
} from "../services/addressApi";
import type { Address, CreateAddressPayload, UpdateAddressPayload } from "../types";
import { getApiErrorMessage } from "@/lib/api-client";

interface AddressState {
  addresses: Address[];
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  error: string | null;
  lastCreatedAddress: Address | null;

  isFetching: boolean;
  fetchError: string | null;
  hasFetched: boolean;

  isSettingDefault: boolean;
  settingDefaultId: string | null;

  fetchAddresses: () => Promise<void>;
  createAddress: (payload: CreateAddressPayload) => Promise<Address>;
  updateAddress: (addressId: string, payload: UpdateAddressPayload) => Promise<Address>;
  deleteAddress: (addressId: string) => Promise<void>;
  setDefaultAddress: (addressId: string) => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  addresses: [] as Address[],
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  error: null as string | null,
  lastCreatedAddress: null as Address | null,

  isFetching: false,
  fetchError: null,
  hasFetched: false,

  isSettingDefault: false,
  settingDefaultId: null as string | null,
};

export const useAddressStore = create<AddressState>((set) => ({
  ...initialState,

  createAddress: async (payload) => {
    set({ isCreating: true, error: null });

    try {
      const response = await createAddressApi(payload);
      const address = response.data;

      set((state) => {
        const isNewDefault = Boolean(address.isDefault) || state.addresses.length === 0;
        const normalizedExisting = state.addresses
          .filter((item) => item.id !== address.id)
          .map((item) => (isNewDefault ? { ...item, isDefault: false } : item));

        const newAddress = isNewDefault ? { ...address, isDefault: true } : address;

        return {
          addresses: [...normalizedExisting, newAddress],
          lastCreatedAddress: newAddress,
          isCreating: false,
          error: null,
        };
      });

      toast.success("Address added successfully!");
      return address;
    } catch (error: unknown) {
      const message = getApiErrorMessage(
        error,
        "Unable to save your address. Please try again.",
      );

      set({ isCreating: false, error: message });
      toast.error(message);
      throw error;
    }
  },

  updateAddress: async (addressId, payload) => {
    set({ isUpdating: true, error: null });

    try {
      const updated = await updateAddressApi(addressId, payload);

      set((state) => ({
        addresses: state.addresses.map((item) =>
          item.id === addressId ? updated : item,
        ),
        isUpdating: false,
        error: null,
      }));

      toast.success("Address updated successfully!");
      return updated;
    } catch (error: unknown) {
      const message = getApiErrorMessage(
        error,
        "Unable to update your address. Please try again.",
      );

      set({ isUpdating: false, error: message });
      toast.error(message);
      throw error;
    }
  },

  deleteAddress: async (addressId) => {
    set({ isDeleting: true, error: null });

    try {
      await deleteAddressApi(addressId);

      set((state) => ({
        addresses: state.addresses.filter((item) => item.id !== addressId),
        isDeleting: false,
        error: null,
      }));

      toast.success("Address deleted successfully!");
    } catch (error: unknown) {
      const message = getApiErrorMessage(
        error,
        "Unable to delete this address. Please try again.",
      );

      set({ isDeleting: false, error: message });
      toast.error(message);
      throw error;
    }
  },

  clearError: () => set({ error: null }),

  reset: () => set(initialState),

  fetchAddresses: async () => {
    set({ isFetching: true, fetchError: null });

    try {
      const addresses = await getAddressesApi();

      set({
        addresses,
        isFetching: false,
        fetchError: null,
        hasFetched: true,
      });
    } catch (error: unknown) {
      set({
        isFetching: false,
        hasFetched: true,
        fetchError: getApiErrorMessage(
          error,
          "Unable to fetch your saved addresses.",
        ),
      });
    }
  },

  setDefaultAddress: async (addressId: string) => {
    set({ isSettingDefault: true, settingDefaultId: addressId, error: null });

    try {
      const updatedAddress = await setDefaultAddressApi(addressId);

      set((state) => ({
        addresses: state.addresses.map((address) => ({
          ...address,
          isDefault: address.id === updatedAddress.id,
        })),
        isSettingDefault: false,
        settingDefaultId: null,
      }));

      toast.success("Default address updated!");
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "Failed to update default address.",
      );

      set({
        error: message,
        isSettingDefault: false,
        settingDefaultId: null,
      });
      toast.error(message);
    }
  },
}));
