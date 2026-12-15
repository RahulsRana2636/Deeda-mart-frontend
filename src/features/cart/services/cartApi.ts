import api from '@/lib/api-client';
import type {
  CartApiResponse,
  CartWithItems,
  CartSummary,
  CartItem,
} from '../types/cart.types';

export const cartApi = {
  async getCart(): Promise<CartWithItems> {
    const response = await api.get<CartApiResponse<CartWithItems>>(
      '/api/cart',
    );

    return response.data.data;
  },

  async getSummary(): Promise<CartSummary> {
    const response = await api.get<CartApiResponse<CartSummary>>(
      '/api/cart/summary',
    );

    return response.data.data;
  },

  async addItem(productId: string, quantity = 1): Promise<CartItem> {
    const response = await api.post<CartApiResponse<CartItem>>(
      '/api/cart/items',
      { productId, quantity },
    );

    return response.data.data;
  },

  async updateQuantity(
    productId: string,
    quantity: number,
  ): Promise<CartItem> {
    const response = await api.patch<CartApiResponse<CartItem>>(
      `/api/cart/items/${encodeURIComponent(productId)}`,
      { quantity },
    );

    return response.data.data;
  },

  async removeItem(productId: string): Promise<void> {
    await api.delete(
      `/api/cart/items/${encodeURIComponent(productId)}`,
    );
  },

  async clearCart(): Promise<void> {
    await api.delete('/api/cart/items');
  },
};
