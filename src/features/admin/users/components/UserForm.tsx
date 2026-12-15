'use client';

import React, { useState } from 'react';
import { AlertCircle, User, Mail, Phone, Lock, Shield } from 'lucide-react';
import Button from '@/components/ui/Button';
import ImageUploadField from '@/components/ui/ImageUploadField';

interface UserData {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone_number?: string;
  avatar_url?: string | null;
  confirmPassword?: string;
  role: 'admin' | 'shopkeeper' | 'wholesaler' | 'user';
}

interface UserFormProps {
  initialData?: Partial<UserData> | null;
  onSubmit: (data: Partial<UserData>) => Promise<void>;
  submitting: boolean;
  error: string | null;
}

export const UserForm: React.FC<UserFormProps> = ({
  initialData,
  onSubmit,
  submitting,
  error,
}) => {
  const [formData, setFormData] = useState<Partial<UserData>>(
    initialData || { name: '', email: '', phone_number: '', role: 'user', password: '', confirmPassword: '' }
  );

  const roles = [
    { value: 'user', label: 'User (Customer)' },
    { value: 'shopkeeper', label: 'Shopkeeper (Merchant)' },
    { value: 'wholesaler', label: 'Wholesaler (Supplier)' },
    { value: 'admin', label: 'Admin (Platform Governance)' },
  ];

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

      {/* Account Info */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
          User Profile & Role
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                name="name"
                required
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                placeholder="e.g. Johnathan Miller"
                value={formData.name || ''}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                name="email"
                required
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                placeholder="john@example.com"
                value={formData.email || ''}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Phone Number
            </label>
            <div className="relative">
              <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                name="phone_number"
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                placeholder="+91 98765 43210"
                value={formData.phone_number || ''}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              System RBAC Role <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Shield size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                name="role"
                required
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all cursor-pointer"
                value={formData.role || 'user'}
                onChange={handleChange}
              >
                {roles.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="pt-2">
          <ImageUploadField
            label="Profile Avatar (Optional)"
            value={formData.avatar_url || ''}
            onChange={(nextUrl) => setFormData((prev) => ({ ...prev, avatar_url: nextUrl }))}
            placeholder="https://example.com/avatar.jpg"
            aspect="avatar"
            helperText="Optional. Users can also upload or change their avatar later from My Profile."
          />
        </div>
      </div>

      {/* Password section if creating new user */}
      {!formData.id && (
        <div className="space-y-4 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-200">
            Security & Authentication
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  name="password"
                  required={!formData.id}
                  minLength={6}
                  className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                  placeholder="••••••••"
                  value={formData.password || ''}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Confirm Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  name="confirmPassword"
                  required={!formData.id}
                  minLength={6}
                  className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                  placeholder="••••••••"
                  value={formData.confirmPassword || ''}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <Button type="submit" variant="primary" size="md" loading={submitting}>
          {formData.id ? 'Save Changes' : 'Create User Account'}
        </Button>
      </div>
    </form>
  );
};

export default UserForm;
