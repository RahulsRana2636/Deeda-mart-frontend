'use client';

import React, { useEffect } from 'react';
import { useShopkeeperProductStore } from '@/features/shopkeeper/products/store/useShopkeeperProductStore';
import { useShopkeeperShopStore } from '@/features/shopkeeper/shops/store/useShopkeeperShopStore';
import { useShopkeeperOrderStore } from '@/features/shopkeeper/orders/store/useShopkeeperOrderStore';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { 
  ShoppingBag, 
  Store, 
  Plus, 
  ArrowRight, 
  Package, 
  CheckCircle2, 
  AlertTriangle,
  ExternalLink,
  Clock
} from 'lucide-react';
import Link from 'next/link';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { StatsCardSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge';
import { formatPaise, formatOrderDate } from '@/features/orders/utils/order.utils';
import { 
  getProductImageUrl, 
  formatPrice, 
  safeString, 
  safeNumber 
} from '@/lib/data-normalizers';

export const ShopkeeperOverviewView: React.FC = () => {
  const { products, loading: productsLoading, fetchShopkeeperProducts } = useShopkeeperProductStore();
  const { shops, loading: shopsLoading, fetchShopkeeperShops } = useShopkeeperShopStore();
  const { sellerOrders, loading: ordersLoading, fetchSellerOrders } = useShopkeeperOrderStore();
  const { user } = useAuthStore();

  useEffect(() => {
    void fetchShopkeeperProducts();
    void fetchShopkeeperShops();
    void fetchSellerOrders();
  }, [fetchShopkeeperProducts, fetchShopkeeperShops, fetchSellerOrders]);

  const loading = productsLoading || shopsLoading || ordersLoading;

  const validProducts = Array.isArray(products) ? products : [];
  const validShops = Array.isArray(shops) ? shops : [];
  const validOrders = Array.isArray(sellerOrders) ? sellerOrders : [];

  const inStockCount = validProducts.filter((p) => safeNumber(p.quantity, 0) > 0).length;
  const outOfStockCount = validProducts.filter((p) => safeNumber(p.quantity, 0) <= 0).length;
  const pendingOrdersCount = validOrders.filter(
    (o) => o.status === 'pending' || o.status === 'placed' || o.status === 'processing'
  ).length;

  if (loading && validProducts.length === 0 && validShops.length === 0 && validOrders.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Store Operations & Inventory Overview"
          description="Manage your catalog, track stock availability, and fulfill customer orders."
          breadcrumbs={[
            { label: 'Merchant Hub', href: '/shopkeeper' },
            { label: 'Overview' }
          ]}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <StatsCardSkeleton key={i} />
          ))}
        </div>
        <TableSkeleton rows={5} columns={5} />
      </div>
    );
  }

  const merchantName = safeString(user?.name, 'Merchant');

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Store Operations & Inventory Overview"
        description={`Welcome back, ${merchantName}. Manage your catalog, track stock availability, and fulfill customer orders.`}
        breadcrumbs={[
          { label: 'Merchant Hub', href: '/shopkeeper' },
          { label: 'Overview' }
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/shopkeeper/shops/add">
              <Button size="sm" variant="outline" icon={<Store size={14} />}>
                Add Outlet
              </Button>
            </Link>
          </div>
        }
      />

      {/* Operational KPI Metrics (5 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Active Products"
          value={validProducts.length}
          icon={ShoppingBag}
          description="Total items in catalog"
        />
        <StatsCard
          title="Registered Outlets"
          value={validShops.length}
          icon={Store}
          badge="Verified"
          description="Physical and online storefronts"
        />
        <StatsCard
          title="Orders Received"
          value={validOrders.length}
          icon={Package}
          badge={pendingOrdersCount > 0 ? `${pendingOrdersCount} To Fulfill` : undefined}
          trend={pendingOrdersCount > 0 ? 'up' : 'neutral'}
          description="Customer packages for your shops"
        />
        <StatsCard
          title="In Stock Items"
          value={inStockCount}
          icon={CheckCircle2}
          trend="up"
          description="Ready for dispatch"
        />
        <StatsCard
          title="Stock Alerts"
          value={outOfStockCount}
          icon={AlertTriangle}
          trend={outOfStockCount > 0 ? 'down' : 'neutral'}
          description="Replenishment required"
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Products & Recent Orders */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Recent Orders Card */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Recent Customer Orders</h2>
                <p className="text-xs text-slate-500">Orders placed for items in your storefronts</p>
              </div>
              <Link
                href="/shopkeeper/orders"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                <span>Manage Orders</span>
                <ArrowRight size={13} />
              </Link>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-4 py-3">Order Ref</th>
                    <th className="px-4 py-3">Outlet</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {validOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <Package size={22} className="text-slate-400" />
                          <p className="font-semibold text-xs text-slate-700">No orders received yet</p>
                          <p className="text-[11px] text-slate-400">Customer orders will appear here automatically.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    validOrders.slice(0, 5).map((so) => (
                      <tr key={so.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          #{so.sellerOrderNumber || so.id.slice(0, 8)}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {so.shopNameSnapshot}
                        </td>
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                          {formatOrderDate(so.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                          {formatPaise(so.totalAmount)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <OrderStatusBadge status={so.status} size="sm" />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href="/shopkeeper/orders"
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                          >
                            Update
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Product Catalog Card */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Your Product Catalog</h2>
                <p className="text-xs text-slate-500">Recently published items across your stores</p>
              </div>
              <Link
                href="/shopkeeper/products"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                <span>View All Products</span>
                <ArrowRight size={13} />
              </Link>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {validProducts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Package size={24} className="text-slate-400" />
                          <p className="font-semibold text-slate-700">No products listed yet</p>
                          <p className="text-xs text-slate-500 max-w-xs">Start selling by adding your first product to the Deeda-Mart marketplace.</p>
                          <Link href="/shopkeeper/products/add" className="mt-2">
                            <Button size="sm" variant="primary" icon={<Plus size={13} />}>
                              Add Product
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    validProducts.slice(0, 5).map((p) => {
                      const inStock = safeNumber(p.quantity, 0) > 0;
                      const imgUrl = getProductImageUrl(p);
                      const displayName = safeString(p.name, 'Untitled Product');
                      return (
                        <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                                {imgUrl ? (
                                  <img
                                    src={imgUrl}
                                    alt={displayName}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <Package size={14} className="text-slate-400" />
                                )}
                              </div>
                              <div className="overflow-hidden max-w-xs">
                                <p className="font-semibold text-slate-900 truncate" title={displayName}>
                                  {displayName}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">ID: #{safeString(p.id).slice(0, 8)}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600 font-medium">
                            {safeString(p.category, 'General')}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900">
                            ₹{formatPrice(p.price)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={inStock ? 'success' : 'danger'} size="sm" dot>
                              {inStock ? `${safeNumber(p.quantity, 0)} In Stock` : 'Out of Stock'}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link
                              href={`/shopkeeper/products/edit/${p.id}`}
                              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                            >
                              Edit
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Storefronts & Quick Actions */}
        <div className="space-y-6">
          {/* Outlets Summary */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Your Storefronts ({validShops.length})
              </h3>
              <Link href="/shopkeeper/shops" className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700">
                Manage
              </Link>
            </div>

            {validShops.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-slate-200 rounded-md">
                <Store size={20} className="mx-auto text-slate-400 mb-1" />
                <p className="text-xs text-slate-600 font-medium">No outlets registered</p>
                <Link href="/shopkeeper/shops/add" className="inline-block mt-2">
                  <Button size="sm" variant="outline">
                    Register Store
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {validShops.map((shop) => (
                  <div
                    key={shop.id}
                    className="flex items-center justify-between p-2.5 rounded-md border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className="w-8 h-8 rounded-md bg-white border border-slate-200 flex items-center justify-center shrink-0">
                        {shop.banner_url ? (
                          <img src={shop.banner_url} alt="" className="w-full h-full object-cover rounded" />
                        ) : (
                          <Store size={14} className="text-indigo-600" />
                        )}
                      </div>
                      <div className="overflow-hidden">
                        <p className="font-semibold text-xs text-slate-900 truncate">{safeString(shop.name, 'Store')}</p>
                        <p className="text-[10px] text-slate-500 truncate">{safeString(shop.location, 'Online')} • {safeString(shop.category, 'Retail')}</p>
                      </div>
                    </div>
                    <Badge variant="success" size="sm">
                      Open
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Operations Actions */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
              Merchant Operations
            </h3>

            <Link
              href="/shopkeeper/orders"
              className="flex items-center justify-between p-2.5 rounded-md border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all text-xs font-medium text-slate-800 group"
            >
              <div className="flex items-center gap-2">
                <Package size={15} className="text-indigo-600" />
                <span>Fulfill Customer Orders</span>
              </div>
              <ArrowRight size={13} className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
            </Link>

            <Link
              href="/shopkeeper/products/add"
              className="flex items-center justify-between p-2.5 rounded-md border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all text-xs font-medium text-slate-800 group"
            >
              <div className="flex items-center gap-2">
                <Plus size={15} className="text-indigo-600" />
                <span>Add Product to Catalog</span>
              </div>
              <ArrowRight size={13} className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
            </Link>

            <Link
              href="/"
              className="flex items-center justify-between p-2.5 rounded-md border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all text-xs font-medium text-slate-800 group"
            >
              <div className="flex items-center gap-2">
                <ExternalLink size={15} className="text-indigo-600" />
                <span>Preview Marketplace Catalog</span>
              </div>
              <ArrowRight size={13} className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopkeeperOverviewView;
