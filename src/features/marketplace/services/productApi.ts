import api from '@/lib/api-client';
import type { MarketplaceProduct } from '../store/useMarketplaceStore';

export interface ProductApiResponse<T> {
  message?: string;
  data: T;
  products?: T;
  success?: boolean;
}

export const productApi = {
  /**
   * Fetches all products for the marketplace catalog.
   */
  async getAllProducts(): Promise<MarketplaceProduct[]> {
    const response = await api.get<ProductApiResponse<MarketplaceProduct[]>>(
      '/api/products/get-all-products'
    );
    return response.data.products || response.data.data || [];
  },

  /**
   * Fetches a single product by its unique identifier.
   */
  async getProductById(id: string): Promise<MarketplaceProduct> {
    const response = await api.get<ProductApiResponse<MarketplaceProduct>>(
      `/api/products/get-product/${encodeURIComponent(id)}`
    );
    return response.data.data;
  },
};

export default productApi;
