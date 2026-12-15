export interface Address {
  id: string;
  userId: string;

  label: string;
  recipientName: string;
  phone: string;

  houseBuilding: string;
  street: string | null;
  landmark: string | null;
  locality: string | null;
  village: string | null;

  city: string;
  district: string | null;
  state: string;
  postalCode: string;
  country: string;

  latitude: number | null;
  longitude: number | null;

  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAddressPayload {
  label?: string;
  recipientName: string;
  phone: string;

  houseBuilding: string;
  street?: string | null;
  landmark?: string | null;
  locality?: string | null;
  village?: string | null;

  city: string;
  district?: string | null;
  state: string;
  postalCode: string;
  country?: string;

  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
}

export type UpdateAddressPayload = Partial<CreateAddressPayload>;

export interface CreateAddressResponse {
  success: boolean;
  message: string;
  data: Address;
}

export interface UpdateAddressResponse {
  success: boolean;
  message: string;
  data: Address;
}

export interface DeleteAddressResponse {
  success: boolean;
  message: string;
}
