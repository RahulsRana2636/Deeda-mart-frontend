"use client";

import { useMemo } from "react";
import { useAddressStore } from "../store/useAddressStore";
import type { Address } from "../types";

export const useDefaultAddress = () => {
  const addresses = useAddressStore((state) => state.addresses);
  const setDefaultAddress = useAddressStore((state) => state.setDefaultAddress);
  const isSettingDefault = useAddressStore((state) => state.isSettingDefault);
  const settingDefaultId = useAddressStore((state) => state.settingDefaultId);

  const defaultAddress = useMemo<Address | null>(
    () => addresses.find((addr) => addr.isDefault) ?? null,
    [addresses],
  );

  return {
    defaultAddress,
    setDefaultAddress,
    isSettingDefault,
    settingDefaultId,
  };
};

export default useDefaultAddress;
