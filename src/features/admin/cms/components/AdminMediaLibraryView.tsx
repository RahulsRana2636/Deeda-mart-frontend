'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Copy, HardDrive, Image as ImageIcon, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ImageUploadField from '@/components/ui/ImageUploadField';
import OptimizedImage from '@/components/ui/OptimizedImage';
import { getApiErrorMessage } from '@/lib/api-client';
import { cmsApi, type MediaAssetItem } from '@/features/cms';

function formatBytes(bytes: number | null): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AdminMediaLibraryView: React.FC = () => {
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [summary, setSummary] = useState({ totalAssets: 0, totalBytes: 0, byEntityType: {}, byProvider: {} as Record<string, number> });
  const [loading, setLoading] = useState(true);
  const [entityType, setEntityType] = useState('all');
  const [search, setSearch] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    imageValue: '',
    folder: 'general',
    altText: '',
    entityType: 'unassigned',
  });
  const [uploading, setUploading] = useState(false);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await cmsApi.listAdminMediaAssets({
        entityType: entityType !== 'all' ? entityType : undefined,
        search: search.trim() || undefined,
        limit: 48,
      });
      setAssets(res.items || []);
      setSummary(res.summary);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load media library.'));
    } finally {
      setLoading(false);
    }
  }, [entityType, search]);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.imageValue.trim()) {
      toast.error('Please select an image file or provide an image URL.');
      return;
    }
    setUploading(true);
    try {
      await cmsApi.uploadMediaAsset({
        ...(uploadForm.imageValue.startsWith('data:')
          ? { imageDataUri: uploadForm.imageValue }
          : { imageUrl: uploadForm.imageValue }),
        folder: uploadForm.folder,
        altText: uploadForm.altText || null,
        entityType: uploadForm.entityType,
      });
      toast.success('Media asset uploaded to Cloudinary and registered in PostgreSQL.');
      setUploadOpen(false);
      setUploadForm({ imageValue: '', folder: 'general', altText: '', entityType: 'unassigned' });
      await loadAssets();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cloudinary Media Library"
        description="Inspect Cloudinary-hosted media references, dimensions, alt text, and entity bindings stored in Supabase PostgreSQL."
        breadcrumbs={[{ label: 'Console', href: '/admin' }, { label: 'Media Library' }]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadAssets()}
              icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            >
              Refresh
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setUploadOpen(true)}
              icon={<Plus size={14} />}
            >
              Upload Asset
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard title="Registered Media Assets" value={summary.totalAssets} icon={ImageIcon} />
        <StatsCard title="Tracked Storage" value={formatBytes(summary.totalBytes)} icon={HardDrive} />
        <StatsCard
          title="Cloudinary CDN Assets"
          value={summary.byProvider?.cloudinary || 0}
          icon={ImageIcon}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by public_id, folder, alt text, or URL..."
            className="w-full h-9 pl-9 pr-3 text-xs border border-slate-300 rounded-lg outline-none focus:border-indigo-600"
          />
        </div>

        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white outline-none"
        >
          <option value="all">All Entity Types</option>
          {['product', 'shop', 'user', 'review', 'return', 'category', 'brand', 'cms_banner', 'cms_page', 'promotion', 'unassigned'].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {assets.length === 0 && !loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
          <ImageIcon size={32} className="mx-auto text-slate-300" />
          <p className="text-sm font-bold text-slate-800">No media assets matched</p>
          <p className="text-xs text-slate-500">Upload a new asset or adjust your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {assets.map((asset) => (
            <div key={asset.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col shadow-2xs">
              <div className="h-40 bg-slate-100 relative overflow-hidden flex items-center justify-center">
                <OptimizedImage
                  src={asset.secureUrl}
                  alt={asset.altText || asset.publicId || 'Media asset'}
                  preset="product_card"
                  className="w-full h-full object-contain p-2"
                />
                <Badge variant="primary" size="sm" className="absolute top-2 left-2">
                  {asset.entityType}
                </Badge>
                <Badge variant={asset.provider === 'cloudinary' ? 'success' : 'neutral'} size="sm" className="absolute top-2 right-2">
                  {asset.provider}
                </Badge>
              </div>
              <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between text-xs">
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 truncate" title={asset.altText || asset.publicId || asset.secureUrl}>
                    {asset.altText || asset.publicId || 'Untitled Asset'}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono truncate">{asset.folder}</p>
                  <p className="text-[11px] text-slate-400">
                    {asset.width && asset.height ? `${asset.width}×${asset.height}` : '—'} · {asset.format?.toUpperCase() || 'IMG'} · {formatBytes(asset.bytes)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(asset.secureUrl);
                      toast.success('CDN URL copied.');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    <Copy size={12} />
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await cmsApi.deleteMediaAsset(asset.id);
                      toast.success('Asset removed from Cloudinary & registry.');
                      void loadAssets();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 size={12} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form onSubmit={handleUpload} className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Upload Media Asset</h3>
              <button type="button" onClick={() => setUploadOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <ImageUploadField
                label="Image File or URL"
                value={uploadForm.imageValue}
                onChange={(v) => setUploadForm((p) => ({ ...p, imageValue: v }))}
                aspect="banner"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Folder</label>
                  <select value={uploadForm.folder} onChange={(e) => setUploadForm((p) => ({ ...p, folder: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white">
                    {['general', 'products', 'shops', 'cms/banners', 'cms/pages', 'categories', 'brands', 'promotions'].map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Entity Type</label>
                  <select value={uploadForm.entityType} onChange={(e) => setUploadForm((p) => ({ ...p, entityType: e.target.value }))} className="w-full h-9 px-3 border border-slate-300 rounded-lg bg-white">
                    {['unassigned', 'product', 'shop', 'category', 'brand', 'cms_banner', 'cms_page', 'promotion'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alt Text</label>
                <input type="text" value={uploadForm.altText} onChange={(e) => setUploadForm((p) => ({ ...p, altText: e.target.value }))} placeholder="Descriptive alt text" className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <Button type="button" variant="outline" size="sm" onClick={() => setUploadOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" loading={uploading}>Upload</Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
