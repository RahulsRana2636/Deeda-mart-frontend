'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Flag,
  Package,
  RefreshCw,
  Eye,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api-client';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type {
  ModerationProductItem,
  ProductModerationStatus,
} from '@/features/admin/types/adminMarketplace.types';
import { formatPrice, formatDate } from '@/lib/data-normalizers';

const STATUS_TABS: Array<{ label: string; value: string }> = [
  { label: 'Pending & Flagged', value: 'pending,flagged' },
  { label: 'Pending Only', value: 'pending' },
  { label: 'Flagged', value: 'flagged' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Approved', value: 'approved' },
  { label: 'All Products', value: 'all' },
];

export const AdminProductModerationView: React.FC = () => {
  const [products, setProducts] = useState<ModerationProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('pending,flagged');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalTarget, setModalTarget] = useState<ModerationProductItem | null>(null);
  const [decision, setDecision] = useState<ProductModerationStatus>('approved');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminMarketplaceApi.listProductsForModeration({
        moderationStatus: statusTab,
        search: search.trim() || undefined,
        page,
        limit,
      });
      setProducts(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
      setSelectedIds([]);
    } catch {
      toast.error('Failed to load product moderation queue.');
    } finally {
      setLoading(false);
    }
  }, [statusTab, search, page, limit]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleBulkDecision = async (bulkDecision: ProductModerationStatus) => {
    if (selectedIds.length === 0) return;
    let bulkReason: string | undefined;
    if (bulkDecision === 'rejected' || bulkDecision === 'flagged') {
      const promptRes = prompt(`Enter reason for marking ${selectedIds.length} product(s) as ${bulkDecision}:`);
      if (!promptRes || !promptRes.trim()) {
        toast.error('Moderation reason is required.');
        return;
      }
      bulkReason = promptRes.trim();
    }
    setSubmitting(true);
    try {
      const res = await adminMarketplaceApi.bulkModerateProducts({
        productIds: selectedIds,
        decision: bulkDecision,
        reason: bulkReason,
      });
      toast.success(`Updated ${res.updatedCount} product(s) to ${bulkDecision}.`);
      await loadProducts();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Bulk moderation failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openModerateModal = (item: ModerationProductItem, defaultDecision?: ProductModerationStatus) => {
    setModalTarget(item);
    setDecision(defaultDecision || (item.moderation_status === 'approved' ? 'flagged' : 'approved'));
    setReason('');
    setNotes(item.moderation_notes || '');
  };

  const handleSingleModerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTarget) return;
    if ((decision === 'rejected' || decision === 'flagged') && !reason.trim()) {
      toast.error('A reason is required when rejecting or flagging a product.');
      return;
    }
    setSubmitting(true);
    try {
      await adminMarketplaceApi.moderateProduct(modalTarget.id, {
        decision,
        reason: reason.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      toast.success(`Product "${modalTarget.name}" marked as ${decision}.`);
      setModalTarget(null);
      await loadProducts();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Moderation update failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const badgeVariant = (st: string): 'success' | 'warning' | 'danger' | 'info' => {
    if (st === 'approved') return 'success';
    if (st === 'pending') return 'warning';
    return 'danger';
  };

  const columns: Column<ModerationProductItem>[] = [
    {
      key: 'select',
      header: '',
      render: (item) => (
        <input
          type="checkbox"
          checked={selectedIds.includes(item.id)}
          onChange={() => toggleSelect(item.id)}
          className="rounded border-slate-300 text-indigo-600 cursor-pointer"
        />
      ),
    },
    {
      key: 'name',
      header: 'Product',
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
            {item.image_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
            ) : (
              <Package size={16} className="text-slate-400" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate max-w-[200px]">{item.name}</p>
            <p className="text-[11px] text-slate-500">
              {item.category || 'General'} {item.brand ? `· ${item.brand}` : ''}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'shop',
      header: 'Shop',
      render: (item) => (
        <span className="text-xs text-slate-700 font-medium">{item.shop?.name || 'Marketplace'}</span>
      ),
    },
    {
      key: 'price',
      header: 'Price / Stock',
      render: (item) => (
        <div className="text-xs">
          <p className="font-bold text-slate-900">₹{formatPrice(item.price)}</p>
          <p className="text-[11px] text-slate-500">{item.quantity} in stock</p>
        </div>
      ),
    },
    {
      key: 'moderation_status',
      header: 'Moderation',
      render: (item) => (
        <div>
          <Badge variant={badgeVariant(item.moderation_status)} size="sm" dot>
            {item.moderation_status.toUpperCase()}
          </Badge>
          {item.moderation_notes && (
            <p className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[160px]" title={item.moderation_notes}>
              {item.moderation_notes}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => openModerateModal(item)}
            className="p-1.5 rounded text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
            title="Inspect & moderate"
          >
            <Eye size={14} />
          </button>
          {item.moderation_status !== 'approved' && (
            <button
              onClick={() => openModerateModal(item, 'approved')}
              className="p-1.5 rounded text-emerald-600 hover:bg-emerald-50 cursor-pointer"
              title="Approve product"
            >
              <CheckCircle2 size={14} />
            </button>
          )}
          {item.moderation_status !== 'flagged' && (
            <button
              onClick={() => openModerateModal(item, 'flagged')}
              className="p-1.5 rounded text-amber-600 hover:bg-amber-50 cursor-pointer"
              title="Flag product"
            >
              <Flag size={14} />
            </button>
          )}
          {item.moderation_status !== 'rejected' && (
            <button
              onClick={() => openModerateModal(item, 'rejected')}
              className="p-1.5 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
              title="Reject product"
            >
              <XCircle size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Moderation Queue"
        description="Approve new listings, flag policy violations, or remove non-compliant merchandise from public search."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Products', href: '/admin/products' },
          { label: 'Moderation' },
        ]}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadProducts()}
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => {
                setStatusTab(t.value);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusTab === t.value
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-lg text-xs">
            <span className="font-semibold text-indigo-800">{selectedIds.length} selected</span>
            <Button size="sm" variant="primary" disabled={submitting} onClick={() => void handleBulkDecision('approved')}>
              Bulk Approve
            </Button>
            <Button size="sm" variant="outline" disabled={submitting} onClick={() => void handleBulkDecision('flagged')}>
              Bulk Flag
            </Button>
            <Button size="sm" variant="danger" disabled={submitting} onClick={() => void handleBulkDecision('rejected')}>
              Bulk Reject
            </Button>
          </div>
        )}
      </div>

      <DataTable<ModerationProductItem>
        columns={columns}
        data={products}
        loading={loading}
        searchPlaceholder="Search products by name, SKU, category, or brand..."
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        pagination={{
          currentPage: page,
          totalPages,
          totalItems: total,
          limit,
          onPageChange: setPage,
          onLimitChange: (l) => {
            setLimit(l);
            setPage(1);
          },
        }}
      />

      {modalTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSingleModerate}
            className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Moderate Product: {modalTarget.name}</h3>
              <button type="button" onClick={() => setModalTarget(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="w-12 h-12 rounded bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                  {modalTarget.image_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={modalTarget.image_url} alt={modalTarget.name} className="w-full h-full object-cover" />
                  ) : (
                    <Package size={18} className="text-slate-400" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{modalTarget.name}</p>
                  <p className="text-slate-500">
                    Shop: {modalTarget.shop?.name || '—'} · Category: {modalTarget.category || '—'} · Brand: {modalTarget.brand || '—'}
                  </p>
                  <p className="text-slate-500">
                    HSN: {modalTarget.hsn_code || '—'} · GST: {modalTarget.gst_rate ?? 0}% · Listed: {formatDate(modalTarget.created_at, '—')}
                  </p>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Moderation Decision</label>
                <select
                  value={decision}
                  onChange={(e) => setDecision(e.target.value as ProductModerationStatus)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="approved">Approve (Visible on Marketplace)</option>
                  <option value="pending">Keep Pending Review</option>
                  <option value="flagged">Flag for Policy Violation (Hidden)</option>
                  <option value="rejected">Reject Listing (Hidden)</option>
                </select>
              </div>

              {(decision === 'flagged' || decision === 'rejected') && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Reason *</label>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Prohibited item, counterfeit claim, misleading pricing, missing HSN..."
                    className="w-full p-2.5 border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-700 mb-1">Internal Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  placeholder="Optional reviewer notes..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setModalTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={submitting}>
                  Save Decision
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminProductModerationView;
