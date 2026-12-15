'use client';

import React from 'react';
import { Heart } from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useEngagementStore } from '../store/useEngagementStore';

interface WishlistButtonProps {
  productId: string;
  productName?: string;
  variant?: 'icon' | 'button';
  size?: 'sm' | 'md';
  className?: string;
}

export const WishlistButton: React.FC<WishlistButtonProps> = ({
  productId,
  productName,
  variant = 'icon',
  size = 'md',
  className = '',
}) => {
  const { user, openAuthModal } = useAuthStore();
  const { wishlistIds, togglingWishlistIds, toggleWishlist } = useEngagementStore();

  const isWishlisted = wishlistIds.includes(productId);
  const isToggling = togglingWishlistIds.includes(productId);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      openAuthModal();
      return;
    }
    await toggleWishlist(productId, productName);
  };

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={isToggling}
        aria-label={isWishlisted ? `Remove ${productName || 'item'} from wishlist` : `Save ${productName || 'item'} to wishlist`}
        aria-pressed={isWishlisted}
        className={`inline-flex items-center justify-center gap-2 px-4 h-11 rounded-lg border text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
          isWishlisted
            ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
            : 'bg-white border-slate-300 text-slate-700 hover:border-rose-300 hover:text-rose-600'
        } ${className}`}
      >
        <Heart
          size={16}
          className={isWishlisted ? 'fill-rose-500 text-rose-500' : ''}
        />
        <span>{isWishlisted ? 'Wishlisted' : 'Save to Wishlist'}</span>
      </button>
    );
  }

  const iconSize = size === 'sm' ? 14 : 16;

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isToggling}
      aria-label={isWishlisted ? `Remove ${productName || 'item'} from wishlist` : `Save ${productName || 'item'} to wishlist`}
      aria-pressed={isWishlisted}
      title={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
      className={`p-1.5 rounded-full border shadow-2xs transition-all cursor-pointer disabled:opacity-60 ${
        isWishlisted
          ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
          : 'bg-white/95 border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200'
      } ${className}`}
    >
      <Heart
        size={iconSize}
        className={isWishlisted ? 'fill-rose-500 text-rose-500' : ''}
      />
    </button>
  );
};

export default WishlistButton;
