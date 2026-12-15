'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Star, Package, ShieldCheck } from 'lucide-react';
import { getProductImageRecords, formatPrice, safeString, safeNumber } from '@/lib/data-normalizers';
import OptimizedImage from '@/components/ui/OptimizedImage';
import AddToCartButton from '@/features/cart/components/AddToCartButton';
import Badge from '@/components/ui/Badge';
import { WishlistButton } from '@/features/engagement/components/WishlistButton';
import { ProductCardOfferBadges } from '@/features/promotions';
import type { ProductActiveOfferSummary } from '@/features/promotions/types/promotion.types';

interface Product {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  discount_price?: number | null;
  active_offers?: ProductActiveOfferSummary | null;
  image_url?: string | null;
  image?: string;
  images?: Array<{ image_url?: string; alt_text?: string | null; is_primary?: boolean }> | string[] | string;
  primary_image_alt_text?: string | null;
  category?: string | null;
  brand?: string | null;
  quantity?: number;
  reserved_quantity?: number;
  available_quantity?: number;
  low_stock_threshold?: number;
  availability?: string;
  rating?: number;
  numReviews?: number;
  average_rating?: number;
  review_count?: number;
}

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const router = useRouter();
  const [imageError, setImageError] = useState(false);

  const imageRecords = getProductImageRecords(product);
  const primaryImage = imageRecords[0];
  const imageUrl = primaryImage?.imageUrl || null;
  const hasValidImage = Boolean(imageUrl && !imageError);

  const rawRetailPrice = safeNumber(product.price, 0);
  const rawDiscountPrice = safeNumber(product.discount_price, 0);

  // If discount_price is set, positive and less than retail price, display discount_price as active price and strikethrough retail price
  const hasDiscount = rawDiscountPrice > 0 && rawDiscountPrice < rawRetailPrice;
  const catalogSellingPrice = hasDiscount ? rawDiscountPrice : rawRetailPrice;
  const promoOfferPrice =
    product.active_offers?.bestOfferPrice !== null &&
    product.active_offers?.bestOfferPrice !== undefined &&
    product.active_offers.bestOfferPrice < catalogSellingPrice
      ? product.active_offers.bestOfferPrice
      : null;
  const activePrice = promoOfferPrice ?? catalogSellingPrice;
  const cutPrice = activePrice < rawRetailPrice ? rawRetailPrice : 0;
  const discountPercent =
    cutPrice > 0 ? Math.round(((rawRetailPrice - activePrice) / rawRetailPrice) * 100) : 0;

  const ratingValue = safeNumber(product.average_rating ?? product.rating, 0);
  const reviewCount = safeNumber(product.review_count ?? product.numReviews, 0);
  const effectiveStock =
    product.available_quantity !== undefined && product.available_quantity !== null
      ? Number(product.available_quantity)
      : product.quantity !== undefined && product.quantity !== null
        ? Math.max(0, Number(product.quantity) - Number(product.reserved_quantity ?? 0))
        : undefined;
  const lowThreshold = product.low_stock_threshold ?? 5;
  const inStock =
    product.availability !== 'Out of Stock' &&
    (effectiveStock === undefined || effectiveStock > 0);
  const isLowStock = inStock && effectiveStock !== undefined && effectiveStock <= lowThreshold;
  const categoryName = safeString(product.category);
  const brandName = safeString(product.brand, 'Verified Seller');
  const productName = safeString(product.name, 'Untitled Product');

  const handleCardClick = (e: React.MouseEvent) => {
    // If the click is inside a button or interactive child, don't navigate
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) {
      return;
    }
    router.push(`/products/${product.id}`);
  };

  return (
    <div
      onClick={handleCardClick}
      className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col h-full hover:border-slate-300 hover:shadow-md transition-all group duration-200 cursor-pointer"
    >
      {/* Product Image Container */}
      <Link
        href={`/products/${product.id}`}
        onClick={(e) => e.stopPropagation()}
        aria-label={`View details for ${productName}`}
        className="relative w-full h-48 rounded-md bg-slate-50 flex items-center justify-center overflow-hidden mb-3 border border-slate-100 block"
      >
        {hasValidImage ? (
          <OptimizedImage
            src={imageUrl!}
            alt={primaryImage?.altText || productName}
            preset="product_card"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            onError={() => setImageError(true)}
            className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-300">
            <Package size={36} strokeWidth={1.5} />
            <span className="text-[10px] font-medium mt-1 text-slate-400">No Image</span>
          </div>
        )}

        {/* Category Pill Tag */}
        {categoryName && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-semibold bg-white/95 backdrop-blur-xs text-slate-700 border border-slate-200 shadow-2xs">
            {categoryName}
          </span>
        )}

        {/* Stock Status Badge */}
        {!inStock ? (
          <Badge variant="danger" size="sm" className="absolute top-2 right-2">
            Out of Stock
          </Badge>
        ) : isLowStock ? (
          <Badge variant="warning" size="sm" className="absolute top-2 right-2">
            Only {effectiveStock} left
          </Badge>
        ) : null}

        {/* Wishlist Heart Overlay */}
        <div
          className="absolute bottom-2 right-2 z-10"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <WishlistButton productId={product.id} productName={productName} size="sm" />
        </div>
      </Link>

      {/* Product Info */}
      <div className="flex flex-col flex-1">
        {/* Brand / Merchant */}
        <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 mb-1">
          <span className="font-medium truncate max-w-[120px]">{brandName}</span>
          <span className="inline-flex items-center gap-0.5 text-emerald-600 font-medium shrink-0">
            <ShieldCheck size={12} />
            <span>Verified</span>
          </span>
        </div>

        {/* Product Title */}
        <Link
          href={`/products/${product.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug group-hover:text-indigo-600 transition-colors mb-1.5 cursor-pointer block"
          title={productName}
        >
          {productName}
        </Link>

        {/* Rating */}
        <div className="flex items-center gap-1.5 mb-2">
          <div className="flex items-center text-amber-400">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                size={12}
                fill={reviewCount > 0 && i < Math.round(ratingValue) ? 'currentColor' : 'none'}
                className={
                  reviewCount > 0 && i < Math.round(ratingValue)
                    ? 'text-amber-400'
                    : 'text-slate-200'
                }
              />
            ))}
          </div>
          {reviewCount > 0 ? (
            <span className="text-[11px] text-slate-600 font-medium">
              {ratingValue.toFixed(1)} ({reviewCount})
            </span>
          ) : (
            <span className="text-[11px] text-slate-400 font-medium">No reviews yet</span>
          )}
        </div>

        {/* Price Section */}
        <div className="mt-auto pt-2 border-t border-slate-100 flex items-baseline justify-between gap-2 mb-3">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold text-slate-900">
                ₹{formatPrice(activePrice)}
              </span>
              {cutPrice > 0 && (
                <span className="text-xs text-slate-400 line-through">
                  ₹{formatPrice(cutPrice)}
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-500">Free delivery available</p>
            <ProductCardOfferBadges offers={product.active_offers} />
          </div>

          {discountPercent > 0 && (
            <Badge variant="success" size="sm" className="shrink-0 font-bold">
              {discountPercent}% OFF
            </Badge>
          )}
        </div>

        {/* Action Button */}
        <div onClick={(e) => e.stopPropagation()}>
          <AddToCartButton
            productId={product.id}
            productName={productName}
            inStock={inStock}
            quantity={1}
            size="sm"
            compactSuccessText
            fullWidth
          />
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
