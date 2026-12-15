'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Heart,
  Trash2,
  ShoppingCart,
  Bell,
  TrendingDown,
  Package,
  ArrowRight,
  Check,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useCartStore } from '@/features/cart/store/useCartStore';
import { useEngagementStore } from '../store/useEngagementStore';
import { formatPrice, getProductImageUrl } from '@/lib/data-normalizers';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { RecentlyViewedSection } from './RecentlyViewedSection';
import { RecommendedProductsSection } from './RecommendedProductsSection';
import { toast } from 'react-toastify';

export const WishlistPageView: React.FC = () => {
  const { user, isInitialized, openAuthModal } = useAuthStore();
  const { addItem } = useCartStore();
  const {
    wishlistItems,
    wishlistLoading,
    fetchWishlist,
    removeFromWishlist,
    updateWishlistPrefs,
  } = useEngagementStore();

  const [movingIds, setMovingIds] = useState<string[]>([]);
  const [movedIds, setMovedIds] = useState<string[]>([]);

  useEffect(() => {
    if (isInitialized && user) {
      void fetchWishlist();
    }
  }, [isInitialized, user, fetchWishlist]);

  const handleMoveToCart = async (productId: string, productName: string) => {
    if (movingIds.includes(productId)) return;
    setMovingIds((prev) => [...prev, productId]);
    try {
      await addItem(productId, 1);
      setMovedIds((prev) => [...prev, productId]);
      toast.success(`${productName} added to cart`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to add item to cart');
    } finally {
      setMovingIds((prev) => prev.filter((id) => id !== productId));
    }
  };

  if (isInitialized && !user) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-8 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-3">
          <Heart size={22} />
        </div>
        <h1 className="text-lg font-bold text-slate-900 mb-1">Sign in to view your Wishlist</h1>
        <p className="text-xs text-slate-500 mb-5">
          Save favorite products, track price drops, and get instant back-in-stock alerts across devices.
        </p>
        <button
          type="button"
          onClick={openAuthModal}
          className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Heart size={20} className="text-rose-500 fill-rose-500" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              My Wishlist
            </h1>
            {wishlistItems.length > 0 && (
              <Badge variant="neutral" size="sm">
                {wishlistItems.length} {wishlistItems.length === 1 ? 'item' : 'items'}
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage saved items and toggle automated price-drop or restock alerts.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <span>Continue Shopping</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {/* Wishlist Grid */}
      {wishlistLoading && wishlistItems.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : wishlistItems.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here and receive automatic price-drop notifications."
          actionLabel="Explore Marketplace"
          actionHref="/"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {wishlistItems.map((item) => {
            const p = item.product;
            const imgUrl = getProductImageUrl(p);
            const inStock =
              p.availability !== 'Out of Stock' && p.available_quantity > 0;
            const hasRetailDiscount =
              Number(p.discount_price || 0) > 0 && Number(p.discount_price) < Number(p.price);
            const isMoving = movingIds.includes(item.productId);
            const isMoved = movedIds.includes(item.productId);

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-2xs hover:border-slate-300 transition-all"
              >
                <div>
                  <Link
                    href={`/products/${p.id}`}
                    className="relative w-full h-44 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden mb-3 block"
                  >
                    {imgUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={imgUrl}
                        alt={p.name}
                        className="w-full h-full object-contain p-2"
                      />
                    ) : (
                      <Package size={32} className="text-slate-300" />
                    )}

                    {!inStock ? (
                      <Badge variant="danger" size="sm" className="absolute top-2 right-2">
                        Out of Stock
                      </Badge>
                    ) : item.priceDropAmount > 0 ? (
                      <Badge variant="success" size="sm" className="absolute top-2 right-2">
                        Price Dropped ₹{formatPrice(item.priceDropAmount)}
                      </Badge>
                    ) : null}
                  </Link>

                  <div className="flex items-start justify-between gap-2 mb-1">
                    <Link
                      href={`/products/${p.id}`}
                      className="text-sm font-bold text-slate-900 hover:text-indigo-600 line-clamp-2"
                    >
                      {p.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void removeFromWishlist(item.productId)}
                      aria-label={`Remove ${p.name} from wishlist`}
                      title="Remove from Wishlist"
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {p.shop?.name && (
                    <p className="text-[11px] text-slate-500 mb-2">Sold by {p.shop.name}</p>
                  )}

                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-base font-extrabold text-slate-900">
                      ₹{formatPrice(p.effectivePrice)}
                    </span>
                    {hasRetailDiscount && (
                      <span className="text-xs text-slate-400 line-through">
                        ₹{formatPrice(p.price)}
                      </span>
                    )}
                    {item.priceDropAmount > 0 && (
                      <span className="text-[11px] font-semibold text-emerald-600">
                        ({item.priceDropPercent}% lower since saved)
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3">
                  {/* Alert Toggles */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={item.notifyPriceDrop}
                        onChange={() =>
                          void updateWishlistPrefs(item.productId, {
                            notifyPriceDrop: !item.notifyPriceDrop,
                          })
                        }
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <TrendingDown size={12} className="text-indigo-600" />
                      <span>Price Drop Alert</span>
                    </label>

                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={item.notifyBackInStock}
                        onChange={() =>
                          void updateWishlistPrefs(item.productId, {
                            notifyBackInStock: !item.notifyBackInStock,
                          })
                        }
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <Bell size={12} className="text-amber-600" />
                      <span>Restock Alert</span>
                    </label>
                  </div>

                  {/* Move to Cart */}
                  <button
                    type="button"
                    disabled={!inStock || isMoving}
                    onClick={() => void handleMoveToCart(item.productId, p.name)}
                    className={`w-full h-9.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isMoved
                        ? 'bg-emerald-600 text-white'
                        : inStock
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {isMoved ? (
                      <>
                        <Check size={14} />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart size={14} />
                        <span>{isMoving ? 'Adding...' : inStock ? 'Move to Cart' : 'Out of Stock'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RecentlyViewedSection limit={4} />
      <RecommendedProductsSection
        limit={4}
        excludeIds={wishlistItems.map((i) => i.productId)}
      />
    </div>
  );
};

export default WishlistPageView;
