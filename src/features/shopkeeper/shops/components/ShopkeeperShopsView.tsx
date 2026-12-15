'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useShopkeeperShopStore, ShopkeeperShop } from '@/features/shopkeeper/shops/store/useShopkeeperShopStore';
import { Edit2, Trash2, Store, MapPin, Plus } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { safeString } from '@/lib/data-normalizers';

export const ShopkeeperShopsView: React.FC = () => {
  const {
    shops,
    loading,
    isDeleting,
    fetchShopkeeperShops,
    deleteShop,
  } = useShopkeeperShopStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    fetchShopkeeperShops();
  }, [fetchShopkeeperShops]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete storefront "${name}"?`)) return;
    try {
      await deleteShop(id);
      toast.success(`Shop "${name}" deleted successfully!`);
    } catch {
      toast.error('Failed to delete storefront.');
    }
  };

  const categories = ['All', 'Electronics', 'Fashion', 'Grocery', 'Beauty', 'Home & Garden', 'Automotive'];

  const filteredShops = useMemo(() => {
    let list = Array.isArray(shops) ? shops : [];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((s) => {
        const nameStr = safeString(s.name).toLowerCase();
        const locStr = safeString(s.location).toLowerCase();
        const catStr = safeString(s.category).toLowerCase();
        return nameStr.includes(q) || locStr.includes(q) || catStr.includes(q);
      });
    }
    if (categoryFilter !== 'All') {
      list = list.filter((s) => safeString(s.category).toLowerCase() === categoryFilter.toLowerCase());
    }
    return list;
  }, [shops, searchQuery, categoryFilter]);

  const columns: Column<ShopkeeperShop>[] = [
    {
      key: 'name',
      header: 'Storefront',
      render: (item) => {
        const displayName = safeString(item.name, 'Store Outlet');
        return (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
              {item.banner_url ? (
                <img src={item.banner_url} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <Store size={16} className="text-slate-400" />
              )}
            </div>
            <div className="max-w-xs">
              <p className="font-semibold text-slate-900 truncate" title={displayName}>
                {displayName}
              </p>
              <p className="text-[10px] text-slate-400 truncate">ID: #{safeString(item.id).slice(0, 8)}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'category',
      header: 'Category',
      render: (item) => (
        <Badge variant="primary" size="sm">
          {safeString(item.category, 'Retail')}
        </Badge>
      ),
    },
    {
      key: 'location',
      header: 'Location / Hub',
      render: (item) => (
        <div className="flex items-center gap-1 text-slate-600 text-xs">
          <MapPin size={13} className="text-slate-400 shrink-0" />
          <span className="truncate max-w-[150px]">{safeString(item.location, 'Online Outlet')}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => {
        const isActive = item.is_active !== false;
        return (
          <Badge variant={isActive ? 'success' : 'danger'} size="sm" dot>
            {isActive ? 'Open for Business' : 'Closed / Inactive'}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => {
        const targetName = safeString(item.name, 'Store');
        return (
          <div className="flex items-center justify-end gap-1">
            <Link
              href={`/shopkeeper/shops/edit/${item.id}`}
              className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
              title="Edit storefront"
            >
              <Edit2 size={14} />
            </Link>
            <button
              onClick={() => handleDelete(item.id, targetName)}
              disabled={isDeleting === item.id}
              className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
              title="Delete storefront"
            >
              <Trash2 size={14} />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Storefronts & Outlets"
        description="Manage your business profile, operating locations, and storefront branding."
        breadcrumbs={[
          { label: 'Merchant Hub', href: '/shopkeeper' },
          { label: 'Shops' }
        ]}
        actions={
          <Link href="/shopkeeper/shops/add">
            <Button size="sm" variant="primary" icon={<Plus size={14} />}>
              Add Storefront
            </Button>
          </Link>
        }
      />

      <DataTable<ShopkeeperShop>
        columns={columns}
        data={filteredShops}
        loading={loading}
        searchPlaceholder="Search outlets by name, category, or location..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        filters={
          <div className="flex items-center gap-1.5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 font-medium outline-none focus:border-indigo-500 cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Verticals' : c}
                </option>
              ))}
            </select>
          </div>
        }
      />
    </div>
  );
};

export default ShopkeeperShopsView;
