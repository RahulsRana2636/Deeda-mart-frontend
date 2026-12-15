'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '@/features/auth/store/useAuthStore';

export interface UseAddToCartOptions {
  productId: string;
  productName?: string;
  onSuccess?: () => void;
  onError?: (err: Error) => void;
  successDuration?: number;
}

export function useAddToCart({
  productId,
  onSuccess,
  onError,
  successDuration = 1800,
}: UseAddToCartOptions) {
  const [isSuccess, setIsSuccess] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Derive loading state directly from the store for this specific product
  const isAdding = useCartStore((state) =>
    Boolean(productId && state.addingProductIds.includes(productId))
  );

  // Clean up any pending timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const addToCart = useCallback(
    async (e?: React.MouseEvent, quantity = 1): Promise<boolean> => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }

      if (!productId || isAdding) {
        return false;
      }

      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      try {
        await useCartStore.getState().addItem(productId, quantity);

        setIsSuccess(true);
        toast.success('Product added to cart successfully.');

        timerRef.current = setTimeout(() => {
          setIsSuccess(false);
          timerRef.current = null;
        }, successDuration);

        if (onSuccess) {
          onSuccess();
        }
        return true;
      } catch (err: unknown) {
        setIsSuccess(false);
        const error =
          err instanceof Error
            ? err
            : new Error('Unable to add product to cart. Please try again.');

        const errMsg = error.message;

        if (
          errMsg.includes('sign in') ||
          errMsg.includes('Authentication') ||
          errMsg.includes('401')
        ) {
          toast.error('Please sign in to add items to your cart.');
          useAuthStore.getState().openAuthModal?.();
        } else {
          toast.error(errMsg || 'Unable to add product to cart. Please try again.');
        }

        if (onError) {
          onError(error);
        }
        return false;
      }
    },
    [productId, isAdding, successDuration, onSuccess, onError]
  );

  return {
    addToCart,
    isAdding,
    isSuccess,
  };
}

export default useAddToCart;
