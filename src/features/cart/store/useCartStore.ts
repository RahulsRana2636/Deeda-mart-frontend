
import { create } from 'zustand';
import { toast } from 'react-toastify';
import { cartApi } from '../services/cartApi';
import type { CartWithItems } from '../types/cart.types';

interface CartState {
  cart: CartWithItems | null;
  loading: boolean;
  requiresAuth: boolean;
  addingProductIds: string[];
  updatingProductIds: string[];
  removingProductIds: string[];
  error: string | null;

  fetchCart: () => Promise<void>;
  addItem: (productId: string, quantity?: number) => Promise<void>;
  updateQuantity: (
    productId: string,
    quantity: number,
  ) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  resetCart: () => void;
}

const getErrorMessage = (error: unknown): string => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (
      error as {
        response?: {
          status?: number;
          data?: { message?: string };
        };
      }
    ).response;

    return response?.data?.message ?? 'Unable to update your cart.';
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';
};

export const useCartStore = create<CartState>((set, get) => ({
  cart: null,
  loading: false,
  requiresAuth: false,
  addingProductIds: [],
  updatingProductIds: [],
  removingProductIds: [],
  error: null,

  fetchCart: async () => {
    set({ loading: true, error: null });

    try {
      const cart = await cartApi.getCart();
      set({ cart, loading: false, requiresAuth: false, error: null });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'response' in error) {
        const response = (error as { response?: { status?: number } }).response;
        if (response?.status === 401) {
          set({
            cart: null,
            loading: false,
            requiresAuth: true,
            error: null,
          });
          return;
        }
      }

      set({
        loading: false,
        error: getErrorMessage(error),
      });
    }
  },

  addItem: async (productId: string, quantity = 1) => {
    if (!productId || get().addingProductIds.includes(productId)) {
      return;
    }

    set((state) => ({
      addingProductIds: [...state.addingProductIds, productId],
      error: null,
    }));

    try {
      await cartApi.addItem(productId, quantity);
      await get().fetchCart();
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'response' in error) {
        const response = (error as { response?: { status?: number } }).response;
        if (response?.status === 401) {
          set({ requiresAuth: true });
          throw new Error('Please sign in to add items to your cart.');
        }
      }
      const message = getErrorMessage(error);
      set({ error: message });
      throw new Error(message);
    } finally {
      set((state) => ({
        addingProductIds: state.addingProductIds.filter(
          (id) => id !== productId,
        ),
      }));
    }
  },

  updateQuantity: async (productId, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;

    set((state) => ({
      updatingProductIds: [
        ...state.updatingProductIds.filter((id) => id !== productId),
        productId,
      ],
      error: null,
    }));

    try {
      await cartApi.updateQuantity(productId, quantity);
      await get().fetchCart();
    } catch (error) {
      const msg = getErrorMessage(error);
      set({ error: msg });
      toast.error(msg || 'Failed to update quantity.');
    } finally {
      set((state) => ({
        updatingProductIds: state.updatingProductIds.filter(
          (id) => id !== productId,
        ),
      }));
    }
  },

  removeItem: async (productId) => {
    set((state) => ({
      removingProductIds: [
        ...state.removingProductIds,
        productId,
      ],
      error: null,
    }));

    try {
      await cartApi.removeItem(productId);
      await get().fetchCart();
      toast.success('Item removed from cart.');
    } catch (error) {
      const msg = getErrorMessage(error);
      set({ error: msg });
      toast.error(msg || 'Failed to remove item from cart.');
    } finally {
      set((state) => ({
        removingProductIds: state.removingProductIds.filter(
          (id) => id !== productId,
        ),
      }));
    }
  },

  clearCart: async () => {
    set({ error: null });

    try {
      await cartApi.clearCart();
      await get().fetchCart();
      toast.success('Cart cleared successfully.');
    } catch (error) {
      const msg = getErrorMessage(error);
      set({ error: msg });
      toast.error(msg || 'Failed to clear cart.');
    }
  },

  resetCart: () => {
    set({
      cart: null,
      loading: false,
      addingProductIds: [],
      updatingProductIds: [],
      removingProductIds: [],
      error: null,
      requiresAuth: false,
    });
  },
}));
