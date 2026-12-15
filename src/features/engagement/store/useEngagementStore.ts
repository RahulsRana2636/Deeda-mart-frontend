import { create } from 'zustand';
import { toast } from 'react-toastify';
import { getApiErrorMessage } from '@/lib/api-client';
import { engagementApi } from '../services/engagementApi';
import type {
  GuestRecentEntry,
  ProductAlertStatusSummary,
  ProductAlertType,
  RecentlyViewedItem,
  RecommendedProduct,
  WishlistItem,
} from '../types/engagement.types';

const GUEST_RECENT_KEY = 'deedamart_guest_recently_viewed';
const MAX_GUEST_RECENT = 20;

const readGuestRecentStorage = (): GuestRecentEntry[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(GUEST_RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is GuestRecentEntry =>
          Boolean(item && typeof item.productId === 'string' && typeof item.viewedAt === 'string'),
      )
      .slice(0, MAX_GUEST_RECENT);
  } catch {
    return [];
  }
};

const writeGuestRecentStorage = (entries: GuestRecentEntry[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_RECENT_KEY, JSON.stringify(entries.slice(0, MAX_GUEST_RECENT)));
  } catch {
    // Ignore storage quota errors
  }
};

const clearGuestRecentStorage = (): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GUEST_RECENT_KEY);
  } catch {
    // Ignore
  }
};

interface EngagementState {
  wishlistIds: string[];
  wishlistItems: WishlistItem[];
  wishlistLoading: boolean;
  wishlistLoaded: boolean;
  togglingWishlistIds: string[];

  recentlyViewed: RecentlyViewedItem[];
  recentlyViewedLoading: boolean;

  alertStatusByProduct: Record<string, ProductAlertStatusSummary>;
  alertActionLoading: Record<string, boolean>;

  recommendations: RecommendedProduct[];
  recommendationsLoading: boolean;

  syncOnLogin: () => Promise<void>;
  fetchWishlistIds: () => Promise<void>;
  fetchWishlist: () => Promise<void>;
  toggleWishlist: (productId: string, productName?: string) => Promise<boolean>;
  updateWishlistPrefs: (
    productId: string,
    prefs: { notifyPriceDrop?: boolean; notifyBackInStock?: boolean },
  ) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;

  recordProductView: (productId: string, isAuthenticated: boolean) => Promise<void>;
  fetchRecentlyViewed: (isAuthenticated: boolean, limit?: number) => Promise<void>;
  removeRecentlyViewedItem: (productId: string, isAuthenticated: boolean) => Promise<void>;
  clearRecentlyViewed: (isAuthenticated: boolean) => Promise<void>;

  fetchProductAlertStatus: (productId: string) => Promise<void>;
  subscribeAlert: (params: {
    productId: string;
    alertType: ProductAlertType;
    targetPrice?: number | null;
  }) => Promise<boolean>;
  unsubscribeAlert: (productId: string, alertType: ProductAlertType) => Promise<boolean>;

  fetchRecommendations: (params?: {
    isAuthenticated?: boolean;
    limit?: number;
    excludeIds?: string[];
  }) => Promise<void>;

  reset: () => void;
}

const initialState = {
  wishlistIds: [] as string[],
  wishlistItems: [] as WishlistItem[],
  wishlistLoading: false,
  wishlistLoaded: false,
  togglingWishlistIds: [] as string[],
  recentlyViewed: [] as RecentlyViewedItem[],
  recentlyViewedLoading: false,
  alertStatusByProduct: {} as Record<string, ProductAlertStatusSummary>,
  alertActionLoading: {} as Record<string, boolean>,
  recommendations: [] as RecommendedProduct[],
  recommendationsLoading: false,
};

export const useEngagementStore = create<EngagementState>((set, get) => ({
  ...initialState,

  syncOnLogin: async () => {
    try {
      const guestEntries = readGuestRecentStorage();
      const [ids, mergedRecent] = await Promise.all([
        engagementApi.getWishlistIds(),
        guestEntries.length > 0
          ? engagementApi.mergeGuestRecentlyViewed(guestEntries)
          : engagementApi.getRecentlyViewed(16),
      ]);

      if (guestEntries.length > 0) {
        clearGuestRecentStorage();
      }

      set({
        wishlistIds: ids,
        wishlistLoaded: true,
        recentlyViewed: mergedRecent,
      });
    } catch {
      // Non-blocking session hydration
    }
  },

  fetchWishlistIds: async () => {
    try {
      const ids = await engagementApi.getWishlistIds();
      set({ wishlistIds: ids, wishlistLoaded: true });
    } catch {
      // Ignore if unauthenticated
    }
  },

  fetchWishlist: async () => {
    set({ wishlistLoading: true });
    try {
      const items = await engagementApi.getWishlist();
      set({
        wishlistItems: items,
        wishlistIds: items.map((item) => item.productId),
        wishlistLoaded: true,
        wishlistLoading: false,
      });
    } catch (err) {
      set({ wishlistLoading: false });
      toast.error(getApiErrorMessage(err, 'Failed to load wishlist'));
    }
  },

  toggleWishlist: async (productId: string, productName?: string) => {
    if (!productId || get().togglingWishlistIds.includes(productId)) {
      return get().wishlistIds.includes(productId);
    }

    const wasWishlisted = get().wishlistIds.includes(productId);

    set((state) => ({
      togglingWishlistIds: [...state.togglingWishlistIds, productId],
      wishlistIds: wasWishlisted
        ? state.wishlistIds.filter((id) => id !== productId)
        : [productId, ...state.wishlistIds],
    }));

    try {
      const result = await engagementApi.toggleWishlist(productId);
      set((state) => ({
        wishlistIds: result.wishlisted
          ? Array.from(new Set([productId, ...state.wishlistIds]))
          : state.wishlistIds.filter((id) => id !== productId),
        wishlistItems: result.wishlisted
          ? result.item
            ? [result.item, ...state.wishlistItems.filter((i) => i.productId !== productId)]
            : state.wishlistItems
          : state.wishlistItems.filter((i) => i.productId !== productId),
      }));

      toast.success(
        result.wishlisted
          ? `${productName || 'Item'} saved to your wishlist`
          : `${productName || 'Item'} removed from wishlist`,
        { autoClose: 2000 },
      );

      return result.wishlisted;
    } catch (err) {
      set((state) => ({
        wishlistIds: wasWishlisted
          ? Array.from(new Set([productId, ...state.wishlistIds]))
          : state.wishlistIds.filter((id) => id !== productId),
      }));
      toast.error(getApiErrorMessage(err, 'Could not update wishlist'));
      return wasWishlisted;
    } finally {
      set((state) => ({
        togglingWishlistIds: state.togglingWishlistIds.filter((id) => id !== productId),
      }));
    }
  },

  updateWishlistPrefs: async (productId, prefs) => {
    try {
      const updated = await engagementApi.updateWishlistPreferences(productId, prefs);
      set((state) => ({
        wishlistItems: state.wishlistItems.map((item) =>
          item.productId === productId ? updated : item,
        ),
      }));
      toast.success('Wishlist alert preference updated', { autoClose: 1800 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update wishlist alert preference'));
    }
  },

  removeFromWishlist: async (productId: string) => {
    const prevItems = get().wishlistItems;
    const prevIds = get().wishlistIds;
    set({
      wishlistItems: prevItems.filter((item) => item.productId !== productId),
      wishlistIds: prevIds.filter((id) => id !== productId),
    });

    try {
      await engagementApi.removeFromWishlist(productId);
      toast.success('Removed from wishlist', { autoClose: 1800 });
    } catch (err) {
      set({ wishlistItems: prevItems, wishlistIds: prevIds });
      toast.error(getApiErrorMessage(err, 'Failed to remove item from wishlist'));
    }
  },

  recordProductView: async (productId: string, isAuthenticated: boolean) => {
    if (!productId) return;

    if (!isAuthenticated) {
      const nowIso = new Date().toISOString();
      const existing = readGuestRecentStorage().filter((e) => e.productId !== productId);
      writeGuestRecentStorage([{ productId, viewedAt: nowIso }, ...existing]);
      return;
    }

    try {
      await engagementApi.recordProductView(productId);
    } catch {
      // Non-blocking analytics/history call
    }
  },

  fetchRecentlyViewed: async (isAuthenticated: boolean, limit = 12) => {
    set({ recentlyViewedLoading: true });
    try {
      if (isAuthenticated) {
        const items = await engagementApi.getRecentlyViewed(limit);
        set({ recentlyViewed: items, recentlyViewedLoading: false });
        return;
      }

      const guestEntries = readGuestRecentStorage().slice(0, limit);
      if (guestEntries.length === 0) {
        set({ recentlyViewed: [], recentlyViewedLoading: false });
        return;
      }

      const snapshots = await engagementApi.hydrateGuestRecentlyViewed(
        guestEntries.map((entry) => entry.productId),
      );
      const viewedAtById = new Map(guestEntries.map((e) => [e.productId, e.viewedAt]));
      const mapped: RecentlyViewedItem[] = snapshots.map((product) => ({
        productId: product.id,
        viewCount: 1,
        viewedAt: viewedAtById.get(product.id) || new Date().toISOString(),
        product,
      }));
      set({ recentlyViewed: mapped, recentlyViewedLoading: false });
    } catch {
      set({ recentlyViewedLoading: false });
    }
  },

  removeRecentlyViewedItem: async (productId: string, isAuthenticated: boolean) => {
    const prev = get().recentlyViewed;
    set({ recentlyViewed: prev.filter((item) => item.productId !== productId) });

    if (!isAuthenticated) {
      const updated = readGuestRecentStorage().filter((e) => e.productId !== productId);
      writeGuestRecentStorage(updated);
      return;
    }

    try {
      await engagementApi.removeRecentlyViewedItem(productId);
    } catch {
      set({ recentlyViewed: prev });
    }
  },

  clearRecentlyViewed: async (isAuthenticated: boolean) => {
    const prev = get().recentlyViewed;
    set({ recentlyViewed: [] });

    if (!isAuthenticated) {
      clearGuestRecentStorage();
      return;
    }

    try {
      await engagementApi.clearRecentlyViewed();
      toast.success('Browsing history cleared', { autoClose: 1800 });
    } catch (err) {
      set({ recentlyViewed: prev });
      toast.error(getApiErrorMessage(err, 'Failed to clear browsing history'));
    }
  },

  fetchProductAlertStatus: async (productId: string) => {
    try {
      const summary = await engagementApi.getProductAlertStatus(productId);
      set((state) => ({
        alertStatusByProduct: {
          ...state.alertStatusByProduct,
          [productId]: summary,
        },
      }));
    } catch {
      // Ignore if unauthenticated
    }
  },

  subscribeAlert: async ({ productId, alertType, targetPrice }) => {
    const key = `${productId}:${alertType}`;
    set((state) => ({
      alertActionLoading: { ...state.alertActionLoading, [key]: true },
    }));

    try {
      const sub = await engagementApi.subscribeAlert({ productId, alertType, targetPrice });
      set((state) => {
        const current = state.alertStatusByProduct[productId] || {
          productId,
          backInStockSubscribed: false,
          backInStockSubscription: null,
          priceDropSubscribed: false,
          priceDropSubscription: null,
        };

        return {
          alertStatusByProduct: {
            ...state.alertStatusByProduct,
            [productId]: {
              ...current,
              ...(alertType === 'back_in_stock'
                ? { backInStockSubscribed: true, backInStockSubscription: sub }
                : { priceDropSubscribed: true, priceDropSubscription: sub }),
            },
          },
        };
      });

      toast.success(
        alertType === 'back_in_stock'
          ? "We'll notify you as soon as this item is back in stock!"
          : targetPrice
            ? `Price drop alert set for ₹${targetPrice} or less!`
            : "We'll notify you when the price drops!",
      );
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not activate product alert'));
      return false;
    } finally {
      set((state) => ({
        alertActionLoading: { ...state.alertActionLoading, [key]: false },
      }));
    }
  },

  unsubscribeAlert: async (productId, alertType) => {
    const key = `${productId}:${alertType}`;
    set((state) => ({
      alertActionLoading: { ...state.alertActionLoading, [key]: true },
    }));

    try {
      await engagementApi.unsubscribeAlert(productId, alertType);
      set((state) => {
        const current = state.alertStatusByProduct[productId];
        if (!current) return state;
        return {
          alertStatusByProduct: {
            ...state.alertStatusByProduct,
            [productId]: {
              ...current,
              ...(alertType === 'back_in_stock'
                ? { backInStockSubscribed: false, backInStockSubscription: null }
                : { priceDropSubscribed: false, priceDropSubscription: null }),
            },
          },
        };
      });
      toast.info(
        alertType === 'back_in_stock'
          ? 'Back-in-stock alert removed'
          : 'Price drop alert removed',
        { autoClose: 1800 },
      );
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not cancel product alert'));
      return false;
    } finally {
      set((state) => ({
        alertActionLoading: { ...state.alertActionLoading, [key]: false },
      }));
    }
  },

  fetchRecommendations: async (params) => {
    set({ recommendationsLoading: true });
    try {
      const guestIds = !params?.isAuthenticated
        ? readGuestRecentStorage().map((e) => e.productId)
        : undefined;
      const items = await engagementApi.getRecommendations({
        limit: params?.limit ?? 8,
        recentIds: guestIds,
        excludeIds: params?.excludeIds,
      });
      set({ recommendations: items, recommendationsLoading: false });
    } catch {
      set({ recommendationsLoading: false });
    }
  },

  reset: () => set({ ...initialState }),
}));
