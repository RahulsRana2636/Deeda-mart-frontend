'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Store, MapPin, Tag, User } from 'lucide-react';
import Button from '@/components/ui/Button';
import ImageUploadField from '@/components/ui/ImageUploadField';
import { ShopGalleryManager } from '@/components/ui/ShopGalleryManager';
import type { ShopGalleryImageEntry } from '@/features/cms/types/cms.types';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';

export interface ShopData {
  id: string;
  name: string;
  legal_name?: string;
  gst_registration_type?: 'regular' | 'composition' | 'unregistered';
  gstin?: string;
  pan?: string;
  state?: string;
  state_code?: string;
  registered_address?: string;
  pincode?: string;
  location: string;
  category: string;
  logo_url?: string;
  logo_alt_text?: string;
  banner_url?: string;
  banner_alt_text?: string;
  gallery_images?: ShopGalleryImageEntry[];
  owner_id: string;
  is_active?: boolean;
}

interface UserSummary {
  id: string;
  name: string;
  email: string;
}

interface ShopFormProps {
  initialData?: Partial<ShopData> | null;
  users: UserSummary[];
  onSubmit: (data: Partial<ShopData>) => Promise<void>;
  submitting: boolean;
  error: string | null;
  showOwner?: boolean;
}

export const ShopForm: React.FC<ShopFormProps> = ({
  initialData,
  users,
  onSubmit,
  submitting,
  error,
  showOwner = true,
}) => {
  const [formData, setFormData] = useState<Partial<ShopData>>(
    initialData || { name: '', location: '', category: 'Electronics', banner_url: '', owner_id: '', is_active: true }
  );

  const [categories, setCategories] = useState([
    'Electronics',
    'Fashion',
    'Grocery',
    'Beauty',
    'Home & Garden',
    'Automotive',
  ]);

  useEffect(() => {
    adminMarketplaceApi
      .listPublicCategories()
      .then((cats) => {
        if (Array.isArray(cats) && cats.length > 0) {
          setCategories(cats.map((c) => c.name));
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      is_active: formData.is_active !== undefined ? Boolean(formData.is_active) : true,
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'is_active' ? value === 'true' : value,
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-md flex items-start gap-2.5 text-xs font-medium">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
          Storefront Identification
        </h3>

        {showOwner && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Assigned Shopkeeper / Owner <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                name="owner_id"
                required
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all cursor-pointer"
                value={formData.owner_id || ''}
                onChange={handleChange}
              >
                <option value="">Select merchant account...</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Store Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Store size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                name="name"
                required
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                placeholder="e.g. Metro Tech Solutions"
                value={formData.name || ''}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Vertical Category <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Tag size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                name="category"
                required
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all cursor-pointer"
                value={formData.category || 'Electronics'}
                onChange={handleChange}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Operating Location / City <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                name="location"
                required
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                placeholder="e.g. Mumbai, Maharashtra"
                value={formData.location || ''}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Storefront Status <span className="text-rose-500">*</span>
            </label>
            <select
              name="is_active"
              required
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all cursor-pointer font-medium text-slate-800"
              value={formData.is_active !== false ? 'true' : 'false'}
              onChange={handleChange}
            >
              <option value="true">Active (Open for Business)</option>
              <option value="false">Closed / Inactive (Temporarily Closed)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="space-y-2">
            <ImageUploadField
              label="Shop Logo"
              value={formData.logo_url || ''}
              onChange={(nextUrl) => setFormData((prev) => ({ ...prev, logo_url: nextUrl }))}
              placeholder="https://example.com/shop-logo.png"
              aspect="avatar"
              helperText="Square storefront avatar/logo (JPEG, PNG, WebP, max 5 MB)."
            />
            <input
              type="text"
              value={formData.logo_alt_text || ''}
              onChange={(e) => setFormData((prev) => ({ ...prev, logo_alt_text: e.target.value }))}
              placeholder="Logo alt text (optional)"
              className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-md outline-none focus:border-indigo-600"
            />
          </div>

          <div className="space-y-2">
            <ImageUploadField
              label="Shop Banner"
              value={formData.banner_url || ''}
              onChange={(nextUrl) => setFormData((prev) => ({ ...prev, banner_url: nextUrl }))}
              placeholder="https://images.unsplash.com/..."
              aspect="banner"
              helperText="Wide storefront cover banner (JPEG, PNG, WebP, max 5 MB)."
            />
            <input
              type="text"
              value={formData.banner_alt_text || ''}
              onChange={(e) => setFormData((prev) => ({ ...prev, banner_alt_text: e.target.value }))}
              placeholder="Banner alt text (optional)"
              className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-md outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        <div className="pt-2">
          <ShopGalleryManager
            images={Array.isArray(formData.gallery_images) ? formData.gallery_images : []}
            onChange={(nextGallery) =>
              setFormData((prev) => ({ ...prev, gallery_images: nextGallery }))
            }
          />
        </div>
      </div>

      {/* GST & Legal Billing Profile */}
      <div className="space-y-4 pt-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
          Indian GST &amp; Legal Invoicing Profile
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              GST Registration Type
            </label>
            <select
              name="gst_registration_type"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none cursor-pointer"
              value={formData.gst_registration_type || 'unregistered'}
              onChange={handleChange}
            >
              <option value="unregistered">Unregistered (Retail Invoice)</option>
              <option value="regular">Regular GSTIN (Tax Invoice)</option>
              <option value="composition">Composition Scheme (Bill of Supply)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              GSTIN (15 characters)
            </label>
            <input
              type="text"
              name="gstin"
              maxLength={15}
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md font-mono uppercase focus:border-indigo-600 outline-none"
              placeholder="e.g. 03AABCU9603R1ZM"
              value={formData.gstin || ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, gstin: e.target.value.toUpperCase() }))
              }
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              PAN (10 characters)
            </label>
            <input
              type="text"
              name="pan"
              maxLength={10}
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md font-mono uppercase focus:border-indigo-600 outline-none"
              placeholder="e.g. AABCU9603R"
              value={formData.pan || ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, pan: e.target.value.toUpperCase() }))
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Legal Entity Name
            </label>
            <input
              type="text"
              name="legal_name"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
              placeholder="Registered business name"
              value={formData.legal_name || ''}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Registered State
            </label>
            <input
              type="text"
              name="state"
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
              placeholder="e.g. Punjab, Maharashtra, Delhi"
              value={formData.state || ''}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              PIN Code
            </label>
            <input
              type="text"
              name="pincode"
              maxLength={10}
              className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
              placeholder="e.g. 140301"
              value={formData.pincode || ''}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            Registered Business Address
          </label>
          <input
            type="text"
            name="registered_address"
            className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 outline-none"
            placeholder="Full registered address for tax invoices"
            value={formData.registered_address || ''}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <Button type="submit" variant="primary" size="md" loading={submitting}>
          {formData.id ? 'Save Storefront' : 'Register Storefront'}
        </Button>
      </div>
    </form>
  );
};

export default ShopForm;
