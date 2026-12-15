import type { MarketplaceProduct } from '@/features/marketplace/store/useMarketplaceStore';

export type SearchSortOption =
  | 'relevance'
  | 'popularity'
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc'
  | 'newest'
  | 'discount_desc';

export type AvailabilityFilter =
  | 'in_stock'
  | 'low_stock'
  | 'on_sale'
  | 'out_of_stock'
  | 'all';

export interface SearchFilterState {
  query: string;
  categories: string[];
  categoryIds: string[];
  brands: string[];
  brandIds: string[];
  shopIds: string[];
  minPrice: number | null;
  maxPrice: number | null;
  minRating: number | null;
  availability: AvailabilityFilter;
  sortBy: SearchSortOption;
  page: number;
  limit: number;
}

export interface SearchProductItem extends MarketplaceProduct {
  effectivePrice: number;
  discountPercent: number;
  popularity_score: number;
  relevance_score: number;
}

export interface CategoryFacet {
  id: string | null;
  name: string;
  slug: string;
  count: number;
}

export interface BrandFacet {
  id: string | null;
  name: string;
  slug: string;
  isVerified: boolean;
  count: number;
}

export interface ShopFacet {
  id: string;
  name: string;
  averageRating: number;
  count: number;
}

export interface RatingBucketFacet {
  minRating: number;
  count: number;
}

export interface SearchFacets {
  categories: CategoryFacet[];
  brands: BrandFacet[];
  shops: ShopFacet[];
  priceRange: {
    min: number;
    max: number;
  };
  ratingBuckets: RatingBucketFacet[];
  availabilityCounts: {
    inStock: number;
    lowStock: number;
    onSale: number;
    outOfStock: number;
    total: number;
  };
}

export interface ProductSearchResult {
  items: SearchProductItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  facets: SearchFacets;
  analyticsEventId?: string | null;
}

export interface SearchProductSuggestion {
  id: string;
  name: string;
  category?: string | null;
  brand?: string | null;
  image_url?: string | null;
  price: number;
  discount_price?: number | null;
  effectivePrice: number;
  average_rating: number;
}

export interface SearchSuggestionsResult {
  query: string;
  products: SearchProductSuggestion[];
  categories: Array<{ id: string; name: string; slug: string }>;
  brands: Array<{ id: string; name: string; slug: string; isVerified: boolean }>;
  shops: Array<{ id: string; name: string; category?: string | null; averageRating: number }>;
  recent: Array<{ id: string; query: string; lastSearchedAt: string }>;
  trending: Array<{ query: string; searchCount: number }>;
}

export interface SearchHistoryEntry {
  id: string;
  userId?: string;
  query: string;
  normalizedQuery?: string;
  resultsCount?: number;
  searchCount?: number;
  lastSearchedAt: string;
}

export interface GuestSearchHistoryEntry {
  query: string;
  searchedAt: string;
}

export interface SearchAnalyticsSummary {
  periodDays: number;
  totalSearches: number;
  uniqueQueries: number;
  zeroResultSearches: number;
  zeroResultRate: number;
  clickThroughCount: number;
  clickThroughRate: number;
  topQueries: Array<{
    query: string;
    searchCount: number;
    avgResults: number;
    clickCount: number;
  }>;
  zeroResultQueries: Array<{
    query: string;
    missCount: number;
    lastSearchedAt: string;
  }>;
  dailyVolume: Array<{
    date: string;
    searches: number;
    zeroResults: number;
    clicks: number;
  }>;
}
