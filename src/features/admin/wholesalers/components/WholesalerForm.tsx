'use client';

import React, { useState } from 'react';
import { AlertCircle, Building2, MapPin, Tag, FileText, User } from 'lucide-react';
import Button from '@/components/ui/Button';
import ImageUploadField from '@/components/ui/ImageUploadField';

interface WholesalerData {
  id: string;
  business_name: string;
  location: string;
  category: string;
  gst_number?: string;
  banner_url?: string;
  owner_id: string;
}

interface UserSummary {
  id: string;
  name: string;
  email: string;
}

interface WholesalerFormProps {
  initialData?: Partial<WholesalerData> | null;
  users: UserSummary[];
  onSubmit: (data: Partial<WholesalerData>) => Promise<void>;
  submitting: boolean;
  error: string | null;
}

export const WholesalerForm: React.FC<WholesalerFormProps> = ({
  initialData,
  users,
  onSubmit,
  submitting,
  error,
}) => {
  const [formData, setFormData] = useState<Partial<WholesalerData>>(
    initialData || { business_name: '', location: '', category: '', gst_number: '', banner_url: '', owner_id: '' }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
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

      {/* Partner Identification */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
          Wholesale Business Entity
        </h3>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            Authorized Partner (Owner Account) <span className="text-rose-500">*</span>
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
              <option value="">Select linked account...</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            Registered Business Name <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Building2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              name="business_name"
              required
              className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
              placeholder="e.g. Apex Global Logistics & Wholesale Pvt Ltd"
              value={formData.business_name || ''}
              onChange={handleChange}
            />
          </div>
        </div>
      </div>

      {/* Operations & Hub */}
      <div className="space-y-4 pt-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
          Logistics & Tax Credentials
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Distribution Hub / Location <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                name="location"
                required
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                placeholder="e.g. New Delhi, India"
                value={formData.location || ''}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Vertical Focus / Category <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Tag size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                name="category"
                required
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                placeholder="e.g. Consumer Electronics & Components"
                value={formData.category || ''}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              GST / Business Tax ID
            </label>
            <div className="relative">
              <FileText size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                name="gst_number"
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all font-mono"
                placeholder="27AAACG0000A1Z5"
                value={formData.gst_number || ''}
                onChange={handleChange}
              />
            </div>
          </div>

          <ImageUploadField
            label="Banner / Depot Image"
            value={formData.banner_url || ''}
            onChange={(nextUrl) => setFormData((prev) => ({ ...prev, banner_url: nextUrl }))}
            placeholder="https://images.unsplash.com/..."
            aspect="banner"
            helperText="Recommended: wide partner banner or depot photo (JPEG, PNG, or WebP, max 5 MB)."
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
          {formData.id ? 'Save Partner Details' : 'Onboard Wholesaler'}
        </Button>
      </div>
    </form>
  );
};

export default WholesalerForm;
