'use client';

import React from 'react';
import { ShoppingCart, Check } from 'lucide-react';
import { useAddToCart } from '../hooks/useAddToCart';
import Button from '@/components/ui/Button';

export interface AddToCartButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onError'> {
  productId: string;
  productName?: string;
  inStock?: boolean;
  quantity?: number;
  size?: 'sm' | 'md' | 'lg';
  compactSuccessText?: boolean;
  fullWidth?: boolean;
  onSuccess?: () => void;
  onError?: (err: Error) => void;
}

const iconSizes = {
  sm: 14,
  md: 16,
  lg: 18,
};

export const AddToCartButton: React.FC<AddToCartButtonProps> = ({
  productId,
  productName,
  inStock = true,
  quantity = 1,
  size = 'md',
  compactSuccessText = false,
  fullWidth = false,
  className = '',
  disabled,
  onClick,
  onSuccess,
  onError,
  ...props
}) => {
  const { addToCart, isAdding, isSuccess } = useAddToCart({
    productId,
    productName,
    onSuccess,
    onError,
  });

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (onClick) {
      onClick(e);
    }
    await addToCart(e, quantity);
  };

  const isDisabled = disabled || !inStock;
  const iconSize = iconSizes[size];
  const successLabel = compactSuccessText ? 'Added' : 'Added to Cart';

  return (
    <Button
      variant={isSuccess ? 'primary' : !inStock ? 'outline' : 'primary'}
      size={size}
      loading={isAdding}
      disabled={isDisabled}
      icon={
        isSuccess ? (
          <Check size={iconSize} className="shrink-0 stroke-[2.5]" />
        ) : inStock ? (
          <ShoppingCart size={iconSize} className="shrink-0" />
        ) : undefined
      }
      onClick={handleClick}
      aria-label={
        isAdding
          ? 'Adding to cart'
          : isSuccess
          ? successLabel
          : inStock
          ? `Add ${productName || 'product'} to cart`
          : 'Out of Stock'
      }
      className={`${fullWidth ? 'w-full' : ''} ${
        isSuccess ? '!bg-emerald-600 !hover:bg-emerald-700 !border-transparent' : ''
      } ${className}`}
      {...props}
    >
      {isSuccess ? successLabel : inStock ? 'Add to Cart' : 'Out of Stock'}
    </Button>
  );
};

export default AddToCartButton;
