import { create } from 'zustand';
import { getApiErrorMessage } from '@/lib/api-client';
import { searchApi } from '../services/searchApi';
import type {
  AvailabilityFilter,
  GuestSearchHistoryEntry,
  SearchFacets,
  SearchFilterState,
  SearchHistoryEntry,
  SearchProductItem,
  SearchSortOption,
  SearchSuggestionsResult,
} from '../types/search.types';

const GUEST_SEARCH_HISTORY_KEY = 'deedamart_guest_search_history';
const SEARCH_SESSION_KEY = 'deedamart_search_session_id';
const MAX_GUEST_HISTORY = 15;

const getOrCreateSessionId = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    let existing = sessionStorage.getItem(SEARCH_SESSION_KEY);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SEARCH_SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return null;
  }
};

const readGuestSearchHistory = (): GuestSearchHistoryEntry[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(GUEST_SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is GuestSearchHistoryEntry =>
          Boolean(item && typeof item.query === 'string' && item.query.trim().length > 0),
      )
      .slice(0, MAX_GUEST_HISTORY);
  } catch {
    return [];
  }
};

const writeGuestSearchHistory = (entries: GuestSearchHistoryEntry[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      GUEST_SEARCH_HISTORY_KEY,
      JSON.stringify(entries.slice(0, MAX_GUEST_HISTORY)),
    );
  } catch {
    // Ignore storage quota errors
  }
};

const clearGuestSearchHistoryStorage = (): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GUEST_SEARCH_HISTORY_KEY);
  } catch {
    // Ignore
  }
};

export const DEFAULT_FILTERS: SearchFilterState = {
  query: '',
  categories: [],
  categoryIds: [],
  brands: [],
  brandIds: [],
  shopIds: [],
  minPrice: null,
  maxPrice: null,
  minRating: null,
  availability: 'in_stock',
  sortBy: 'popularity',
  page: 1,
  limit: 24,
};

const EMPTY_FACETS: SearchFacets = {
  categories: [],
  brands: [],
  shops: [],
  priceRange: { min: 0, max: 0 },
  ratingBuckets: [
    { minRating: 4, count: 0 },
    { minRating: 3, count: 0 },
    { minRating: 2, count: 0 },
    { minRating: 1, count: 0 },
  ],
  availabilityCounts: {
    inStock: 0,
    lowStock: 0,
    onSale: 0,
    outOfStock: 0,
    total: 0,
  },
};

let activeSearchRequestId = 0;

interface SearchState {
  filters: SearchFilterState;
  items: SearchProductItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  facets: SearchFacets;
  analyticsEventId: string | null;
  loading: boolean;
  hasLoadedOnce: boolean;
  error: string | null;

  suggestions: SearchSuggestionsResult | null;
  suggestionsLoading: boolean;
  history: SearchHistoryEntry[];
  historyLoading: boolean;
  trending: Array<{ query: string; searchCount: number }>;

  executeSearch: (
    nextFilters?: Partial<SearchFilterState>,
    options?: { isAuthenticated?: boolean; trackAnalytics?: boolean },
  ) => Promise<void>;
  setFilters: (patch: Partial<SearchFilterState>) => void;
  resetFilters: () => SearchFilterState;

  fetchSuggestions: (query: string) => Promise<void>;
  clearSuggestions: () => void;

  fetchHistory: (isAuthenticated: boolean) => Promise<void>;
  addGuestHistoryEntry: (query: string) => void;
  removeHistoryItem: (idOrQuery: string, isAuthenticated: boolean) => Promise<void>;
  clearHistory: (isAuthenticated: boolean) => Promise<void>;
  syncOnLogin: () => Promise<void>;
  fetchTrending: () => Promise<void>;

  recordProductClick: (productId: string, position: number) => void;
  reset: () => void;
}

const initialState = {
  filters: DEFAULT_FILTERS,
  items: [] as SearchProductItem[],
  pagination: { total: 0, page: 1, limit: 24, totalPages: 1 },
  facets: EMPTY_FACETS,
  analyticsEventId: null as string | null,
  loading: false,
  hasLoadedOnce: false,
  error: null as string | null,
  suggestions: null as SearchSuggestionsResult | null,
  suggestionsLoading: false,
  history: [] as SearchHistoryEntry[],
  historyLoading: false,
  trending: [] as Array<{ query: string; searchCount: number }>,
};

export const useSearchStore = create<SearchState>((set, get) => ({
  ...initialState,

  executeSearch: async (nextFilters, options) => {
    const merged: SearchFilterState = {
      ...get().filters,
      ...(nextFilters || {}),
    };

    if (nextFilters && nextFilters.query !== undefined && nextFilters.sortBy === undefined) {
      const hadQuery = get().filters.query.trim().length > 0;
      const hasQuery = merged.query.trim().length > 0;
      if (hasQuery && !hadQuery && merged.sortBy === 'popularity') {
        merged.sortBy = 'relevance';
      } else if (!hasQuery && merged.sortBy === 'relevance') {
        merged.sortBy = 'popularity';
      }
    }

    const requestId = ++activeSearchRequestId;
    set({ filters: merged, loading: true, error: null });

    if (!options?.isAuthenticated && merged.query.trim()) {
      get().addGuestHistoryEntry(merged.query.trim());
    }

    try {
      const result = await searchApi.searchProducts(merged, {
        sessionId: getOrCreateSessionId(),
        trackAnalytics: options?.trackAnalytics ?? true,
      });

      if (requestId !== activeSearchRequestId) {
        return;
      }

      set({
        items: result.items,
        pagination: result.pagination,
        facets: result.facets,
        analyticsEventId: result.analyticsEventId ?? null,
        loading: false,
        hasLoadedOnce: true,
        error: null,
      });

      if (options?.isAuthenticated && merged.query.trim()) {
        void get().fetchHistory(true);
      }
    } catch (err) {
      if (requestId !== activeSearchRequestId) {
        return;
      }
      set({
        loading: false,
        hasLoadedOnce: true,
        error: getApiErrorMessage(err, 'Failed to search marketplace products'),
      });
    }
  },

  setFilters: (patch) => {
    set((state) => ({
      filters: {
        ...state.filters,
        ...patch,
      },
    }));
  },

  resetFilters: () => {
    const next = { ...DEFAULT_FILTERS };
    set({ filters: next });
    return next;
  },

  fetchSuggestions: async (query: string) => {
    set({ suggestionsLoading: true });
    try {
      const data = await searchApi.getSuggestions(query, 10);
      set({ suggestions: data, suggestionsLoading: false });
    } catch {
      set({ suggestionsLoading: false });
    }
  },

  clearSuggestions: () => set({ suggestions: null }),

  fetchHistory: async (isAuthenticated: boolean) => {
    if (!isAuthenticated) {
      const guest = readGuestSearchHistory();
      set({
        history: guest.map((entry) => ({
          id: entry.query.toLowerCase(),
          query: entry.query,
          normalizedQuery: entry.query.toLowerCase(),
          lastSearchedAt: entry.searchedAt,
        })),
        historyLoading: false,
      });
      return;
    }

    set({ historyLoading: true });
    try {
      const history = await searchApi.getHistory(15);
      set({ history, historyLoading: false });
    } catch {
      set({ historyLoading: false });
    }
  },

  addGuestHistoryEntry: (query: string) => {
    const cleaned = query.replace(/\s+/g, ' ').trim();
    if (!cleaned) return;
    const normalized = cleaned.toLowerCase();
    const prev = readGuestSearchHistory().filter(
      (item) => item.query.toLowerCase() !== normalized,
    );
    const next: GuestSearchHistoryEntry[] = [
      { query: cleaned, searchedAt: new Date().toISOString() },
      ...prev,
    ].slice(0, MAX_GUEST_HISTORY);
    writeGuestSearchHistory(next);
    set({
      history: next.map((entry) => ({
        id: entry.query.toLowerCase(),
        query: entry.query,
        normalizedQuery: entry.query.toLowerCase(),
        lastSearchedAt: entry.searchedAt,
      })),
    });
  },

  removeHistoryItem: async (idOrQuery: string, isAuthenticated: boolean) => {
    if (!isAuthenticated) {
      const target = idOrQuery.toLowerCase();
      const next = readGuestSearchHistory().filter(
        (item) => item.query.toLowerCase() !== target,
      );
      writeGuestSearchHistory(next);
      set({
        history: next.map((entry) => ({
          id: entry.query.toLowerCase(),
          query: entry.query,
          normalizedQuery: entry.query.toLowerCase(),
          lastSearchedAt: entry.searchedAt,
        })),
      });
      return;
    }

    const prev = get().history;
    set({ history: prev.filter((h) => h.id !== idOrQuery) });
    try {
      await searchApi.deleteHistoryItem(idOrQuery);
    } catch {
      set({ history: prev });
    }
  },

  clearHistory: async (isAuthenticated: boolean) => {
    if (!isAuthenticated) {
      clearGuestSearchHistoryStorage();
      set({ history: [] });
      return;
    }

    const prev = get().history;
    set({ history: [] });
    try {
      await searchApi.clearHistory();
    } catch {
      set({ history: prev });
    }
  },

  syncOnLogin: async () => {
    try {
      const guestEntries = readGuestSearchHistory();
      const merged =
        guestEntries.length > 0
          ? await searchApi.mergeGuestHistory(guestEntries)
          : await searchApi.getHistory(15);

      if (guestEntries.length > 0) {
        clearGuestSearchHistoryStorage();
      }

      set({ history: merged });
    } catch {
      // Non-blocking login sync
    }
  },

  fetchTrending: async () => {
    try {
      const trending = await searchApi.getTrending(8);
      set({ trending });
    } catch {
      // Non-blocking
    }
  },

  recordProductClick: (productId: string, position: number) => {
    const { analyticsEventId, filters } = get();
    if (!filters.query.trim() && !analyticsEventId) return;
    void searchApi
      .recordClick({
        eventId: analyticsEventId,
        query: filters.query,
        productId,
        position,
      })
      .catch(() => {
        // Ignore non-critical analytics failures
      });
  },

  reset: () => {
    activeSearchRequestId++;
    const guest = readGuestSearchHistory();
    set({
      ...initialState,
      history: guest.map((entry) => ({
        id: entry.query.toLowerCase(),
        query: entry.query,
        normalizedQuery: entry.query.toLowerCase(),
        lastSearchedAt: entry.searchedAt,
      })),
    });
  },
}));

export type { AvailabilityFilter, SearchSortOption };
