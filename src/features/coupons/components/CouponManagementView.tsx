'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  TicketPercent,
  Plus,
  CheckCircle2,
  Clock,
  BarChart3,
  Power,
  Pencil,
  Trash2,
  Eye,
  X,
  Wand2,
  Store,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import { DataTable, type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import api from '@/lib/api-client';
import { useShopkeeperShopStore } from '@/features/shopkeeper/shops/store/useShopkeeperShopStore';
import { couponApi } from '../services/couponApi';
import type {
  Coupon,
  CouponDetailsResult,
  CouponDiscountType,
  CouponListSummary,
  CouponScope,
  CouponStatusFilter,
  CreateCouponPayload,
} from '../types/coupon.types';

interface CouponManagementViewProps {
  mode: 'admin' | 'shopkeeper';
}

interface ShopOption {
  id: string;
  name: string;
}

interface FormState {
  code: string;
  title: string;
  description: string;
  scope: CouponScope;
  shopId: string;
  discountType: CouponDiscountType;
  discountValue: string;
  minOrderValue: string;
  maxDiscountAmount: string;
  startsAt: string;
  expiresAt: string;
  usageLimitTotal: string;
  usageLimitPerUser: string;
  firstOrderOnly: boolean;
  isUserSpecific: boolean;
  allowedEmailsText: string;
  isActive: boolean;
  isPublic: boolean;
}

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function getDefaultFormState(mode: 'admin' | 'shopkeeper', defaultShopId = ''): FormState {
  return {
    code: '',
    title: '',
    description: '',
    scope: mode === 'shopkeeper' ? 'shop' : 'platform',
    shopId: defaultShopId,
    discountType: 'percentage',
    discountValue: '10',
    minOrderValue: '0',
    maxDiscountAmount: '500',
    startsAt: toDatetimeLocalValue(new Date().toISOString()),
    expiresAt: '',
    usageLimitTotal: '',
    usageLimitPerUser: '1',
    firstOrderOnly: false,
    isUserSpecific: false,
    allowedEmailsText: '',
    isActive: true,
    isPublic: true,
  };
}

function generatePromoCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DEEDA${suffix}`;
}

function getCouponLifecycleBadge(coupon: Coupon) {
  const now = Date.now();
  const startsMs = Date.parse(coupon.startsAt);
  const expMs = coupon.expiresAt ? Date.parse(coupon.expiresAt) : null;

  if (!coupon.isActive) {
    return <Badge variant="neutral" size="sm">Inactive</Badge>;
  }
  if (expMs !== null && expMs < now) {
    return <Badge variant="danger" size="sm">Expired</Badge>;
  }
  if (startsMs > now) {
    return <Badge variant="warning" size="sm">Scheduled</Badge>;
  }
  if (coupon.usageLimitTotal !== null && coupon.usageCount >= coupon.usageLimitTotal) {
    return <Badge variant="warning" size="sm">Exhausted</Badge>;
  }
  return <Badge variant="success" size="sm">Active</Badge>;
}

export const CouponManagementView: React.FC<CouponManagementViewProps> = ({ mode }) => {
  const { shops: shopkeeperShops, fetchShopkeeperShops } = useShopkeeperShopStore();
  const [adminShops, setAdminShops] = useState<ShopOption[]>([]);

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [summary, setSummary] = useState<CouponListSummary>({
    totalCoupons: 0,
    activeCoupons: 0,
    totalRedemptions: 0,
    expiredCoupons: 0,
  });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CouponStatusFilter>('all');
  const [scopeFilter, setScopeFilter] = useState<CouponScope | 'all'>('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [form, setForm] = useState<FormState>(() => getDefaultFormState(mode));
  const [submitting, setSubmitting] = useState(false);

  const [detailsTarget, setDetailsTarget] = useState<CouponDetailsResult | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const availableShops: ShopOption[] =
    mode === 'shopkeeper'
      ? shopkeeperShops.map((s) => ({ id: s.id, name: s.name }))
      : adminShops;

  useEffect(() => {
    if (mode === 'shopkeeper') {
      void fetchShopkeeperShops();
    } else {
      api
        .get('/api/shops/all-shops')
        .then((res) => {
          const rows = (res.data?.data || res.data?.shops || []) as Array<{ id: string; name: string }>;
          if (Array.isArray(rows)) {
            setAdminShops(rows.map((s) => ({ id: s.id, name: s.name })));
          }
        })
        .catch(() => {});
    }
  }, [mode, fetchShopkeeperShops]);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await couponApi.listCoupons({
        scope: mode === 'shopkeeper' ? 'shop' : scopeFilter,
        status: statusFilter,
        search: search.trim() || undefined,
        page,
        limit: 15,
      });
      setCoupons(res.coupons);
      setSummary(res.summary);
      setTotalPages(res.pagination.totalPages);
      setTotalItems(res.pagination.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load coupons.');
    } finally {
      setLoading(false);
    }
  }, [mode, scopeFilter, statusFilter, search, page]);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  const openCreateModal = () => {
    setEditingCoupon(null);
    const defaultShop = availableShops[0]?.id || '';
    setForm(getDefaultFormState(mode, defaultShop));
    setIsFormOpen(true);
  };

  const openEditModal = async (coupon: Coupon) => {
    setEditingCoupon(coupon);
    let detailed = coupon;
    if (coupon.isUserSpecific && !coupon.allowedUsers) {
      try {
        const res = await couponApi.getCouponById(coupon.id);
        detailed = res.coupon;
      } catch {
        // Fallback to list row
      }
    }

    setForm({
      code: detailed.code,
      title: detailed.title,
      description: detailed.description || '',
      scope: detailed.scope,
      shopId: detailed.shopId || '',
      discountType: detailed.discountType,
      discountValue: String(detailed.discountValue),
      minOrderValue: String(detailed.minOrderValue),
      maxDiscountAmount:
        detailed.maxDiscountAmount !== null ? String(detailed.maxDiscountAmount) : '',
      startsAt: toDatetimeLocalValue(detailed.startsAt),
      expiresAt: toDatetimeLocalValue(detailed.expiresAt),
      usageLimitTotal:
        detailed.usageLimitTotal !== null ? String(detailed.usageLimitTotal) : '',
      usageLimitPerUser:
        detailed.usageLimitPerUser !== null ? String(detailed.usageLimitPerUser) : '',
      firstOrderOnly: detailed.firstOrderOnly,
      isUserSpecific: detailed.isUserSpecific,
      allowedEmailsText: (detailed.allowedUsers || [])
        .map((u) => u.email || u.userId)
        .join(', '),
      isActive: detailed.isActive,
      isPublic: detailed.isPublic,
    });
    setIsFormOpen(true);
  };

  const openDetails = async (couponId: string) => {
    setDetailsLoading(true);
    try {
      const res = await couponApi.getCouponById(couponId);
      setDetailsTarget(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load coupon details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const rawTokens = form.allowedEmailsText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const allowedUserIds = rawTokens.filter((t) => uuidRegex.test(t));
    const allowedUserEmails = rawTokens
      .filter((t) => !uuidRegex.test(t))
      .map((t) => t.toLowerCase());

    setSubmitting(true);
    try {
      const startsAtIso = form.startsAt ? new Date(form.startsAt).toISOString() : undefined;
      const expiresAtIso = form.expiresAt ? new Date(form.expiresAt).toISOString() : null;

      if (editingCoupon) {
        await couponApi.updateCoupon(editingCoupon.id, {
          title: form.title.trim(),
          description: form.description.trim() || null,
          discountType: form.discountType,
          discountValue: Number(form.discountValue),
          minOrderValue: Number(form.minOrderValue || 0),
          maxDiscountAmount:
            form.discountType === 'percentage' && form.maxDiscountAmount.trim() !== ''
              ? Number(form.maxDiscountAmount)
              : null,
          startsAt: startsAtIso,
          expiresAt: expiresAtIso,
          usageLimitTotal:
            form.usageLimitTotal.trim() !== '' ? Number(form.usageLimitTotal) : null,
          usageLimitPerUser:
            form.usageLimitPerUser.trim() !== '' ? Number(form.usageLimitPerUser) : null,
          firstOrderOnly: form.firstOrderOnly,
          isUserSpecific: form.isUserSpecific,
          ...(form.isUserSpecific ? { allowedUserIds, allowedUserEmails } : {}),
          isActive: form.isActive,
          isPublic: form.isPublic,
        });
        toast.success(`Coupon ${editingCoupon.code} updated.`);
      } else {
        const payload: CreateCouponPayload = {
          code: form.code.trim().toUpperCase(),
          title: form.title.trim(),
          description: form.description.trim() || null,
          scope: mode === 'shopkeeper' ? 'shop' : form.scope,
          shopId:
            (mode === 'shopkeeper' || form.scope === 'shop') ? form.shopId : null,
          discountType: form.discountType,
          discountValue: Number(form.discountValue),
          minOrderValue: Number(form.minOrderValue || 0),
          maxDiscountAmount:
            form.discountType === 'percentage' && form.maxDiscountAmount.trim() !== ''
              ? Number(form.maxDiscountAmount)
              : null,
          startsAt: startsAtIso,
          expiresAt: expiresAtIso,
          usageLimitTotal:
            form.usageLimitTotal.trim() !== '' ? Number(form.usageLimitTotal) : null,
          usageLimitPerUser:
            form.usageLimitPerUser.trim() !== '' ? Number(form.usageLimitPerUser) : null,
          firstOrderOnly: form.firstOrderOnly,
          isUserSpecific: form.isUserSpecific,
          ...(form.isUserSpecific ? { allowedUserIds, allowedUserEmails } : {}),
          isActive: form.isActive,
          isPublic: form.isPublic,
        };
        const created = await couponApi.createCoupon(payload);
        toast.success(`Coupon ${created.code} created.`);
      }

      setIsFormOpen(false);
      await loadCoupons();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save coupon.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (coupon: Coupon) => {
    setBusyId(coupon.id);
    try {
      await couponApi.toggleCouponStatus(coupon.id, !coupon.isActive);
      toast.success(
        `Coupon ${coupon.code} ${coupon.isActive ? 'deactivated' : 'activated'}.`,
      );
      await loadCoupons();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to toggle coupon status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"? This cannot be undone.`)) {
      return;
    }
    setBusyId(coupon.id);
    try {
      await couponApi.deleteCoupon(coupon.id);
      toast.success(`Coupon ${coupon.code} deleted.`);
      await loadCoupons();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete coupon.');
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<Coupon>[] = [
    {
      key: 'code',
      header: 'Code & Offer',
      render: (c) => (
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
              {c.code}
            </span>
            <span className="text-xs font-bold text-slate-900">
              {c.discountType === 'fixed'
                ? `₹${c.discountValue.toLocaleString('en-IN')} OFF`
                : `${c.discountValue}% OFF${
                    c.maxDiscountAmount ? ` (max ₹${c.maxDiscountAmount.toLocaleString('en-IN')})` : ''
                  }`}
            </span>
          </div>
          <p className="text-xs text-slate-600 font-medium">{c.title}</p>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope & Rules',
      render: (c) => (
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            {c.scope === 'platform' ? (
              <Badge variant="info" size="sm">
                <Sparkles size={10} className="mr-1" /> Platform-Wide
              </Badge>
            ) : (
              <Badge variant="warning" size="sm">
                <Store size={10} className="mr-1" /> {c.shopName || 'Shop Coupon'}
              </Badge>
            )}
            {c.firstOrderOnly && (
              <Badge variant="neutral" size="sm">First Order</Badge>
            )}
            {c.isUserSpecific && (
              <Badge variant="neutral" size="sm">
                <UserCheck size={10} className="mr-1" /> User-Specific
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Min Order: {c.minOrderValue > 0 ? `₹${c.minOrderValue.toLocaleString('en-IN')}` : 'None'}
            {!c.isPublic ? ' · Private Code' : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'usage',
      header: 'Usage & Validity',
      render: (c) => (
        <div className="text-xs space-y-1">
          <p className="font-semibold text-slate-800">
            {c.usageCount}
            {c.usageLimitTotal !== null ? ` / ${c.usageLimitTotal}` : ' / ∞'} used
          </p>
          <p className="text-[11px] text-slate-500">
            Per user: {c.usageLimitPerUser !== null ? `${c.usageLimitPerUser}×` : 'Unlimited'}
          </p>
          <p className="text-[11px] text-slate-500">
            {c.expiresAt
              ? `Exp: ${new Date(c.expiresAt).toLocaleDateString('en-IN')}`
              : 'No expiry'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => getCouponLifecycleBadge(c),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void openDetails(c.id)}
            className="p-1.5 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
            title="View redemptions & details"
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            onClick={() => void openEditModal(c)}
            className="p-1.5 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
            title="Edit coupon"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            disabled={busyId === c.id}
            onClick={() => void handleToggleStatus(c)}
            className={`p-1.5 rounded-md cursor-pointer ${
              c.isActive
                ? 'text-emerald-600 hover:bg-emerald-50'
                : 'text-slate-400 hover:bg-slate-100'
            }`}
            title={c.isActive ? 'Deactivate coupon' : 'Activate coupon'}
          >
            <Power size={15} />
          </button>
          {c.usageCount === 0 && (
            <button
              type="button"
              disabled={busyId === c.id}
              onClick={() => void handleDelete(c)}
              className="p-1.5 rounded-md text-rose-500 hover:bg-rose-50 cursor-pointer"
              title="Delete unused coupon"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discounts & Coupons"
        description={
          mode === 'admin'
            ? 'Create and manage platform-wide promotional codes, targeted user rewards, and shop coupons.'
            : 'Create and manage promotional coupon codes for your shops.'
        }
        breadcrumbs={[
          { label: mode === 'admin' ? 'Admin' : 'Shopkeeper', href: mode === 'admin' ? '/admin' : '/shopkeeper' },
          { label: 'Discounts & Coupons' },
        ]}
        actions={
          <Button
            variant="primary"
            size="md"
            icon={<Plus size={16} />}
            onClick={openCreateModal}
          >
            Create Coupon
          </Button>
        }
      />

      {/* Metrics Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Coupons"
          value={summary.totalCoupons}
          icon={TicketPercent}
        />
        <StatsCard
          title="Active Offers"
          value={summary.activeCoupons}
          icon={CheckCircle2}
        />
        <StatsCard
          title="Total Redemptions"
          value={summary.totalRedemptions}
          icon={BarChart3}
        />
        <StatsCard
          title="Expired"
          value={summary.expiredCoupons}
          icon={Clock}
        />
      </div>

      {/* Coupons DataTable */}
      <DataTable
        columns={columns}
        data={coupons}
        loading={loading}
        searchPlaceholder="Search by coupon code or title..."
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        filters={
          <div className="flex items-center gap-2 flex-wrap">
            {mode === 'admin' && (
              <select
                value={scopeFilter}
                onChange={(e) => {
                  setScopeFilter(e.target.value as CouponScope | 'all');
                  setPage(1);
                }}
                className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700"
              >
                <option value="all">All Scopes</option>
                <option value="platform">Platform-Wide</option>
                <option value="shop">Shop-Specific</option>
              </select>
            )}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as CouponStatusFilter);
                setPage(1);
              }}
              className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="scheduled">Scheduled</option>
              <option value="inactive">Inactive</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        }
        pagination={{
          currentPage: page,
          totalPages,
          totalItems,
          limit: 15,
          onPageChange: setPage,
        }}
        emptyState={
          <EmptyState
            icon={TicketPercent}
            title="No coupons found"
            description="Create your first promotional coupon to boost marketplace orders and repeat purchases."
            actionLabel="Create Coupon"
            onAction={openCreateModal}
          />
        }
      />

      {/* Create / Edit Coupon Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-base font-bold text-slate-900">
                {editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create New Coupon'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">
                    Coupon Code *
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingCoupon)}
                      value={form.code}
                      onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                      placeholder="e.g. WELCOME20"
                      className="flex-1 h-9 px-3 rounded-lg border border-slate-300 font-mono uppercase disabled:bg-slate-100"
                    />
                    {!editingCoupon && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        icon={<Wand2 size={13} />}
                        onClick={() => setForm((f) => ({ ...f, code: generatePromoCode() }))}
                      >
                        Auto
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">
                    Display Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. Flat 20% Off First Order"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Optional terms shown to customers in the offers list..."
                  className="w-full p-2.5 rounded-lg border border-slate-300"
                />
              </div>

              {/* Scope & Shop */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Coupon Scope</label>
                  <select
                    disabled={mode === 'shopkeeper' || Boolean(editingCoupon)}
                    value={form.scope}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, scope: e.target.value as CouponScope }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                  >
                    {mode === 'admin' && <option value="platform">Platform-Wide (Platform Subsidized)</option>}
                    <option value="shop">Shop-Specific (Seller Funded)</option>
                  </select>
                </div>

                {(mode === 'shopkeeper' || form.scope === 'shop') && (
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 block">Target Shop *</label>
                    <select
                      required
                      disabled={Boolean(editingCoupon)}
                      value={form.shopId}
                      onChange={(e) => setForm((f) => ({ ...f, shopId: e.target.value }))}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                    >
                      <option value="">Select a shop...</option>
                      {availableShops.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Discount Value & Caps */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Discount Type</label>
                  <select
                    value={form.discountType}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        discountType: e.target.value as CouponDiscountType,
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">
                    {form.discountType === 'percentage' ? 'Discount % *' : 'Discount (₹) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={form.discountType === 'percentage' ? '100' : undefined}
                    step="any"
                    value={form.discountValue}
                    onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Min Order (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.minOrderValue}
                    onChange={(e) => setForm((f) => ({ ...f, minOrderValue: e.target.value }))}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Max Discount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    disabled={form.discountType === 'fixed'}
                    value={form.discountType === 'fixed' ? '' : form.maxDiscountAmount}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, maxDiscountAmount: e.target.value }))
                    }
                    placeholder={form.discountType === 'fixed' ? 'N/A' : 'No cap'}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 disabled:bg-slate-100"
                  />
                </div>
              </div>

              {/* Validity Dates & Usage Limits */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">Starts At</label>
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">
                    Expires At (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.expiresAt}
                    onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">
                    Total Usage Limit (optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.usageLimitTotal}
                    onChange={(e) => setForm((f) => ({ ...f, usageLimitTotal: e.target.value }))}
                    placeholder="Unlimited"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 block">
                    Per-User Usage Limit (optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.usageLimitPerUser}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, usageLimitPerUser: e.target.value }))
                    }
                    placeholder="Unlimited"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              {/* Targeting Flags */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.firstOrderOnly}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, firstOrderOnly: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-medium text-slate-800">First-order customers only</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isUserSpecific}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isUserSpecific: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-medium text-slate-800">User-specific allowlist</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPublic}
                    onChange={(e) => setForm((f) => ({ ...f, isPublic: e.target.checked }))}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-medium text-slate-800">
                    Show in customer &ldquo;Available Offers&rdquo;
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-medium text-slate-800">Coupon is active</span>
                </label>
              </div>

              {form.isUserSpecific && (
                <div className="space-y-1 p-3 rounded-xl bg-sky-50/70 border border-sky-200">
                  <label className="font-semibold text-sky-900 flex items-center gap-1.5">
                    <Users size={14} />
                    <span>Allowed Customer Emails or User IDs (comma or newline separated) *</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.allowedEmailsText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, allowedEmailsText: e.target.value }))
                    }
                    placeholder="alice@example.com, bob@example.com"
                    className="w-full p-2.5 rounded-lg border border-sky-200 bg-white font-mono text-xs"
                  />
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFormOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={submitting}>
                  {editingCoupon ? 'Save Changes' : 'Create Coupon'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Coupon Details & Redemptions Modal */}
      {(detailsTarget || detailsLoading) && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-base font-bold text-slate-900">
                {detailsTarget
                  ? `Coupon Analytics: ${detailsTarget.coupon.code}`
                  : 'Loading coupon details...'}
              </h2>
              <button
                type="button"
                onClick={() => setDetailsTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {detailsLoading || !detailsTarget ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Loading redemption ledger...
              </div>
            ) : (
              <div className="p-6 space-y-5 text-xs">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Redemptions</span>
                    <span className="text-lg font-bold text-slate-900">
                      {detailsTarget.coupon.usageCount}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Total Discount Given</span>
                    <span className="text-lg font-bold text-emerald-700">
                      ₹{detailsTarget.totalDiscountGiven.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Funding</span>
                    <span className="text-sm font-bold text-slate-900 capitalize">
                      {detailsTarget.coupon.fundedBy}
                    </span>
                  </div>
                </div>

                {detailsTarget.coupon.isUserSpecific &&
                  detailsTarget.coupon.allowedUsers &&
                  detailsTarget.coupon.allowedUsers.length > 0 && (
                    <div className="space-y-1.5">
                      <h3 className="font-bold text-slate-800">
                        Allowed Users ({detailsTarget.coupon.allowedUsers.length})
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {detailsTarget.coupon.allowedUsers.map((u) => (
                          <span
                            key={u.userId}
                            className="px-2 py-1 rounded bg-sky-50 border border-sky-200 text-sky-900 text-[11px]"
                          >
                            {u.name ? `${u.name} (${u.email})` : u.email || u.userId}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                <div className="space-y-2">
                  <h3 className="font-bold text-slate-800">Recent Redemptions</h3>
                  {detailsTarget.recentRedemptions.length === 0 ? (
                    <p className="text-slate-400 italic">No redemptions recorded yet.</p>
                  ) : (
                    <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                      {detailsTarget.recentRedemptions.map((r) => (
                        <div
                          key={r.id}
                          className="p-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              #{r.orderNumber || r.orderId.slice(0, 8)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {r.userName || r.userEmail || r.userId} ·{' '}
                              {new Date(r.createdAt).toLocaleString('en-IN')}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-emerald-700">
                              -₹{r.discountAmount.toLocaleString('en-IN')}
                            </p>
                            <Badge
                              variant={
                                r.status === 'redeemed'
                                  ? 'success'
                                  : r.status === 'reserved'
                                    ? 'warning'
                                    : 'neutral'
                              }
                              size="sm"
                            >
                              {r.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CouponManagementView;
