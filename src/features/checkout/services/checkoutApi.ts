import api, { getApiErrorMessage } from "@/lib/api-client";
import type {
  CheckoutApiResponse,
  CheckoutPreview,
} from "../types/checkout.types";

export const checkoutApi = {
  /**
   * Fetches the checkout preview including live product stock validation,
   * delivery address, and calculated totals.
   * If addressId is omitted, the backend automatically uses the user's default address.
   */
  async getPreview(
    addressId?: string,
    couponCode?: string,
    redeemLoyaltyPoints?: boolean,
  ): Promise<CheckoutPreview> {
    try {
      const params: Record<string, string> = {};
      if (addressId) params.addressId = addressId;
      if (couponCode) params.couponCode = couponCode.trim().toUpperCase();
      if (redeemLoyaltyPoints) params.redeemLoyaltyPoints = "true";

      const response = await api.get<CheckoutApiResponse<CheckoutPreview>>(
        "/api/checkout/preview",
        {
          params: Object.keys(params).length > 0 ? params : undefined,
        },
      );

      return response.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, "Failed to load checkout preview."));
    }
  },
};
