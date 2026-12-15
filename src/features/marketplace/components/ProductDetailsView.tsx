'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Star,
  ShieldCheck,
  Truck,
  RotateCcw,
  Package,
  PackageX,
  Minus,
  Plus,
  ChevronRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Store,
} from 'lucide-react';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import Skeleton from '@/components/ui/Skeleton';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import AddToCartButton from '@/features/cart/components/AddToCartButton';
import { ProductReviewsSection } from '@/features/reviews/components/ProductReviewsSection';
import {
  WishlistButton,
  ProductAlertActions,
  RelatedProductsSection,
  FrequentlyBoughtTogetherSection,
  RecentlyViewedSection,
  useEngagementStore,
} from '@/features/engagement';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useMarketplaceStore, MarketplaceProduct } from '../store/useMarketplaceStore';
import { ProductDetailsOffersPanel } from '@/features/promotions';
import {
  getProductImageRecords,
  formatPrice,
  safeString,
  safeNumber,
} from '@/lib/data-normalizers';
import OptimizedImage from '@/components/ui/OptimizedImage';

export const ProductDetailsView: React.FC = () => {
  const params = useParams();
  const router = useRouter();

  // Resolve ID from dynamic route params (supports both [id] and [productId])
  const rawId = params?.id || params?.productId;
  const productId = Array.isArray(rawId) ? rawId[0] : (rawId as string);

  const { products, fetchProductById, upsertProduct } = useMarketplaceStore();
  const { user, isInitialized: authInitialized } = useAuthStore();
  const recordProductView = useEngagementStore((state) => state.recordProductView);

  const [product, setProduct] = useState<MarketplaceProduct | null>(null);
  const [liveRatingSummary, setLiveRatingSummary] = useState<{
    averageRating: number;
    reviewCount: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);

  // Gallery state
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageErrorMap, setImageErrorMap] = useState<Record<number, boolean>>({});

  // Quantity selector state
  const [quantity, setQuantity] = useState(1);

  // Load product data defensively
  const loadProduct = useCallback(
    async (force = false) => {
      if (!productId) {
        setIsNotFound(true);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      setIsNotFound(false);

      // Check if product is already in memory catalog to reduce perceived latency
      const cached = products.find((p) => p.id === productId);
      if (cached && !force) {
        setProduct(cached);
      }

      try {
        const fetched = await fetchProductById(productId, { force });
        if (!fetched) {
          setIsNotFound(true);
        } else {
          setProduct(fetched);
          setIsNotFound(false);
        }
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : 'Failed to fetch product';
        if (
          errMsg.toLowerCase().includes('not found') ||
          errMsg.toLowerCase().includes('404')
        ) {
          setIsNotFound(true);
        } else if (!cached) {
          // If no cached version exists, surface error
          setError(errMsg);
        }
      } finally {
        setLoading(false);
      }
    },
    [productId, products, fetchProductById]
  );

  // Trigger load when productId changes, resetting state to prevent stale presentation
  useEffect(() => {
    setSelectedImageIndex(0);
    setImageErrorMap({});
    setQuantity(1);
    setProduct(null);
    setLiveRatingSummary(null);
    void loadProduct(false);
  }, [productId, loadProduct]);

  // Update browser document title dynamically
  useEffect(() => {
    if (product?.name) {
      document.title = `${product.name} | Deeda-Mart`;
    } else {
      document.title = 'Product Details | Deeda-Mart';
    }
  }, [product?.name]);

  // Record product view for authenticated & guest recently-viewed history
  useEffect(() => {
    if (!authInitialized || !product?.id) return;
    void recordProductView(product.id, Boolean(user));
  }, [authInitialized, product?.id, user, recordProductView]);

  // Extract all available product image records with alt text & ordering
  const imageRecords = useMemo(() => {
    if (!product) return [];
    return getProductImageRecords(product);
  }, [product]);

  // Pricing calculations
  const rawRetailPrice = safeNumber(product?.price, 0);
  const rawDiscountPrice = safeNumber(product?.discount_price, 0);
  const hasDiscount = rawDiscountPrice > 0 && rawDiscountPrice < rawRetailPrice;
  const activePrice = hasDiscount ? rawDiscountPrice : rawRetailPrice;
  const cutPrice = hasDiscount ? rawRetailPrice : 0;
  const discountPercent = hasDiscount
    ? Math.round(((rawRetailPrice - rawDiscountPrice) / rawRetailPrice) * 100)
    : 0;

  // Stock calculations
  const availableStock =
    product?.available_quantity !== undefined && product?.available_quantity !== null
      ? Number(product.available_quantity)
      : product?.quantity !== undefined && product?.quantity !== null
        ? Math.max(0, Number(product.quantity) - Number(product.reserved_quantity ?? 0))
        : undefined;
  const inStock =
    product?.availability !== 'Out of Stock' &&
    (availableStock === undefined || availableStock > 0);

  // Ratings (strictly dynamic, no static fallbacks)
  const ratingValue =
    liveRatingSummary !== null
      ? liveRatingSummary.averageRating
      : safeNumber(product?.average_rating ?? product?.rating, 0);
  const reviewCount =
    liveRatingSummary !== null
      ? liveRatingSummary.reviewCount
      : safeNumber(product?.review_count ?? product?.numReviews, 0);

  const productName = safeString(product?.name, 'Product Details');
  const brandName = safeString(product?.brand, 'Verified Merchant');
  const categoryName = safeString(product?.category, 'Marketplace');

  // Parse color and size options if present
  const colorsList = useMemo(() => {
    if (!product?.color) return [];
    if (Array.isArray(product.color)) return product.color.filter(Boolean);
    if (typeof product.color === 'string') {
      try {
        const parsed = JSON.parse(product.color);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return product.color.split(',').map((c) => c.trim()).filter(Boolean);
      }
    }
    return [];
  }, [product?.color]);

  const sizesList = useMemo(() => {
    if (!product?.size) return [];
    if (Array.isArray(product.size)) return product.size.filter(Boolean);
    if (typeof product.size === 'string') {
      try {
        const parsed = JSON.parse(product.size);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return product.size.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }
    return [];
  }, [product?.size]);

  // Quantity controls
  const handleQuantityDecrease = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleQuantityIncrease = () => {
    setQuantity((prev) => {
      if (availableStock !== undefined && prev >= availableStock) {
        return prev;
      }
      return prev + 1;
    });
  };

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (isNaN(val) || val < 1) {
      setQuantity(1);
      return;
    }
    if (availableStock !== undefined && val > availableStock) {
      setQuantity(availableStock);
      return;
    }
    setQuantity(val);
  };

  const currentImageRecord = imageRecords[selectedImageIndex] || null;
  const currentImage = currentImageRecord?.imageUrl || null;
  const currentImageAlt = currentImageRecord?.altText || productName;
  const hasValidMainImage = Boolean(currentImage && !imageErrorMap[selectedImageIndex]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <MarketplaceHeader />

      <main className="flex-1 max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center flex-wrap gap-1.5 sm:gap-2 text-xs text-slate-500 mb-5 sm:mb-6"
        >
          <Link
            href="/"
            className="hover:text-indigo-600 font-medium transition-colors inline-flex items-center gap-1"
          >
            <span>Home</span>
          </Link>
          <ChevronRight size={13} className="text-slate-400 shrink-0" />
          <Link
            href="/"
            className="hover:text-indigo-600 font-medium transition-colors"
          >
            Marketplace
          </Link>
          {categoryName && (
            <>
              <ChevronRight size={13} className="text-slate-400 shrink-0" />
              <span className="text-slate-600 font-medium">{categoryName}</span>
            </>
          )}
          <ChevronRight size={13} className="text-slate-400 shrink-0" />
          <span className="text-slate-900 font-semibold truncate max-w-[200px] sm:max-w-xs">
            {loading ? 'Loading...' : productName}
          </span>
        </nav>

        {/* Loading Skeleton State */}
        {loading && !product ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 bg-white rounded-xl border border-slate-200 p-5 sm:p-8 shadow-xs">
            {/* Gallery Skeleton */}
            <div className="lg:col-span-6 space-y-4">
              <Skeleton className="w-full h-80 sm:h-96 md:h-[440px] rounded-xl" />
              <div className="flex gap-3">
                <Skeleton className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg" />
                <Skeleton className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg" />
                <Skeleton className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg" />
              </div>
            </div>

            {/* Info Skeleton */}
            <div className="lg:col-span-6 space-y-4">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-4/5" />
              <Skeleton className="h-5 w-40" />
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <Skeleton className="h-9 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
              <Skeleton className="h-24 w-full rounded-lg" />
              <div className="pt-4 flex gap-4">
                <Skeleton className="h-11 w-32 rounded-lg" />
                <Skeleton className="h-11 flex-1 rounded-lg" />
              </div>
            </div>
          </div>
        ) : isNotFound ? (
          /* 404 / Product Not Found State */
          <div className="max-w-lg mx-auto my-8">
            <EmptyState
              icon={PackageX}
              title="Product Not Found"
              description="The product you are looking for does not exist, has been removed, or the link may be invalid."
              actionLabel="Browse Marketplace"
              actionHref="/"
              actionIcon={<ArrowLeft size={14} />}
            />
          </div>
        ) : error && !product ? (
          /* Network / Server Error State */
          <div className="max-w-md mx-auto my-8">
            <EmptyState
              icon={AlertCircle}
              title="Unable to load product"
              description={error}
              actionLabel="Retry Connection"
              onAction={() => loadProduct(true)}
              actionIcon={<RotateCcw size={14} />}
            />
          </div>
        ) : product ? (
          <>
          {/* Main Product Details Layout */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-8 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              {/* Left Column: Image Gallery */}
              <div className="lg:col-span-6 flex flex-col gap-4">
                {/* Primary Image Viewport */}
                <div className="relative w-full h-80 sm:h-96 md:h-[440px] rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden group">
                  {hasValidMainImage ? (
                    <OptimizedImage
                      src={currentImage!}
                      alt={currentImageAlt}
                      preset="product_detail"
                      priority
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      onError={() => {
                        setImageErrorMap((prev) => ({
                          ...prev,
                          [selectedImageIndex]: true,
                        }));
                      }}
                      className="w-full h-full object-contain p-4 sm:p-6 transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-300 p-8 text-center">
                      <Package size={56} strokeWidth={1.5} />
                      <span className="text-xs font-medium mt-2 text-slate-400">
                        No Image Available
                      </span>
                    </div>
                  )}

                  {/* Category Overlay Tag */}
                  {categoryName && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-xs font-semibold bg-white/95 backdrop-blur-xs text-slate-700 border border-slate-200 shadow-2xs">
                      {categoryName}
                    </span>
                  )}

                  {/* Stock Status Badge */}
                  {!inStock && (
                    <Badge variant="danger" size="md" className="absolute top-3 right-3 font-bold">
                      Out of Stock
                    </Badge>
                  )}
                </div>

                {/* Thumbnail Strip (Rendered when multiple images exist) */}
                {imageRecords.length > 1 && (
                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                    {imageRecords.map((imgRec, index) => {
                      const isSelected = selectedImageIndex === index;
                      const isBroken = Boolean(imageErrorMap[index]);
                      return (
                        <button
                          key={imgRec.id || index}
                          type="button"
                          onClick={() => setSelectedImageIndex(index)}
                          aria-label={`View product image ${index + 1}`}
                          className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-slate-50 overflow-hidden border transition-all cursor-pointer shrink-0 flex items-center justify-center ${
                            isSelected
                              ? 'ring-2 ring-indigo-600 border-indigo-600 shadow-xs'
                              : 'border-slate-200 hover:border-slate-300 opacity-80 hover:opacity-100'
                          }`}
                        >
                          {!isBroken ? (
                            <OptimizedImage
                              src={imgRec.imageUrl}
                              alt={imgRec.altText || `${productName} thumbnail ${index + 1}`}
                              preset="product_thumb"
                              className="w-full h-full object-contain p-1"
                            />
                          ) : (
                            <Package size={20} className="text-slate-300" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Column: Product Information & Controls */}
              <div className="lg:col-span-6 flex flex-col justify-between">
                <div>
                  {/* Brand & Verification */}
                  <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                    <span className="font-semibold text-slate-500 uppercase tracking-wider">
                      {brandName}
                    </span>
                    <Badge variant="success" size="sm" dot>
                      Verified Merchant
                    </Badge>
                  </div>

                  {/* Main Product Title */}
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight mb-3">
                    {productName}
                  </h1>

                  {/* Rating & Reviews */}
                  <a
                    href="#customer-reviews"
                    className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-100 group/rating"
                  >
                    <div className="flex items-center text-amber-400">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={15}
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
                      <>
                        <span className="text-xs font-bold text-slate-800 group-hover/rating:text-indigo-600">
                          {ratingValue.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-500 font-medium group-hover/rating:text-indigo-600 underline-offset-2 group-hover/rating:underline">
                          {reviewCount} verified {reviewCount === 1 ? 'review' : 'reviews'}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">
                        No reviews yet
                      </span>
                    )}
                  </a>

                  {/* Price Block */}
                  <div className="mb-5">
                    <div className="flex items-baseline gap-3 flex-wrap">
                      <span className="text-2xl sm:text-3xl font-black text-slate-900">
                        ₹{formatPrice(activePrice)}
                      </span>
                      {cutPrice > 0 && (
                        <span className="text-base sm:text-lg text-slate-400 line-through">
                          ₹{formatPrice(cutPrice)}
                        </span>
                      )}
                      {discountPercent > 0 && (
                        <Badge variant="success" size="sm" className="font-extrabold">
                          {discountPercent}% OFF
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Inclusive of all taxes • Standard doorstep delivery eligible
                    </p>
                    <ProductAlertActions
                      productId={product.id}
                      inStock={inStock}
                      effectivePrice={activePrice}
                    />
                    <ProductDetailsOffersPanel
                      offers={product.active_offers}
                      currentQuantity={quantity}
                      baseSellingPrice={activePrice}
                    />
                  </div>

                  {/* Stock Availability Indicator */}
                  <div className="mb-5">
                    {inStock ? (
                      <Badge variant="success" size="md" dot>
                        In Stock
                        {availableStock !== undefined && availableStock <= 10
                          ? ` — Only ${availableStock} left in inventory!`
                          : ''}
                      </Badge>
                    ) : (
                      <Badge variant="danger" size="md" dot>
                        Currently Out of Stock
                      </Badge>
                    )}
                  </div>

                  {/* Color Attributes (if present) */}
                  {colorsList.length > 0 && (
                    <div className="mb-4">
                      <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                        Available Colors:
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {colorsList.map((colorItem, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200"
                          >
                            {String(colorItem)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Size Attributes (if present) */}
                  {sizesList.length > 0 && (
                    <div className="mb-5">
                      <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                        Available Sizes:
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {sizesList.map((sizeItem, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200"
                          >
                            {String(sizeItem)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Product Description */}
                  <div className="mb-6 pt-4 border-t border-slate-100">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2">
                      Product Overview
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {product.description ||
                        'No detailed description provided for this product.'}
                    </p>
                  </div>

                  {/* Specifications (Dimensions / Weight if provided) */}
                  {(product.weight || product.height || product.width || product.depth) && (
                    <div className="mb-6 p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-600">
                      <h3 className="font-bold text-slate-800 mb-1.5">
                        Physical Specifications
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                        {product.weight && (
                          <div>
                            <span className="text-slate-400 block">Weight:</span>
                            <span className="font-semibold text-slate-800">{product.weight} kg</span>
                          </div>
                        )}
                        {product.height && (
                          <div>
                            <span className="text-slate-400 block">Height:</span>
                            <span className="font-semibold text-slate-800">{product.height} cm</span>
                          </div>
                        )}
                        {product.width && (
                          <div>
                            <span className="text-slate-400 block">Width:</span>
                            <span className="font-semibold text-slate-800">{product.width} cm</span>
                          </div>
                        )}
                        {product.depth && (
                          <div>
                            <span className="text-slate-400 block">Depth:</span>
                            <span className="font-semibold text-slate-800">{product.depth} cm</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Purchase Controls Section */}
                <div className="pt-6 border-t border-slate-200">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                    {/* Quantity Selector */}
                    <div className="flex items-center">
                      <label htmlFor="product-quantity" className="sr-only">
                        Select Quantity
                      </label>
                      <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white shadow-2xs h-11">
                        <button
                          type="button"
                          onClick={handleQuantityDecrease}
                          disabled={!inStock || quantity <= 1}
                          aria-label="Decrease quantity"
                          className="w-10 h-full flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Minus size={15} />
                        </button>
                        <input
                          id="product-quantity"
                          type="text"
                          inputMode="numeric"
                          value={quantity}
                          onChange={handleQuantityChange}
                          disabled={!inStock}
                          className="w-12 h-full text-center text-sm font-bold text-slate-900 border-x border-slate-200 outline-none focus:bg-indigo-50/30"
                        />
                        <button
                          type="button"
                          onClick={handleQuantityIncrease}
                          disabled={
                            !inStock ||
                            (availableStock !== undefined && quantity >= availableStock)
                          }
                          aria-label="Increase quantity"
                          className="w-10 h-full flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Add to Cart Button */}
                    <AddToCartButton
                      productId={product.id}
                      productName={productName}
                      inStock={inStock}
                      quantity={quantity}
                      size="lg"
                      fullWidth
                      className="flex-1"
                    />

                    {/* Save to Wishlist Button */}
                    <WishlistButton
                      productId={product.id}
                      productName={productName}
                      variant="button"
                      className="shrink-0"
                    />
                  </div>

                  {/* Stock limit cue */}
                  {availableStock !== undefined && quantity >= availableStock && (
                    <p className="text-[11px] text-amber-600 font-medium mt-2">
                      Maximum available inventory selected ({availableStock} units).
                    </p>
                  )}

                  {/* Trust Propositions Banner */}
                  <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-500">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={16} className="text-indigo-600 shrink-0" />
                      <span>100% Genuine Guarantee</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Truck size={16} className="text-indigo-600 shrink-0" />
                      <span>Fast Nationwide Dispatch</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <RotateCcw size={16} className="text-indigo-600 shrink-0" />
                      <span>Easy 7-Day Replacements</span>
                    </div>
                  </div>

                  {/* Seller Shop Card */}
                  {product.shop_id && (
                    <Link
                      href={`/shops/${product.shop_id}`}
                      className="mt-5 p-3.5 rounded-lg bg-slate-50 hover:bg-indigo-50/40 border border-slate-200 flex items-center justify-between gap-3 transition-colors group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-indigo-600 flex items-center justify-center shrink-0">
                          <Store size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">
                            {product.shop?.name || brandName}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {Number(product.shop?.review_count || 0) > 0
                              ? `${Number(product.shop?.average_rating || 0).toFixed(1)}★ Shop Rating • ${product.shop?.review_count} shop reviews`
                              : 'View storefront & shop reviews'}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-indigo-600 shrink-0">
                        Visit Store →
                      </span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>

          <FrequentlyBoughtTogetherSection product={product} />

          <RelatedProductsSection productId={product.id} />

          <RecentlyViewedSection excludeProductId={product.id} limit={4} />

          <ProductReviewsSection
            productId={product.id}
            productName={productName}
            onSummaryUpdated={(summary) => {
              setLiveRatingSummary(summary);
              upsertProduct({
                ...product,
                average_rating: summary.averageRating,
                review_count: summary.reviewCount,
                rating: summary.averageRating,
                numReviews: summary.reviewCount,
              });
            }}
          />
          </>
        ) : null}
      </main>

      <Footer />
    </div>
  );
};

export default ProductDetailsView;
