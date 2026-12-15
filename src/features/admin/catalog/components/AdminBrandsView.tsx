'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, Plus, Pencil, Trash2, RefreshCw, CheckCircle2, Globe, X } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api-client';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type { BrandItem } from '@/features/admin/types/adminMarketplace.types';

export const AdminBrandsView: React.FC = () => {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BrandItem | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [description, setDescription] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadBrands = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminMarketplaceApi.listAdminBrands({
        search: search.trim() || undefined,
      });
      setBrands(list);
    } catch {
      toast.error('Failed to load brands.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadBrands();
  }, [loadBrands]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setWebsiteUrl('');
    setDescription('');
    setIsVerified(true);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (brand: BrandItem) => {
    setEditing(brand);
    setName(brand.name);
    setSlug(brand.slug);
    setWebsiteUrl(brand.websiteUrl || '');
    setDescription(brand.description || '');
    setIsVerified(brand.isVerified);
    setIsActive(brand.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Brand name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<BrandItem> = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        websiteUrl: websiteUrl.trim() || null,
        description: description.trim() || null,
        isVerified,
        isActive,
      };

      if (editing) {
        await adminMarketplaceApi.updateBrand(editing.id, payload);
        toast.success(`Brand "${name}" updated.`);
      } else {
        await adminMarketplaceApi.createBrand(payload);
        toast.success(`Brand "${name}" created.`);
      }
      setModalOpen(false);
      await loadBrands();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to save brand.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVerify = async (brand: BrandItem) => {
    try {
      await adminMarketplaceApi.updateBrand(brand.id, { isVerified: !brand.isVerified });
      toast.success(`Brand "${brand.name}" ${!brand.isVerified ? 'verified' : 'unverified'}.`);
      await loadBrands();
    } catch {
      toast.error('Failed to update brand verification.');
    }
  };

  const handleDelete = async (brand: BrandItem) => {
    if (!confirm(`Delete brand "${brand.name}"?`)) return;
    try {
      await adminMarketplaceApi.deleteBrand(brand.id);
      toast.success(`Brand "${brand.name}" deleted.`);
      await loadBrands();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to delete brand.'));
    }
  };

  const columns: Column<BrandItem>[] = [
    {
      key: 'name',
      header: 'Brand',
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
            {item.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={item.logoUrl} alt={item.name} className="w-full h-full object-contain" />
            ) : (
              <Award size={14} className="text-indigo-600" />
            )}
          </div>
          <div>
            <p className="font-semibold text-slate-900">{item.name}</p>
            <p className="text-[11px] font-mono text-slate-400">/{item.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'websiteUrl',
      header: 'Website',
      render: (item) =>
        item.websiteUrl ? (
          <a
            href={item.websiteUrl}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-indigo-600 hover:underline inline-flex items-center gap-1"
          >
            <Globe size={12} />
            <span className="truncate max-w-[180px]">{item.websiteUrl}</span>
          </a>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    {
      key: 'productsCount',
      header: 'Products',
      render: (item) => (
        <span className="text-xs font-medium text-slate-700">{item.productsCount ?? 0}</span>
      ),
    },
    {
      key: 'isVerified',
      header: 'Verification',
      render: (item) => (
        <Badge variant={item.isVerified ? 'success' : 'warning'} size="sm" dot>
          {item.isVerified ? 'Verified' : 'Unverified'}
        </Badge>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (item) => (
        <Badge variant={item.isActive ? 'info' : 'default'} size="sm">
          {item.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => void handleToggleVerify(item)}
            className={`p-1.5 rounded cursor-pointer ${
              item.isVerified ? 'text-emerald-600 hover:bg-emerald-50' : 'text-slate-400 hover:text-emerald-600 hover:bg-slate-100'
            }`}
            title={item.isVerified ? 'Unverify brand' : 'Verify brand'}
          >
            <CheckCircle2 size={14} />
          </button>
          <button
            onClick={() => openEdit(item)}
            className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer"
            title="Edit brand"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => void handleDelete(item)}
            className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
            title="Delete brand"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Brand Management"
        description="Maintain official marketplace brands, verification badges, and brand catalogs."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Brands' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadBrands()}
              icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            >
              Refresh
            </Button>
            <Button size="sm" variant="primary" onClick={openCreate} icon={<Plus size={14} />}>
              New Brand
            </Button>
          </div>
        }
      />

      <DataTable<BrandItem>
        columns={columns}
        data={brands}
        loading={loading}
        searchPlaceholder="Search brands by name or slug..."
        searchValue={search}
        onSearchChange={setSearch}
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? `Edit Brand: ${editing.name}` : 'Register Brand'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Brand Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Slug</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono"
                    placeholder="auto-generated"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Website URL</label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-medium text-slate-700">Verified Brand</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-medium text-slate-700">Active</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={submitting}>
                  Save Brand
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminBrandsView;
