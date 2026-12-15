'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  ArrowLeft,
  Save,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import api, { getApiErrorMessage } from '@/lib/api-client';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { formatRoleLabel } from '@/lib/data-normalizers';
import ImageUploadField from '@/components/ui/ImageUploadField';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';

interface ProfileFormState {
  name: string;
  email: string;
  role: string;
  phone_number: string;
  address: string;
  avatar_url: string;
  created_at?: string;
}

export default function MyProfilePage() {
  const { user, isInitialized, openAuthModal, setUser } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<ProfileFormState>({
    name: '',
    email: '',
    role: 'user',
    phone_number: '',
    address: '',
    avatar_url: '',
  });

  const userId = user?.id;

  useEffect(() => {
    if (!isInitialized) return;
    if (!userId) {
      setLoading(false);
      return;
    }

    let active = true;
    api
      .get('/api/users/me')
      .then((res) => {
        if (!active) return;
        const p = res.data.user;
        setForm({
          name: p?.name || '',
          email: p?.email || '',
          role: p?.role || 'user',
          phone_number: p?.phone_number || '',
          address: p?.address || '',
          avatar_url: p?.avatar_url || '',
          created_at: p?.created_at,
        });
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load profile.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isInitialized, userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Full name is required.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await api.put('/api/users/me', {
        name: form.name.trim(),
        phone_number: form.phone_number.trim() || null,
        address: form.address.trim() || null,
        avatar_url: form.avatar_url.trim() || null,
      });

      const updated = res.data.user;
      setForm((prev) => ({
        ...prev,
        name: updated?.name || prev.name,
        phone_number: updated?.phone_number || '',
        address: updated?.address || '',
        avatar_url: updated?.avatar_url || '',
      }));

      setUser({
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        phone_number: updated.phone_number,
        address: updated.address,
        avatar_url: updated.avatar_url,
      });

      toast.success('Profile updated successfully!');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to update profile.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (!isInitialized || loading) {
    return (
      <div className="min-h-[75vh] bg-slate-50 py-10 px-4">
        <div className="max-w-2xl mx-auto space-y-4">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4 shadow-xs">
          <div className="mx-auto h-12 w-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <User size={22} />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Sign in to view your profile</h1>
          <p className="text-xs text-slate-500">
            Update your name, contact details, and profile avatar anytime after signing in.
          </p>
          <Button variant="primary" onClick={openAuthModal}>
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  const initial = (form.name.charAt(0) || form.email.charAt(0) || 'U').toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft size={14} />
            Back to Marketplace
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Header Banner */}
          <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/70 flex items-center gap-4">
            {form.avatar_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={form.avatar_url}
                alt={form.name}
                className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-indigo-600 text-white font-bold text-xl flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                {initial}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-slate-900 truncate">{form.name || 'My Profile'}</h1>
              <p className="text-xs text-slate-500 truncate">{form.email}</p>
              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                <Shield size={10} />
                {formatRoleLabel(form.role)}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <ImageUploadField
              label="Profile Avatar (Optional)"
              value={form.avatar_url}
              onChange={(nextUrl) => setForm((prev) => ({ ...prev, avatar_url: nextUrl }))}
              placeholder="https://example.com/avatar.jpg"
              aspect="avatar"
              helperText="Optional. Add or update your profile photo anytime."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    placeholder="Your full name"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Email Address</label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    disabled
                    value={form.email}
                    className="w-full h-9 pl-9 pr-3 text-xs bg-slate-100 text-slate-500 border border-slate-200 rounded-md cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
              <div className="relative">
                <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  value={form.phone_number}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone_number: e.target.value }))}
                  placeholder="+91 98765 43210"
                  className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Profile Address / Bio Note</label>
              <div className="relative">
                <MapPin size={14} className="absolute left-3 top-3 text-slate-400" />
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder="Optional address summary"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <Button type="submit" variant="primary" size="md" loading={saving} icon={<Save size={14} />}>
                Save Profile
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
