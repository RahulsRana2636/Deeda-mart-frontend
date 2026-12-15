'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useAdminWholesalerStore, AdminWholesaler } from '@/features/admin/wholesalers/store/useAdminWholesalerStore';
import { Edit2, Trash2, Truck, MapPin, Plus, FileText } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { safeString } from '@/lib/data-normalizers';

export const AdminWholesalersView: React.FC = () => {
  const {
    wholesalers,
    loading,
    isDeleting,
    fetchAdminWholesalers,
    deleteWholesaler,
  } = useAdminWholesalerStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    fetchAdminWholesalers();
  }, [fetchAdminWholesalers]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete wholesaler "${name}"?`)) return;
    try {
      await deleteWholesaler(id);
      toast.success(`Wholesaler "${name}" deleted successfully!`);
    } catch {
      toast.error('Failed to delete wholesaler.');
    }
  };

  const categories = ['All', 'Electronics', 'Textiles', 'Industrial', 'Grocery & FMCG', 'Automotive'];

  const filteredWholesalers = useMemo(() => {
    let list = Array.isArray(wholesalers) ? wholesalers : [];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((w) => {
        const nameStr = safeString(w.business_name).toLowerCase();
        const locStr = safeString(w.location).toLowerCase();
        const catStr = safeString(w.category).toLowerCase();
        const gstStr = safeString(w.gst_number).toLowerCase();
        return nameStr.includes(q) || locStr.includes(q) || catStr.includes(q) || gstStr.includes(q);
      });
    }
    if (categoryFilter !== 'All') {
      list = list.filter((w) => safeString(w.category).toLowerCase() === categoryFilter.toLowerCase());
    }
    return list;
  }, [wholesalers, searchQuery, categoryFilter]);

  const columns: Column<AdminWholesaler>[] = [
    {
      key: 'business_name',
      header: 'Wholesale Partner',
      render: (item) => {
        const displayName = safeString(item.business_name, 'Wholesale Supplier');
        return (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
              {item.banner_url ? (
                <img src={item.banner_url} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <Truck size={16} className="text-slate-400" />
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
      key: 'location',
      header: 'Distribution Hub',
      render: (item) => (
        <div className="flex items-center gap-1 text-slate-600 text-xs">
          <MapPin size={13} className="text-slate-400 shrink-0" />
          <span className="truncate max-w-[140px]">{safeString(item.location, 'Central Depot')}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Vertical Focus',
      render: (item) => (
        <Badge variant="warning" size="sm">
          {safeString(item.category, 'General Bulk')}
        </Badge>
      ),
    },
    {
      key: 'gst_number',
      header: 'GST / Tax ID',
      render: (item) => (
        <div className="flex items-center gap-1 text-slate-600 text-xs font-mono">
          <FileText size={12} className="text-slate-400 shrink-0" />
          <span>{safeString(item.gst_number, 'VERIFIED')}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Tier Status',
      render: () => (
        <Badge variant="success" size="sm" dot>
          Approved B2B
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => {
        const targetName = safeString(item.business_name, 'Wholesaler');
        return (
          <div className="flex items-center justify-end gap-1">
            <Link
              href={`/admin/wholesalers/edit/${item.id}`}
              className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
              title="Edit wholesaler"
            >
              <Edit2 size={14} />
            </Link>
            <button
              onClick={() => handleDelete(item.id, targetName)}
              disabled={isDeleting === item.id}
              className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
              title="Delete wholesaler"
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
        title="Wholesale & B2B Supplier Directory"
        description="Moderate bulk logistics partners, verified warehouse operators, and tier-1 suppliers."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Wholesalers' }
        ]}
        actions={
          <Link href="/admin/wholesalers/add">
            <Button size="sm" variant="primary" icon={<Plus size={14} />}>
              Onboard Wholesaler
            </Button>
          </Link>
        }
      />

      <DataTable<AdminWholesaler>
        columns={columns}
        data={filteredWholesalers}
        loading={loading}
        searchPlaceholder="Search suppliers by business name, GST, or hub..."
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

export default AdminWholesalersView;
