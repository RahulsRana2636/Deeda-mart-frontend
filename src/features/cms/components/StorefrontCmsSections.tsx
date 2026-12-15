'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Tag,
  Truck,
} from 'lucide-react';
import OptimizedImage from '@/components/ui/OptimizedImage';
import { cmsApi } from '../services/cmsApi';
import type {
  CmsBanner,
  CmsBannerTheme,
  CmsFeaturedCategory,
  CmsFeaturedShop,
} from '../types/cms.types';

const THEME_CLASSES: Record<CmsBannerTheme, string> = {
  indigo: 'from-slate-900 via-indigo-950 to-slate-900 text-white border-slate-800',
  dark: 'from-slate-950 via-slate-900 to-zinc-900 text-white border-slate-800',
  light: 'from-indigo-50 via-white to-sky-50 text-slate-900 border-indigo-100',
  amber: 'from-amber-900 via-orange-900 to-rose-900 text-white border-amber-800/60',
  emerald: 'from-emerald-950 via-teal-900 to-slate-900 text-white border-emerald-800/60',
  rose: 'from-rose-950 via-purple-950 to-slate-900 text-white border-rose-800/60',
};

export const HomepageBannerCarousel: React.FC<{ banners: CmsBanner[] }> = ({ banners }) => {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % banners.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (!banners || banners.length === 0) {
    return (
      <div className="mb-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-xl p-6 md:p-8 text-white relative overflow-hidden shadow-xs border border-slate-800">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 mb-3">
            <Sparkles size={13} className="text-indigo-400" />
            Direct Marketplace &amp; Bulk Sourcing
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mb-2 leading-tight">
            Verified Suppliers &amp; Everyday Essentials
          </h1>
          <p className="text-slate-300 text-xs md:text-sm leading-relaxed mb-4">
            Explore curated products from registered retail storefronts and wholesale partners with transparent pricing, faceted discovery, and buyer protection.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-300">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
              Verified Merchant Guarantee
            </span>
            <span className="flex items-center gap-1.5">
              <Truck size={15} className="text-indigo-400 shrink-0" />
              Nationwide Fast Dispatch
            </span>
            <span className="flex items-center gap-1.5">
              <PackageCheck size={15} className="text-sky-400 shrink-0" />
              100% Genuine Items
            </span>
          </div>
        </div>
      </div>
    );
  }

  const current = banners[activeIndex % banners.length];
  const isLight = current.themeVariant === 'light';
  const themeClass = THEME_CLASSES[current.themeVariant] || THEME_CLASSES.indigo;

  return (
    <section
      aria-label="Homepage highlights"
      className={`mb-6 rounded-2xl border bg-gradient-to-r ${themeClass} relative overflow-hidden shadow-sm`}
    >
      {current.desktopImageUrl && (
        <div className="absolute inset-0">
          <OptimizedImage
            src={current.desktopImageUrl}
            alt={current.imageAltText || current.title}
            preset="hero_banner_desktop"
            priority
            className={`w-full h-full object-cover ${current.mobileImageUrl ? 'hidden sm:block' : ''}`}
          />
          {current.mobileImageUrl && (
            <OptimizedImage
              src={current.mobileImageUrl}
              alt={current.imageAltText || current.title}
              preset="hero_banner_mobile"
              priority
              className="w-full h-full object-cover sm:hidden"
            />
          )}
          <div
            className={`absolute inset-0 ${
              isLight
                ? 'bg-gradient-to-r from-white/95 via-white/80 to-white/30'
                : 'bg-gradient-to-r from-slate-950/90 via-slate-900/70 to-slate-900/25'
            }`}
          />
        </div>
      )}

      <div
        className={`relative z-10 p-6 md:p-9 min-h-[210px] flex flex-col justify-center ${
          current.textAlignment === 'center'
            ? 'items-center text-center mx-auto max-w-2xl'
            : current.textAlignment === 'right'
              ? 'items-end text-right ml-auto max-w-2xl'
              : 'items-start text-left max-w-2xl'
        }`}
      >
        {current.badgeText && (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold mb-3 border ${
              isLight
                ? 'bg-indigo-100 text-indigo-700 border-indigo-200'
                : 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30'
            }`}
          >
            <Sparkles size={12} />
            {current.badgeText}
          </span>
        )}

        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight leading-tight mb-2">
          {current.title}
        </h1>

        {current.subtitle && (
          <p
            className={`text-xs md:text-sm leading-relaxed mb-4 ${
              isLight ? 'text-slate-600' : 'text-slate-200/95'
            }`}
          >
            {current.subtitle}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {current.ctaUrl && (
            <Link
              href={current.ctaUrl}
              onClick={() => void cmsApi.trackBannerClick(current.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
            >
              <span>{current.ctaLabel || 'Explore Now'}</span>
              <ArrowRight size={14} />
            </Link>
          )}
          <div
            className={`flex flex-wrap items-center gap-3 text-[11px] font-medium ${
              isLight ? 'text-slate-600' : 'text-slate-300'
            }`}
          >
            <span className="flex items-center gap-1">
              <ShieldCheck size={13} className="text-emerald-400" />
              Verified Sellers
            </span>
            <span className="flex items-center gap-1">
              <Truck size={13} className="text-indigo-400" />
              Tracked Delivery
            </span>
          </div>
        </div>
      </div>

      {banners.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={() => setActiveIndex((prev) => (prev - 1 + banners.length) % banners.length)}
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-slate-900/50 hover:bg-slate-900/80 text-white items-center justify-center cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={() => setActiveIndex((prev) => (prev + 1) % banners.length)}
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-slate-900/50 hover:bg-slate-900/80 text-white items-center justify-center cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
          <div className="absolute bottom-3 right-5 z-20 flex items-center gap-1.5">
            {banners.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export const PromotionalBannersSection: React.FC<{ banners: CmsBanner[] }> = ({ banners }) => {
  if (!banners || banners.length === 0) return null;

  return (
    <section className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Promotional highlights">
      {banners.map((banner) => {
        const themeClass = THEME_CLASSES[banner.themeVariant] || THEME_CLASSES.emerald;
        const isLight = banner.themeVariant === 'light';
        return (
          <div
            key={banner.id}
            className={`rounded-xl border bg-gradient-to-r ${themeClass} relative overflow-hidden p-5 flex items-center justify-between gap-4 shadow-xs`}
          >
            {banner.desktopImageUrl && (
              <div className="absolute inset-0">
                <OptimizedImage
                  src={banner.desktopImageUrl}
                  alt={banner.imageAltText || banner.title}
                  preset="promo_banner"
                  className="w-full h-full object-cover"
                />
                <div
                  className={`absolute inset-0 ${
                    isLight ? 'bg-white/85' : 'bg-slate-950/75'
                  }`}
                />
              </div>
            )}
            <div className="relative z-10 space-y-1 max-w-md">
              {banner.badgeText && (
                <span className="inline-block px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-[10px] font-bold uppercase tracking-wider">
                  {banner.badgeText}
                </span>
              )}
              <h3 className="text-base font-extrabold">{banner.title}</h3>
              {banner.subtitle && (
                <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-200/90'}`}>
                  {banner.subtitle}
                </p>
              )}
            </div>
            {banner.ctaUrl && (
              <Link
                href={banner.ctaUrl}
                onClick={() => void cmsApi.trackBannerClick(banner.id)}
                className="relative z-10 shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold shadow-xs"
              >
                <span>{banner.ctaLabel || 'View'}</span>
                <ArrowRight size={13} />
              </Link>
            )}
          </div>
        );
      })}
    </section>
  );
};

export const FeaturedCategoriesSection: React.FC<{
  categories: CmsFeaturedCategory[];
  onSelectCategory: (categoryName: string) => void;
}> = ({ categories, onSelectCategory }) => {
  if (!categories || categories.length === 0) return null;

  return (
    <section className="mb-6" aria-label="Featured categories">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Tag size={15} className="text-indigo-600" />
          <h2 className="text-sm sm:text-base font-bold text-slate-900">Featured Categories</h2>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {categories.map((item) => {
          const img = item.coverImageUrl || item.categoryImageUrl;
          const label = item.customTitle || item.categoryName;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectCategory(item.categoryName)}
              className="group text-left bg-white border border-slate-200 hover:border-indigo-300 rounded-xl overflow-hidden shadow-2xs hover:shadow-sm transition-all cursor-pointer flex flex-col"
            >
              <div className="h-24 w-full bg-gradient-to-br from-indigo-50 to-slate-100 relative overflow-hidden flex items-center justify-center">
                {img ? (
                  <OptimizedImage
                    src={img}
                    alt={item.imageAltText || label}
                    preset="category_tile"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <Tag size={22} className="text-indigo-400" />
                )}
                {item.badgeText && (
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[9px] font-bold">
                    {item.badgeText}
                  </span>
                )}
              </div>
              <div className="p-2.5">
                <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">
                  {label}
                </p>
                {item.productsCount !== undefined && (
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {item.productsCount} {item.productsCount === 1 ? 'item' : 'items'}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const FeaturedShopsSection: React.FC<{ shops: CmsFeaturedShop[] }> = ({ shops }) => {
  if (!shops || shops.length === 0) return null;

  return (
    <section className="mb-6" aria-label="Featured shops">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Store size={15} className="text-indigo-600" />
          <h2 className="text-sm sm:text-base font-bold text-slate-900">Featured Storefronts</h2>
        </div>
        <Link
          href="/shops"
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
        >
          <span>All Verified Shops</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {shops.map((shop) => {
          const banner = shop.coverImageUrl || shop.shopBannerUrl;
          return (
            <Link
              key={shop.id}
              href={`/shops/${shop.shopId}`}
              className="bg-white border border-slate-200 hover:border-indigo-300 rounded-xl overflow-hidden shadow-2xs hover:shadow-md transition-all group flex flex-col"
            >
              <div className="h-24 w-full bg-gradient-to-r from-slate-800 to-indigo-900 relative overflow-hidden">
                {banner && (
                  <OptimizedImage
                    src={banner}
                    alt={shop.imageAltText || `${shop.shopName} cover`}
                    preset="shop_banner"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
                {shop.badgeText && (
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold">
                    {shop.badgeText}
                  </span>
                )}
              </div>

              <div className="p-3.5 flex items-start gap-3">
                <div className="w-11 h-11 -mt-7 rounded-lg bg-white border-2 border-white shadow-sm overflow-hidden shrink-0 flex items-center justify-center relative z-10">
                  {shop.shopLogoUrl ? (
                    <OptimizedImage
                      src={shop.shopLogoUrl}
                      alt={`${shop.shopName} logo`}
                      preset="shop_logo"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store size={18} className="text-indigo-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">
                    {shop.shopName}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {shop.headline || shop.shopCategory || 'Verified Merchant'}
                  </p>
                  <div className="flex items-center justify-between mt-1.5 text-[11px]">
                    {shop.shopLocation ? (
                      <span className="text-slate-400 inline-flex items-center gap-0.5 truncate">
                        <MapPin size={10} />
                        {shop.shopLocation}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600 shrink-0">
                      <Star size={11} className="fill-amber-400 text-amber-400" />
                      {Number(shop.shopAverageRating || 0).toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
