'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useAdminProductStore, AdminProduct } from '@/features/admin/products/store/useAdminProductStore';
import { Edit2, Trash2, Package, Plus, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { 
  getProductImageUrl, 
  formatPrice, 
  formatDate, 
  safeString, 
  safeNumber 
} from '@/lib/data-normalizers';

export const AdminProductsView: React.FC = () => {
  const {
    products,
    loading,
    isDeleting,
    fetchAdminProducts,
    adminPagination,
    deleteProduct,
  } = useAdminProductStore();

  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    fetchAdminProducts(currentPage, limit);
  }, [fetchAdminProducts, currentPage, limit]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete product "${name}"?`)) return;
    try {
      await deleteProduct(id);
      toast.success(`Product "${name}" deleted successfully!`);
    } catch {
      toast.error('Failed to delete product. Please try again.');
    }
  };

  const categories = ['All', 'Electronics', 'Fashion', 'Grocery', 'Beauty', 'Home & Garden', 'Automotive'];

  const filteredProducts = useMemo(() => {
    let list = Array.isArray(products) ? products : [];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((p) => {
        const titleStr = safeString(p.name).toLowerCase();
        const brandStr = safeString(p.brand).toLowerCase();
        const catStr = safeString(p.category).toLowerCase();
        return titleStr.includes(q) || brandStr.includes(q) || catStr.includes(q);
      });
    }
    if (categoryFilter !== 'All') {
      list = list.filter((p) => safeString(p.category).toLowerCase() === categoryFilter.toLowerCase());
    }
    return list;
  }, [products, searchQuery, categoryFilter]);

  const columns: Column<AdminProduct>[] = [
    {
      key: 'name',
      header: 'Product',
      render: (item) => {
        const imgUrl = getProductImageUrl(item);
        const displayName = safeString(item.name, 'Untitled Product');
        const colorList = Array.isArray(item.color)
          ? item.color
          : typeof item.color === 'string' && item.color.trim()
          ? (item.color.startsWith('[') ? (() => { try { return JSON.parse(item.color); } catch { return [item.color]; } })() : item.color.split(',').map((s: string) => s.trim()))
          : [];

        return (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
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
                <Package size={18} className="text-slate-400" />
              )}
            </div>
            <div className="max-w-xs space-y-0.5">
              <p className="font-semibold text-slate-900 truncate" title={displayName}>
                {displayName}
              </p>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] text-slate-400 font-mono">#{safeString(item.id).slice(0, 8)}</span>
                {colorList.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200" title={`Colors: ${colorList.join(', ')}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                    {colorList.slice(0, 2).join(', ')}{colorList.length > 2 ? ` +${colorList.length - 2}` : ''}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'category',
      header: 'Category',
      render: (item) => (
        <span className="text-xs font-medium text-slate-600">
          {safeString(item.category, 'General')}
        </span>
      ),
    },
    {
      key: 'brand',
      header: 'Brand',
      render: (item) => (
        <span className="text-xs text-slate-600">
          {safeString(item.brand, '—')}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (item) => (
        <div className="space-y-0.5">
          <span className="text-xs font-bold text-slate-900 block">
            ₹{formatPrice(item.price)}
          </span>
          {safeNumber(item.discount_price, 0) > 0 && (
            <span className="text-[10px] text-emerald-600 font-medium block">
              Deal: ₹{formatPrice(item.discount_price)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'Stock Qty',
      render: (item) => {
        const qty = safeNumber(item.quantity, 0);
        return (
          <span className="text-xs font-medium text-slate-700">
            {qty} units
          </span>
        );
      },
    },
    {
      key: 'availability',
      header: 'Availability',
      render: (item) => {
        const isAvailable = item.availability !== 'Out of Stock' && safeNumber(item.quantity, 1) > 0;
        const label = item.availability || (isAvailable ? 'In Stock' : 'Out of Stock');
        return (
          <Badge variant={label === 'In Stock' ? 'success' : 'danger'} size="sm" dot>
            {label}
          </Badge>
        );
      },
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (item) => (
        <span className="text-[11px] text-slate-500">
          {formatDate(item.created_at, '—')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => {
        const targetName = safeString(item.name, 'Product');
        return (
          <div className="flex items-center justify-end gap-1">
            <Link
              href={`/admin/products/edit/${item.id}`}
              className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
              title="Edit product"
            >
              <Edit2 size={14} />
            </Link>
            <button
              onClick={() => handleDelete(item.id, targetName)}
              disabled={isDeleting === item.id}
              className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
              title="Delete product"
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
        title="Products Moderation & Catalog"
        description="Review, modify, or onboard merchandise listed in the public marketplace."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Products' }
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/products/moderation">
              <Button size="sm" variant="outline" icon={<ShieldCheck size={14} />}>
                Moderation Queue
              </Button>
            </Link>
            <Link href="/admin/products/add">
              <Button size="sm" variant="primary" icon={<Plus size={14} />}>
                Add Product
              </Button>
            </Link>
          </div>
        }
      />

      <DataTable<AdminProduct>
        columns={columns}
        data={filteredProducts}
        loading={loading}
        searchPlaceholder="Search products by title, category, or brand..."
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
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>
          </div>
        }
        pagination={
          adminPagination
            ? {
                currentPage: adminPagination.currentPage,
                totalPages: adminPagination.totalPages,
                totalItems: adminPagination.totalProducts,
                limit: adminPagination.limit,
                onPageChange: (page) => setCurrentPage(page),
                onLimitChange: (lim) => {
                  setLimit(lim);
                  setCurrentPage(1);
                },
              }
            : undefined
        }
      />
    </div>
  );
};

export default AdminProductsView;
