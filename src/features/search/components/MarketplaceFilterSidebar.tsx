'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Store,
  X,
} from 'lucide-react';
import type {
  AvailabilityFilter,
  SearchFacets,
  SearchFilterState,
} from '../types/search.types';
import { formatPrice } from '@/lib/data-normalizers';

interface MarketplaceFilterSidebarProps {
  filters: SearchFilterState;
  facets: SearchFacets;
  onUpdateFilters: (patch: Partial<SearchFilterState>) => void;
  onResetFilters: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const PRICE_PRESETS = [
  { label: 'Under ₹500', min: null, max: 500 },
  { label: '₹500 – ₹2,000', min: 500, max: 2000 },
  { label: '₹2,000 – ₹5,000', min: 2000, max: 5000 },
  { label: '₹5,000+', min: 5000, max: null },
];

const AVAILABILITY_OPTIONS: Array<{
  value: AvailabilityFilter;
  label: string;
  countKey: keyof SearchFacets['availabilityCounts'];
}> = [
  { value: 'in_stock', label: 'In Stock Only', countKey: 'inStock' },
  { value: 'on_sale', label: 'On Sale / Discounted', countKey: 'onSale' },
  { value: 'low_stock', label: 'Low Stock (Hurry)', countKey: 'lowStock' },
  { value: 'out_of_stock', label: 'Out of Stock', countKey: 'outOfStock' },
  { value: 'all', label: 'All Availability', countKey: 'total' },
];

interface FilterSectionProps {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const FilterSection: React.FC<FilterSectionProps> = ({
  title,
  defaultOpen = true,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-200 py-3.5 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between text-xs font-bold text-slate-900 uppercase tracking-wider cursor-pointer"
      >
        <span>{title}</span>
        {open ? (
          <ChevronUp size={14} className="text-slate-400" />
        ) : (
          <ChevronDown size={14} className="text-slate-400" />
        )}
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
};

export const MarketplaceFilterSidebar: React.FC<MarketplaceFilterSidebarProps> = ({
  filters,
  facets,
  onUpdateFilters,
  onResetFilters,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const [brandSearch, setBrandSearch] = useState('');
  const [shopSearch, setShopSearch] = useState('');
  const [minPriceDraft, setMinPriceDraft] = useState<string>(
    filters.minPrice !== null ? String(filters.minPrice) : '',
  );
  const [maxPriceDraft, setMaxPriceDraft] = useState<string>(
    filters.maxPrice !== null ? String(filters.maxPrice) : '',
  );

  // Sync draft price inputs if external filter changes (e.g., reset)
  React.useEffect(() => {
    setMinPriceDraft(filters.minPrice !== null ? String(filters.minPrice) : '');
    setMaxPriceDraft(filters.maxPrice !== null ? String(filters.maxPrice) : '');
  }, [filters.minPrice, filters.maxPrice]);

  const toggleStringItem = (current: string[], value: string): string[] => {
    const lower = value.toLowerCase();
    const exists = current.some((item) => item.toLowerCase() === lower);
    if (exists) {
      return current.filter((item) => item.toLowerCase() !== lower);
    }
    return [...current, value];
  };

  const toggleUuidItem = (current: string[], value: string): string[] => {
    if (current.includes(value)) {
      return current.filter((id) => id !== value);
    }
    return [...current, value];
  };

  const visibleBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return facets.brands;
    return facets.brands.filter((b) => b.name.toLowerCase().includes(q));
  }, [facets.brands, brandSearch]);

  const visibleShops = useMemo(() => {
    const q = shopSearch.trim().toLowerCase();
    if (!q) return facets.shops;
    return facets.shops.filter((s) => s.name.toLowerCase().includes(q));
  }, [facets.shops, shopSearch]);

  const handleApplyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMin = minPriceDraft.trim() ? Math.max(0, Number(minPriceDraft)) : null;
    const parsedMax = maxPriceDraft.trim() ? Math.max(0, Number(maxPriceDraft)) : null;
    onUpdateFilters({
      minPrice: parsedMin !== null && Number.isFinite(parsedMin) ? parsedMin : null,
      maxPrice: parsedMax !== null && Number.isFinite(parsedMax) ? parsedMax : null,
      page: 1,
    });
  };

  const content = (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={15} className="text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Filter Catalog</h3>
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
        >
          <RotateCcw size={12} />
          <span>Reset</span>
        </button>
      </div>

      {/* Categories */}
      <FilterSection title="Categories">
        {facets.categories.length === 0 ? (
          <p className="text-xs text-slate-400">No categories in current view</p>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {facets.categories.map((cat) => {
              const checked = filters.categories.some(
                (c) =>
                  c.toLowerCase() === cat.name.toLowerCase() ||
                  c.toLowerCase() === cat.slug.toLowerCase(),
              );
              return (
                <label
                  key={cat.id || cat.name}
                  className="flex items-center justify-between gap-2 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-0.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onUpdateFilters({
                          categories: toggleStringItem(filters.categories, cat.name),
                          page: 1,
                        })
                      }
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium shrink-0">
                    {cat.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </FilterSection>

      {/* Brands */}
      <FilterSection title="Brands">
        {facets.brands.length > 5 && (
          <div className="relative mb-2">
            <Search
              size={12}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={brandSearch}
              onChange={(e) => setBrandSearch(e.target.value)}
              placeholder="Find brand..."
              className="w-full h-7 pl-7 pr-2 text-xs border border-slate-200 rounded-md outline-none focus:border-indigo-500"
            />
          </div>
        )}
        {visibleBrands.length === 0 ? (
          <p className="text-xs text-slate-400">No brands matching filter</p>
        ) : (
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {visibleBrands.map((brand) => {
              const checked = filters.brands.some(
                (b) =>
                  b.toLowerCase() === brand.name.toLowerCase() ||
                  b.toLowerCase() === brand.slug.toLowerCase(),
              );
              return (
                <label
                  key={brand.id || brand.name}
                  className="flex items-center justify-between gap-2 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-0.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onUpdateFilters({
                          brands: toggleStringItem(filters.brands, brand.name),
                          page: 1,
                        })
                      }
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="truncate">{brand.name}</span>
                    {brand.isVerified && (
                      <ShieldCheck
                        size={12}
                        className="text-emerald-600 shrink-0"
                        aria-label="Verified brand"
                      />
                    )}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium shrink-0">
                    {brand.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </FilterSection>

      {/* Price Range */}
      <FilterSection title="Price Range">
        <div className="space-y-2.5">
          {facets.priceRange.max > 0 && (
            <p className="text-[11px] text-slate-500">
              Catalog range: {formatPrice(facets.priceRange.min)} –{' '}
              {formatPrice(facets.priceRange.max)}
            </p>
          )}
          <form onSubmit={handleApplyPrice} className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              placeholder="Min"
              value={minPriceDraft}
              onChange={(e) => setMinPriceDraft(e.target.value)}
              className="w-full h-8 px-2 text-xs border border-slate-200 rounded-md outline-none focus:border-indigo-500"
            />
            <span className="text-slate-400 text-xs">–</span>
            <input
              type="number"
              min={0}
              placeholder="Max"
              value={maxPriceDraft}
              onChange={(e) => setMaxPriceDraft(e.target.value)}
              className="w-full h-8 px-2 text-xs border border-slate-200 rounded-md outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="h-8 px-2.5 rounded-md bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              Go
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {PRICE_PRESETS.map((preset) => {
              const active =
                filters.minPrice === preset.min && filters.maxPrice === preset.max;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    onUpdateFilters({
                      minPrice: active ? null : preset.min,
                      maxPrice: active ? null : preset.max,
                      page: 1,
                    })
                  }
                  className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </FilterSection>

      {/* Customer Rating */}
      <FilterSection title="Customer Rating">
        <div className="space-y-1.5">
          {[4, 3, 2, 1].map((stars) => {
            const bucket = facets.ratingBuckets.find((b) => b.minRating === stars);
            const active = filters.minRating === stars;
            return (
              <button
                key={stars}
                type="button"
                onClick={() =>
                  onUpdateFilters({
                    minRating: active ? null : stars,
                    page: 1,
                  })
                }
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span className="flex items-center text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={12}
                        className={i < stars ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}
                      />
                    ))}
                  </span>
                  <span>&amp; Up</span>
                </span>
                <span className="text-[11px] text-slate-400">{bucket?.count ?? 0}</span>
              </button>
            );
          })}
        </div>
      </FilterSection>

      {/* Availability */}
      <FilterSection title="Availability">
        <div className="space-y-1.5">
          {AVAILABILITY_OPTIONS.map((opt) => {
            const count = facets.availabilityCounts[opt.countKey] ?? 0;
            const active = filters.availability === opt.value;
            return (
              <label
                key={opt.value}
                className="flex items-center justify-between gap-2 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-0.5"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="availability-filter"
                    checked={active}
                    onChange={() =>
                      onUpdateFilters({
                        availability: opt.value,
                        page: 1,
                      })
                    }
                    className="border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{opt.label}</span>
                </span>
                <span className="text-[11px] text-slate-400 font-medium">{count}</span>
              </label>
            );
          })}
        </div>
      </FilterSection>

      {/* Verified Shops */}
      <FilterSection title="Verified Shops">
        {facets.shops.length > 5 && (
          <div className="relative mb-2">
            <Search
              size={12}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={shopSearch}
              onChange={(e) => setShopSearch(e.target.value)}
              placeholder="Find shop..."
              className="w-full h-7 pl-7 pr-2 text-xs border border-slate-200 rounded-md outline-none focus:border-indigo-500"
            />
          </div>
        )}
        {visibleShops.length === 0 ? (
          <p className="text-xs text-slate-400">No shops in current view</p>
        ) : (
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {visibleShops.map((shop) => {
              const checked = filters.shopIds.includes(shop.id);
              return (
                <label
                  key={shop.id}
                  className="flex items-center justify-between gap-2 text-xs text-slate-700 hover:text-slate-900 cursor-pointer py-0.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onUpdateFilters({
                          shopIds: toggleUuidItem(filters.shopIds, shop.id),
                          page: 1,
                        })
                      }
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <Store size={12} className="text-slate-400 shrink-0" />
                    <span className="truncate">{shop.name}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium shrink-0">
                    {shop.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </FilterSection>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0">
        <div className="sticky top-24">{content}</div>
      </aside>

      {/* Mobile Filter Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-2xs"
            onClick={onCloseMobile}
          />
          <div className="relative ml-auto w-full max-w-xs bg-slate-50 h-full overflow-y-auto p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-slate-900">Marketplace Filters</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close filters"
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            {content}
          </div>
        </div>
      )}
    </>
  );
};

export default MarketplaceFilterSidebar;
