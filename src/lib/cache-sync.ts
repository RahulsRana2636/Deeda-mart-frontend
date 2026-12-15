import { useMarketplaceStore, MarketplaceProduct } from '@/features/marketplace/store/useMarketplaceStore';
import { useShopkeeperProductStore, ShopkeeperProduct } from '@/features/shopkeeper/products/store/useShopkeeperProductStore';
import { useShopkeeperShopStore, ShopkeeperShop } from '@/features/shopkeeper/shops/store/useShopkeeperShopStore';
import { useShopkeeperOrderStore } from '@/features/shopkeeper/orders/store/useShopkeeperOrderStore';
import { useAdminProductStore, AdminProduct } from '@/features/admin/products/store/useAdminProductStore';
import { useAdminShopStore, AdminShop } from '@/features/admin/shops/store/useAdminShopStore';
import { useAdminUserStore, AdminUser } from '@/features/admin/users/store/useAdminUserStore';
import { useAdminWholesalerStore, AdminWholesaler } from '@/features/admin/wholesalers/store/useAdminWholesalerStore';
import { useAdminStatsStore } from '@/features/admin/overview/store/useAdminStatsStore';
import { useCartStore } from '@/features/cart/store/useCartStore';
import { useAddressStore } from '@/features/addresses/store/useAddressStore';
import { useCheckoutStore } from '@/features/checkout/store/useCheckoutStore';
import { useOrderStore } from '@/features/orders/store/useOrderStore';
import { useNotificationStore } from '@/features/notifications/store/useNotificationStore';
import { useEngagementStore } from '@/features/engagement/store/useEngagementStore';
import { useLoyaltyStore } from '@/features/loyalty/store/useLoyaltyStore';
import { useSearchStore } from '@/features/search/store/useSearchStore';

export type UnifiedProduct = Partial<AdminProduct> & Partial<ShopkeeperProduct> & Partial<MarketplaceProduct> & { id: string };
export type UnifiedShop = Partial<AdminShop> & Partial<ShopkeeperShop> & { id: string };

/**
 * Synchronizes product creation across all affected domain caches without requiring full-list refetches.
 */
export const syncProductCreated = (product: UnifiedProduct) => {
  const normProduct = product as unknown as MarketplaceProduct & AdminProduct & ShopkeeperProduct;
  useMarketplaceStore.getState().upsertProduct(normProduct);
  useAdminProductStore.getState().upsertProduct(normProduct);
  useShopkeeperProductStore.getState().upsertProduct(normProduct);
  useAdminStatsStore.getState().invalidate();
};

/**
 * Synchronizes product update across all affected domain caches.
 */
export const syncProductUpdated = (product: UnifiedProduct) => {
  const normProduct = product as unknown as MarketplaceProduct & AdminProduct & ShopkeeperProduct;
  useMarketplaceStore.getState().upsertProduct(normProduct);
  useAdminProductStore.getState().upsertProduct(normProduct);
  useShopkeeperProductStore.getState().upsertProduct(normProduct);
};

/**
 * Synchronizes product deletion across all affected domain caches.
 */
export const syncProductDeleted = (id: string) => {
  useMarketplaceStore.getState().removeProduct(id);
  useAdminProductStore.getState().removeProduct(id);
  useShopkeeperProductStore.getState().removeProduct(id);
  useAdminStatsStore.getState().invalidate();
};

/**
 * Synchronizes shop creation across admin and shopkeeper stores.
 */
export const syncShopCreated = (shop: UnifiedShop) => {
  const normShop = shop as unknown as AdminShop & ShopkeeperShop;
  useAdminShopStore.getState().upsertShop(normShop);
  useShopkeeperShopStore.getState().upsertShop(normShop);
  useAdminStatsStore.getState().invalidate();
};

/**
 * Synchronizes shop update across admin and shopkeeper stores.
 */
export const syncShopUpdated = (shop: UnifiedShop) => {
  const normShop = shop as unknown as AdminShop & ShopkeeperShop;
  useAdminShopStore.getState().upsertShop(normShop);
  useShopkeeperShopStore.getState().upsertShop(normShop);
};

/**
 * Synchronizes shop deletion across admin and shopkeeper stores.
 */
export const syncShopDeleted = (id: string) => {
  useAdminShopStore.getState().removeShop(id);
  useShopkeeperShopStore.getState().removeShop(id);
  useAdminStatsStore.getState().invalidate();
};

/**
 * Synchronizes user creation across admin stores.
 */
export const syncUserCreated = (user: Partial<AdminUser> & { id: string }) => {
  useAdminUserStore.getState().upsertUser(user as AdminUser);
  useAdminStatsStore.getState().invalidate();
};

/**
 * Synchronizes user update across admin stores.
 */
export const syncUserUpdated = (user: Partial<AdminUser> & { id: string }) => {
  useAdminUserStore.getState().upsertUser(user as AdminUser);
};

/**
 * Synchronizes user deletion across admin stores.
 */
export const syncUserDeleted = (id: string) => {
  useAdminUserStore.getState().removeUser(id);
  useAdminStatsStore.getState().invalidate();
};

/**
 * Synchronizes wholesaler creation across admin stores.
 */
export const syncWholesalerCreated = (wholesaler: Partial<AdminWholesaler> & { id: string }) => {
  useAdminWholesalerStore.getState().upsertWholesaler(wholesaler as AdminWholesaler);
  useAdminStatsStore.getState().invalidate();
};

/**
 * Synchronizes wholesaler update across admin stores.
 */
export const syncWholesalerUpdated = (wholesaler: Partial<AdminWholesaler> & { id: string }) => {
  useAdminWholesalerStore.getState().upsertWholesaler(wholesaler as AdminWholesaler);
};

/**
 * Synchronizes wholesaler deletion across admin stores.
 */
export const syncWholesalerDeleted = (id: string) => {
  useAdminWholesalerStore.getState().removeWholesaler(id);
  useAdminStatsStore.getState().invalidate();
};

/**
 * Resets all user-scoped and in-memory caches upon user logout or session switch.
 */
export const resetAllDomainStores = () => {
  // Public marketplace products are public and shared across sessions; invalidate rather than wiping to empty
  useMarketplaceStore.getState().invalidate();
  useShopkeeperProductStore.getState().reset();
  useShopkeeperShopStore.getState().reset();
  useAdminProductStore.getState().reset();
  useAdminShopStore.getState().reset();
  useAdminUserStore.getState().reset();
  useAdminWholesalerStore.getState().reset();
  useAdminStatsStore.getState().reset();
  useCartStore.getState().resetCart();
  useAddressStore.getState().reset();
  useCheckoutStore.getState().reset();
  useOrderStore.getState().reset();
  useShopkeeperOrderStore.getState().reset();
  useNotificationStore.getState().reset();
  useEngagementStore.getState().reset();
  useLoyaltyStore.getState().reset();
  useSearchStore.getState().reset();
};
