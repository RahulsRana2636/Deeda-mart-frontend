'use client';

import React, { useEffect, useState, useMemo, useCallback, Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import ProductCard from './ProductCard';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import {
  DEFAULT_FILTERS,
  useSearchStore,
  MarketplaceFilterSidebar,
  ActiveFilterChips,
  PaginationControls,
  type AvailabilityFilter,
  type SearchFilterState,
  type SearchSortOption,
} from '@/features/search';
import {
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import EmptyState from '@/components/ui/EmptyState';
import {
  RecommendedProductsSection,
  RecentlyViewedSection,
} from '@/features/engagement';
import { FestivalCampaignBanner } from '@/features/promotions';
import {
  cmsApi,
  HomepageBannerCarousel,
  PromotionalBannersSection,
  FeaturedCategoriesSection,
  FeaturedShopsSection,
  type CmsHomepagePayload,
} from '@/features/cms';

const parseCsv = (raw: string | null): string[] =>
  raw
    ? raw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => Boolean(s) && s.toLowerCase() !== 'all')
    : [];

const parseFiltersFromSearchParams = (
  searchParams: ReturnType<typeof useSearchParams>,
): SearchFilterState => {
  const query = searchParams.get('q') || '';
  const categories = parseCsv(searchParams.get('categories') || searchParams.get('category'));
  const categoryIds = parseCsv(searchParams.get('categoryIds') || searchParams.get('categoryId'));
  const brands = parseCsv(searchParams.get('brands') || searchParams.get('brand'));
  const brandIds = parseCsv(searchParams.get('brandIds') || searchParams.get('brandId'));
  const shopIds = parseCsv(searchParams.get('shopIds') || searchParams.get('shopId'));

  const minPriceRaw = searchParams.get('minPrice');
  const maxPriceRaw = searchParams.get('maxPrice');
  const minRatingRaw = searchParams.get('minRating');
  const pageRaw = searchParams.get('page');

  const minPrice =
    minPriceRaw !== null && minPriceRaw !== '' && Number.isFinite(Number(minPriceRaw))
      ? Number(minPriceRaw)
      : null;
  const maxPrice =
    maxPriceRaw !== null && maxPriceRaw !== '' && Number.isFinite(Number(maxPriceRaw))
      ? Number(maxPriceRaw)
      : null;
  const minRating =
    minRatingRaw !== null && minRatingRaw !== '' && Number.isFinite(Number(minRatingRaw))
      ? Number(minRatingRaw)
      : null;

  const availParam = (searchParams.get('availability') || 'in_stock') as AvailabilityFilter;
  const availability: AvailabilityFilter = [
    'in_stock',
    'low_stock',
    'on_sale',
    'out_of_stock',
    'all',
  ].includes(availParam)
    ? availParam
    : 'in_stock';

  const sortParam = searchParams.get('sort') as SearchSortOption | null;
  const sortBy: SearchSortOption =
    sortParam &&
    [
      'relevance',
      'popularity',
      'price_asc',
      'price_desc',
      'rating_desc',
      'newest',
      'discount_desc',
    ].includes(sortParam)
      ? sortParam
      : query.trim()
        ? 'relevance'
        : 'popularity';

  const page = Math.max(1, Number(pageRaw) || 1);

  return {
    ...DEFAULT_FILTERS,
    query,
    categories,
    categoryIds,
    brands,
    brandIds,
    shopIds,
    minPrice,
    maxPrice,
    minRating,
    availability,
    sortBy,
    page,
  };
};

const serializeFiltersToQueryString = (filters: SearchFilterState): string => {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.categories.length === 1) params.set('category', filters.categories[0]);
  else if (filters.categories.length > 1) params.set('categories', filters.categories.join(','));
  if (filters.categoryIds.length > 0) params.set('categoryIds', filters.categoryIds.join(','));
  if (filters.brands.length === 1) params.set('brand', filters.brands[0]);
  else if (filters.brands.length > 1) params.set('brands', filters.brands.join(','));
  if (filters.brandIds.length > 0) params.set('brandIds', filters.brandIds.join(','));
  if (filters.shopIds.length > 0) params.set('shopIds', filters.shopIds.join(','));
  if (filters.minPrice !== null) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== null) params.set('maxPrice', String(filters.maxPrice));
  if (filters.minRating !== null) params.set('minRating', String(filters.minRating));
  if (filters.availability !== 'in_stock') params.set('availability', filters.availability);
  if (
    (filters.query.trim() && filters.sortBy !== 'relevance') ||
    (!filters.query.trim() && filters.sortBy !== 'popularity')
  ) {
    params.set('sort', filters.sortBy);
  }
  if (filters.page > 1) params.set('page', String(filters.page));
  return params.toString();
};

const MarketplaceContent: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isInitialized: authInitialized } = useAuthStore();

  const {
    filters,
    items,
    pagination,
    facets,
    loading,
    hasLoadedOnce,
    error,
    executeSearch,
    resetFilters,
    recordProductClick,
  } = useSearchStore();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [cmsHomepage, setCmsHomepage] = useState<CmsHomepagePayload | null>(null);

  useEffect(() => {
    let active = true;
    cmsApi
      .getHomepageContent()
      .then((data) => {
        if (active) setCmsHomepage(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const searchParamsKey = searchParams.toString();

  // Sync URL query params -> server search execution
  useEffect(() => {
    if (!authInitialized) return;
    const parsed = parseFiltersFromSearchParams(searchParams);
    void executeSearch(parsed, {
      isAuthenticated: Boolean(user),
      trackAnalytics: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParamsKey, authInitialized, user?.id]);

  const navigateWithFilters = useCallback(
    (next: SearchFilterState) => {
      const qs = serializeFiltersToQueryString(next);
      const targetBase = pathname === '/search' ? '/search' : '/';
      router.push(qs ? `${targetBase}?${qs}` : targetBase);
    },
    [pathname, router],
  );

  const handleUpdateFilters = useCallback(
    (patch: Partial<SearchFilterState>) => {
      const next: SearchFilterState = {
        ...filters,
        ...patch,
      };
      if (patch.query !== undefined && patch.sortBy === undefined) {
        if (patch.query.trim() && filters.sortBy === 'popularity') {
          next.sortBy = 'relevance';
        } else if (!patch.query.trim() && filters.sortBy === 'relevance') {
          next.sortBy = 'popularity';
        }
      }
      navigateWithFilters(next);
    },
    [filters, navigateWithFilters],
  );

  const handleHeaderSearch = useCallback(
    (query: string, category: string) => {
      const categories = category && category !== 'All' ? [category] : [];
      handleUpdateFilters({
        query,
        categories,
        page: 1,
      });
    },
    [handleUpdateFilters],
  );

  const handleResetFilters = useCallback(() => {
    const clean = resetFilters();
    navigateWithFilters(clean);
  }, [resetFilters, navigateWithFilters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.query.trim()) count++;
    count += filters.categories.length;
    count += filters.brands.length;
    count += filters.shopIds.length;
    if (filters.minPrice !== null || filters.maxPrice !== null) count++;
    if (filters.minRating !== null) count++;
    if (filters.availability !== 'in_stock') count++;
    return count;
  }, [filters]);

  const isFilteringOrSearching = activeFilterCount > 0;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <MarketplaceHeader
        initialQuery={filters.query}
        initialCategory={filters.categories[0] || 'All'}
        onSearch={handleHeaderSearch}
        onSelectBrand={(brand) =>
          handleUpdateFilters({ brands: [brand], page: 1 })
        }
        onSelectShop={(shopId) =>
          handleUpdateFilters({ shopIds: [shopId], page: 1 })
        }
      />

      <main className="flex-1 max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {/* CMS Homepage Hero Carousel & Promotional Banners */}
        {!isFilteringOrSearching && (
          <>
            <HomepageBannerCarousel banners={cmsHomepage?.heroBanners || []} />
            <PromotionalBannersSection banners={cmsHomepage?.promotionalBanners || []} />
            <FestivalCampaignBanner />
            <FeaturedCategoriesSection
              categories={cmsHomepage?.featuredCategories || []}
              onSelectCategory={(categoryName) =>
                handleUpdateFilters({ categories: [categoryName], page: 1 })
              }
            />
            <FeaturedShopsSection shops={cmsHomepage?.featuredShops || []} />
          </>
        )}

        {/* Discovery Layout: Facet Sidebar + Results Column */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <MarketplaceFilterSidebar
            filters={filters}
            facets={facets}
            onUpdateFilters={handleUpdateFilters}
            onResetFilters={handleResetFilters}
            mobileOpen={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
          />

          <div className="flex-1 min-w-0 w-full">
            {/* Results Header & Sort Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {filters.query.trim()
                    ? `Search Results for "${filters.query.trim()}"`
                    : filters.categories.length === 1
                      ? `${filters.categories[0]} Catalog`
                      : 'Marketplace Catalog'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {loading && !hasLoadedOnce
                    ? 'Searching verified catalog...'
                    : `Showing ${pagination.total} verified ${pagination.total === 1 ? 'item' : 'items'}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                {/* Mobile Filter Trigger */}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 h-8.5 px-3 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-indigo-400 cursor-pointer shadow-2xs"
                >
                  <SlidersHorizontal size={13} className="text-indigo-600" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-indigo-600 text-white text-[10px]">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                  >
                    <RotateCcw size={12} />
                    <span>Reset Filters</span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="sort-by"
                    className="text-xs font-semibold text-slate-500 shrink-0"
                  >
                    Sort By:
                  </label>
                  <select
                    id="sort-by"
                    value={filters.sortBy}
                    onChange={(e) =>
                      handleUpdateFilters({
                        sortBy: e.target.value as SearchSortOption,
                        page: 1,
                      })
                    }
                    className="h-8.5 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 font-medium outline-none focus:border-indigo-500 cursor-pointer shadow-2xs"
                  >
                    {filters.query.trim() && (
                      <option value="relevance">Best Relevance</option>
                    )}
                    <option value="popularity">Most Popular</option>
                    <option value="rating_desc">Highest Rated</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="discount_desc">Biggest Savings</option>
                    <option value="newest">Newly Listed</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Active Filter Chips */}
            <ActiveFilterChips
              filters={filters}
              facets={facets}
              onUpdateFilters={handleUpdateFilters}
              onResetFilters={handleResetFilters}
            />

            {/* Products Grid */}
            <div className="min-h-[400px]">
              {loading && items.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <ProductCardSkeleton key={i} />
                  ))}
                </div>
              ) : error && items.length === 0 ? (
                <div className="bg-white p-8 rounded-lg border border-rose-200 text-center shadow-xs max-w-md mx-auto">
                  <p className="text-rose-600 font-bold text-sm mb-1">
                    Failed to load marketplace products
                  </p>
                  <p className="text-slate-500 text-xs mb-4">{error}</p>
                  <button
                    type="button"
                    onClick={() =>
                      void executeSearch(filters, {
                        isAuthenticated: Boolean(user),
                        trackAnalytics: false,
                      })
                    }
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-semibold cursor-pointer"
                  >
                    Retry Connection
                  </button>
                </div>
              ) : items.length === 0 && hasLoadedOnce ? (
                <EmptyState
                  title="No matching products found"
                  description="Try adjusting your search terms, broadening your price/rating filters, or resetting all filters."
                  actionLabel="View All Products"
                  onAction={handleResetFilters}
                />
              ) : (
                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 transition-opacity ${
                    loading ? 'opacity-60' : 'opacity-100'
                  }`}
                >
                  {items.map((product, index) => (
                    <div
                      key={product.id}
                      onClick={() =>
                        recordProductClick(
                          product.id,
                          (pagination.page - 1) * pagination.limit + index + 1,
                        )
                      }
                    >
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <PaginationControls
              page={pagination.page}
              limit={pagination.limit}
              total={pagination.total}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => {
                handleUpdateFilters({ page: nextPage });
                if (typeof window !== 'undefined') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
            />
          </div>
        </div>

        <RecommendedProductsSection limit={8} />
        <RecentlyViewedSection limit={4} />
      </main>

      <Footer />
    </div>
  );
};

export const MarketplaceView: React.FC = () => {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500 text-sm">
          Loading marketplace...
        </div>
      }
    >
      <MarketplaceContent />
    </Suspense>
  );
};

export default MarketplaceView;
