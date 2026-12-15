'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Flag, Images, MapPin, ShieldCheck, Store, Truck, Award, X } from 'lucide-react';
import api from '@/lib/api-client';
import OptimizedImage from '@/components/ui/OptimizedImage';
import { reviewApi } from '../services/reviewApi';
import { useMarketplaceStore } from '@/features/marketplace/store/useMarketplaceStore';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import ProductCard from '@/features/marketplace/components/ProductCard';
import { StarRatingDisplay } from './StarRating';
import { ReportReviewModal } from './ReportReviewModal';
import type { PaginatedShopReviews } from '../types/review.types';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';

interface ShopGalleryItem {
  id: string;
  image_url: string;
  alt_text?: string | null;
  caption?: string | null;
}

interface PublicShop {
  id: string;
  name: string;
  location?: string | null;
  category?: string | null;
  logo_url?: string | null;
  logo_alt_text?: string | null;
  banner_url?: string | null;
  banner_alt_text?: string | null;
  gallery_images?: ShopGalleryItem[];
  average_rating?: number;
  delivery_rating?: number;
  service_rating?: number;
  review_count?: number;
}

export const ShopProfileView: React.FC = () => {
  const params = useParams();
  const rawId = params?.id;
  const shopId = Array.isArray(rawId) ? rawId[0] : (rawId as string);

  const { user, openAuthModal } = useAuthStore();
  const { products, fetchProducts, isInitialized } = useMarketplaceStore();

  const [shop, setShop] = useState<PublicShop | null>(null);
  const [reviewsData, setReviewsData] = useState<PaginatedShopReviews | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'highest_rating' | 'lowest_rating'>('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [galleryLightbox, setGalleryLightbox] = useState<ShopGalleryItem | null>(null);

  const loadShopAndReviews = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const [shopRes, revRes] = await Promise.all([
        api.get<{ shop: PublicShop }>(`/api/shops/get-shop/${encodeURIComponent(shopId)}`),
        reviewApi.getShopReviews(shopId, { sortBy, page, limit: 8 }),
      ]);
      setShop(shopRes.data.shop);
      setReviewsData(revRes);
    } catch {
      setShop(null);
    } finally {
      setLoading(false);
    }
  }, [shopId, sortBy, page]);

  useEffect(() => {
    void loadShopAndReviews();
  }, [loadShopAndReviews]);

  useEffect(() => {
    if (!isInitialized || products.length === 0) {
      void fetchProducts();
    }
  }, [isInitialized, products.length, fetchProducts]);

  const shopProducts = useMemo(
    () => products.filter((p) => p.shop_id === shopId),
    [products, shopId],
  );

  if (loading && !shop) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
        <Store size={36} className="mx-auto text-slate-300" />
        <h2 className="text-base font-bold text-slate-900">Storefront Not Found</h2>
        <p className="text-xs text-slate-500">This shop may no longer be active.</p>
        <Link href="/">
          <Button size="sm" variant="primary" icon={<ArrowLeft size={14} />}>
            Back to Marketplace
          </Button>
        </Link>
      </div>
    );
  }

  const summary = reviewsData?.summary || {
    shopId: shop.id,
    averageRating: Number(shop.average_rating ?? 0),
    deliveryRating: Number(shop.delivery_rating ?? 0),
    serviceRating: Number(shop.service_rating ?? 0),
    reviewCount: Number(shop.review_count ?? 0),
  };

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-4"
        >
          <ArrowLeft size={14} />
          <span>Back to Marketplace</span>
        </Link>

        {/* Shop Hero & Rating Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          {shop.banner_url && (
            <div className="h-36 sm:h-52 w-full bg-slate-100 overflow-hidden">
              <OptimizedImage
                src={shop.banner_url}
                alt={shop.banner_alt_text || `${shop.name} banner`}
                preset="shop_banner"
                priority
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              {shop.logo_url ? (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden shrink-0">
                  <OptimizedImage
                    src={shop.logo_url}
                    alt={shop.logo_alt_text || `${shop.name} logo`}
                    preset="shop_logo"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <Store size={28} />
                </div>
              )}
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl font-extrabold text-slate-900">{shop.name}</h1>
                  <Badge variant="success" size="sm">
                    <ShieldCheck size={12} className="mr-1" />
                    Verified Storefront
                  </Badge>
                  {shop.category && (
                    <Badge variant="neutral" size="sm">
                      {shop.category}
                    </Badge>
                  )}
                </div>
                {shop.location && (
                  <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                    <MapPin size={13} />
                    <span>{shop.location}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Shop Rating KPIs */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-center">
                <div className="flex items-center justify-center gap-1 text-slate-500 text-[11px] font-semibold">
                  <Store size={12} className="text-indigo-600" />
                  <span>Shop</span>
                </div>
                <p className="text-lg font-black text-slate-900 mt-0.5">
                  {summary.reviewCount > 0 ? summary.averageRating.toFixed(1) : '—'}
                </p>
                <StarRatingDisplay rating={summary.averageRating} size={11} />
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-center">
                <div className="flex items-center justify-center gap-1 text-slate-500 text-[11px] font-semibold">
                  <Truck size={12} className="text-emerald-600" />
                  <span>Delivery</span>
                </div>
                <p className="text-lg font-black text-slate-900 mt-0.5">
                  {summary.reviewCount > 0 ? summary.deliveryRating.toFixed(1) : '—'}
                </p>
                <StarRatingDisplay rating={summary.deliveryRating} size={11} />
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-center">
                <div className="flex items-center justify-center gap-1 text-slate-500 text-[11px] font-semibold">
                  <Award size={12} className="text-amber-500" />
                  <span>Service</span>
                </div>
                <p className="text-lg font-black text-slate-900 mt-0.5">
                  {summary.reviewCount > 0 ? summary.serviceRating.toFixed(1) : '—'}
                </p>
                <StarRatingDisplay rating={summary.serviceRating} size={11} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Storefront Gallery */}
      {shop.gallery_images && shop.gallery_images.length > 0 && (
        <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Images size={18} className="text-indigo-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Storefront Gallery ({shop.gallery_images.length})
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {shop.gallery_images.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setGalleryLightbox(item)}
                className="group relative aspect-4/3 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 cursor-pointer text-left"
              >
                <OptimizedImage
                  src={item.image_url}
                  alt={item.alt_text || `${shop.name} gallery`}
                  preset="shop_gallery"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {item.caption && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-2.5 text-[11px] text-white font-medium truncate">
                    {item.caption}
                  </div>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Shop Feedback & Reviews */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Shop Feedback ({summary.reviewCount})
            </h2>
            <p className="text-xs text-slate-500">
              Verified buyer ratings for overall storefront, delivery experience, and seller service
            </p>
          </div>
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as 'newest' | 'highest_rating' | 'lowest_rating');
              setPage(1);
            }}
            className="h-8 px-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none cursor-pointer"
          >
            <option value="newest">Most Recent</option>
            <option value="highest_rating">Highest Rated</option>
            <option value="lowest_rating">Lowest Rated</option>
          </select>
        </div>

        {!reviewsData || reviewsData.reviews.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No shop reviews yet. Customers can rate this store from their delivered order page.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reviewsData.reviews.map((rev) => (
              <article key={rev.id} className="py-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">{rev.authorName}</span>
                      <Badge variant="success" size="sm">
                        Verified Order
                      </Badge>
                      {rev.isEdited && (
                        <span className="text-[10px] text-slate-400">(Edited)</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      Shop: <StarRatingDisplay rating={rev.shopRating} size={12} />
                    </span>
                    <span>Delivery: {rev.deliveryRating}/5</span>
                    <span>Service: {rev.serviceRating}/5</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {rev.feedback}
                </p>

                {(!user || user.id !== rev.userId) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        openAuthModal();
                        return;
                      }
                      setReportingId(rev.id);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Flag size={12} />
                    <span>Report</span>
                  </button>
                )}
              </article>
            ))}
          </div>
        )}

        {reviewsData && reviewsData.pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-3 border-t border-slate-100">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-xs text-slate-600">
              Page {page} of {reviewsData.pagination.totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= reviewsData.pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </section>

      {/* Storefront Products */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900">
          Products from {shop.name} ({shopProducts.length})
        </h2>
        {shopProducts.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No active products listed by this storefront yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
            {shopProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      <ReportReviewModal
        isOpen={Boolean(reportingId)}
        reviewType="shop"
        reviewId={reportingId}
        onClose={() => setReportingId(null)}
        onReported={() => void loadShopAndReviews()}
      />

      {galleryLightbox && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setGalleryLightbox(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setGalleryLightbox(null)}
              aria-label="Close gallery preview"
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900 cursor-pointer"
            >
              <X size={16} />
            </button>
            <div className="bg-slate-950 max-h-[75vh] flex items-center justify-center">
              <OptimizedImage
                src={galleryLightbox.image_url}
                alt={galleryLightbox.alt_text || shop.name}
                preset="product_zoom"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            {galleryLightbox.caption && (
              <div className="p-3.5 text-xs font-medium text-slate-700 bg-white border-t border-slate-100">
                {galleryLightbox.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
