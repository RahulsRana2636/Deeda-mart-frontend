'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Tags, Plus, Pencil, Trash2, RefreshCw, X } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ImageUploadField from '@/components/ui/ImageUploadField';
import { getApiErrorMessage } from '@/lib/api-client';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type { CategoryItem } from '@/features/admin/types/adminMarketplace.types';

export const AdminCategoriesView: React.FC = () => {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [parentId, setParentId] = useState('');
  const [defaultCommPct, setDefaultCommPct] = useState('');
  const [defaultGstRate, setDefaultGstRate] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminMarketplaceApi.listAdminCategories({
        search: search.trim() || undefined,
      });
      setCategories(list);
    } catch {
      toast.error('Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setImageUrl('');
    setParentId('');
    setDefaultCommPct('');
    setDefaultGstRate('');
    setSortOrder(String(categories.length + 1));
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setImageUrl(cat.imageUrl || '');
    setParentId(cat.parentId || '');
    setDefaultCommPct(
      cat.defaultCommissionRateBps !== null && cat.defaultCommissionRateBps !== undefined
        ? String(cat.defaultCommissionRateBps / 100)
        : '',
    );
    setDefaultGstRate(
      cat.defaultGstRate !== null && cat.defaultGstRate !== undefined
        ? String(cat.defaultGstRate)
        : '',
    );
    setSortOrder(String(cat.sortOrder ?? 0));
    setIsActive(cat.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Category name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<CategoryItem> = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
        parentId: parentId || null,
        defaultCommissionRateBps:
          defaultCommPct.trim() !== '' ? Math.round(Number(defaultCommPct) * 100) : null,
        defaultGstRate: defaultGstRate.trim() !== '' ? Number(defaultGstRate) : null,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      };

      if (editing) {
        await adminMarketplaceApi.updateCategory(editing.id, payload);
        toast.success(`Category "${name}" updated.`);
      } else {
        await adminMarketplaceApi.createCategory(payload);
        toast.success(`Category "${name}" created.`);
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to save category.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await adminMarketplaceApi.deleteCategory(cat.id);
      toast.success(`Category "${cat.name}" deleted.`);
      await loadCategories();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Cannot delete category while products reference it.'));
    }
  };

  const columns: Column<CategoryItem>[] = [
    {
      key: 'name',
      header: 'Category',
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
            <Tags size={14} />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{item.name}</p>
            <p className="text-[11px] font-mono text-slate-400">/{item.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'parentName',
      header: 'Parent',
      render: (item) => (
        <span className="text-xs text-slate-600">{item.parentName || 'Top-Level'}</span>
      ),
    },
    {
      key: 'defaults',
      header: 'Commission / GST Defaults',
      render: (item) => (
        <div className="text-xs text-slate-600">
          <span>
            Comm:{' '}
            {item.defaultCommissionRateBps !== null
              ? `${(item.defaultCommissionRateBps / 100).toFixed(2)}%`
              : 'Global'}
          </span>
          <span className="mx-1.5">·</span>
          <span>GST: {item.defaultGstRate !== null ? `${item.defaultGstRate}%` : 'Product'}</span>
        </div>
      ),
    },
    {
      key: 'counts',
      header: 'Usage',
      render: (item) => (
        <span className="text-xs text-slate-600">
          {item.productsCount ?? 0} products · {item.shopsCount ?? 0} shops
        </span>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (item) => (
        <Badge variant={item.isActive ? 'success' : 'default'} size="sm" dot>
          {item.isActive ? 'Active' : 'Hidden'}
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
            onClick={() => openEdit(item)}
            className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer"
            title="Edit category"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => void handleDelete(item)}
            className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
            title="Delete category"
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
        title="Category Management"
        description="Configure marketplace taxonomy, parent-child hierarchy, default GST slabs, and category commission rates."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Categories' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadCategories()}
              icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            >
              Refresh
            </Button>
            <Button size="sm" variant="primary" onClick={openCreate} icon={<Plus size={14} />}>
              New Category
            </Button>
          </div>
        }
      />

      <DataTable<CategoryItem>
        columns={columns}
        data={categories}
        loading={loading}
        searchPlaceholder="Search categories by name or slug..."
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
                {editing ? `Edit Category: ${editing.name}` : 'Create Category'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Slug (auto if blank)</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono"
                    placeholder="electronics"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Parent Category</label>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">None (Top-Level Category)</option>
                  {categories
                    .filter((c) => !editing || c.id !== editing.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Default Commission (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={defaultCommPct}
                    onChange={(e) => setDefaultCommPct(e.target.value)}
                    placeholder="Inherit global"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Default GST (%)</label>
                  <select
                    value={defaultGstRate}
                    onChange={(e) => setDefaultGstRate(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Not set</option>
                    {[0, 0.25, 3, 5, 12, 18, 28].map((r) => (
                      <option key={r} value={String(r)}>
                        {r}%
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Sort Order</label>
                  <input
                    type="number"
                    min="0"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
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

              <ImageUploadField
                label="Category Cover Image"
                value={imageUrl}
                onChange={setImageUrl}
                aspect="banner"
                helperText="Displayed in Featured Categories and discovery cards."
              />

              <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span className="font-medium text-slate-700">Active & visible in marketplace</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={submitting}>
                  Save Category
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminCategoriesView;
