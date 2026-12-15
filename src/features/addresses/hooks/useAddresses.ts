"use client";

import { useEffect } from "react";
import { useAddressStore } from "../store/useAddressStore";

export const useAddresses = () => {
  const addresses = useAddressStore((state) => state.addresses);
  const isFetching = useAddressStore((state) => state.isFetching);
  const fetchError = useAddressStore((state) => state.fetchError);
  const fetchAddresses = useAddressStore((state) => state.fetchAddresses);
  const setDefaultAddress = useAddressStore((state) => state.setDefaultAddress);
  const isSettingDefault = useAddressStore((state) => state.isSettingDefault);
  const settingDefaultId = useAddressStore((state) => state.settingDefaultId);

  useEffect(() => {
    void fetchAddresses().catch(() => {});
  }, [fetchAddresses]);

  return {
    addresses,
    isFetching,
    fetchError,
    refetch: fetchAddresses,
    setDefaultAddress,
    isSettingDefault,
    settingDefaultId,
  };
};

export default useAddresses;
