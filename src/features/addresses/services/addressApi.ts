import api from "@/lib/api-client";
import type {
  CreateAddressPayload,
  CreateAddressResponse,
  UpdateAddressPayload,
  UpdateAddressResponse,
  DeleteAddressResponse,
  Address,
} from "../types";

export const createAddress = async (
  payload: CreateAddressPayload,
): Promise<CreateAddressResponse> => {
  const response = await api.post<CreateAddressResponse>(
    "/api/addresses",
    payload,
  );

  return response.data;
};

export const getAddresses = async (): Promise<Address[]> => {
  const response = await api.get<{
    success: boolean;
    message: string;
    data: Address[];
  }>("/api/addresses");

  return response.data.data;
};

export const updateAddress = async (
  addressId: string,
  payload: UpdateAddressPayload,
): Promise<Address> => {
  const response = await api.put<UpdateAddressResponse>(
    `/api/addresses/${addressId}`,
    payload,
  );

  return response.data.data;
};

export const deleteAddress = async (
  addressId: string,
): Promise<void> => {
  await api.delete<DeleteAddressResponse>(`/api/addresses/${addressId}`);
};

export const setDefaultAddress = async (
  addressId: string,
): Promise<Address> => {
  const response = await api.patch<{
    success: boolean;
    message: string;
    data: Address;
  }>(`/api/addresses/${addressId}/default`);

  return response.data.data;
};
