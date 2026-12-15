'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  UserCheck,
  Store,
  ShoppingBag,
  Wallet,
  Eye,
  Ban,
  CheckCircle2,
  X,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { getApiErrorMessage } from '@/lib/api-client';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type { ShopkeeperSummary, UserStatus } from '@/features/admin/types/adminMarketplace.types';
import { formatPrice } from '@/features/orders/utils/order.utils';
import { formatDate } from '@/lib/data-normalizers';

export const AdminShopkeepersView: React.FC = () => {
  const [shopkeepers, setShopkeepers] = useState<ShopkeeperSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [selected, setSelected] = useState<ShopkeeperSummary | null>(null);
  const [statusModalTarget, setStatusModalTarget] = useState<ShopkeeperSummary | null>(null);
  const [targetStatus, setTargetStatus] = useState<UserStatus>('suspended');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadShopkeepers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminMarketplaceApi.listShopkeepers({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: search.trim() || undefined,
        page,
        limit,
      });
      setShopkeepers(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch {
      toast.error('Failed to load shopkeepers.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page, limit]);

  useEffect(() => {
    void loadShopkeepers();
  }, [loadShopkeepers]);

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalTarget) return;
    if (targetStatus !== 'active' && !reason.trim()) {
      toast.error('Reason is required to suspend or ban a shopkeeper.');
      return;
    }
    setSubmitting(true);
    try {
      await adminMarketplaceApi.updateUserStatus(
        statusModalTarget.id,
        targetStatus,
        reason.trim() || undefined,
      );
      toast.success(`Shopkeeper status updated to ${targetStatus}.`);
      setStatusModalTarget(null);
      setReason('');
      await loadShopkeepers();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to update shopkeeper status.'));
    } finally {
      setSubmitting(false);
    }
  };

  const totalGmv = shopkeepers.reduce((sum, s) => sum + Number(s.totalGmv || 0), 0);
  const totalAvailable = shopkeepers.reduce((sum, s) => sum + Number(s.availableBalance || 0), 0);
  const totalPendingKyc = shopkeepers.reduce((sum, s) => sum + Number(s.pendingShopsCount || 0), 0);

  const columns: Column<ShopkeeperSummary>[] = [
    {
      key: 'name',
      header: 'Shopkeeper',
      render: (item) => (
        <div>
          <p className="font-semibold text-slate-900">{item.name || 'Unnamed Seller'}</p>
          <p className="text-[11px] text-slate-500">{item.email}</p>
          {item.phoneNumber && <p className="text-[10px] text-slate-400">{item.phoneNumber}</p>}
        </div>
      ),
    },
    {
      key: 'shopsCount',
      header: 'Storefronts',
      render: (item) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-slate-800">{item.shopsCount} shops</p>
          <p className="text-[10px] text-slate-500">
            {item.verifiedShopsCount} verified · {item.pendingShopsCount} pending
          </p>
        </div>
      ),
    },
    {
      key: 'productsCount',
      header: 'Catalog / Orders',
      render: (item) => (
        <div className="text-xs">
          <p className="text-slate-800 font-medium">{item.productsCount} products</p>
          <p className="text-[11px] text-slate-500">{item.ordersCount} sub-orders</p>
        </div>
      ),
    },
    {
      key: 'totalGmv',
      header: 'Total GMV',
      render: (item) => (
        <span className="font-bold text-slate-900 text-xs">{formatPrice(item.totalGmv)}</span>
      ),
    },
    {
      key: 'availableBalance',
      header: 'Seller Wallet',
      render: (item) => (
        <div className="text-xs">
          <p className="font-semibold text-emerald-700">{formatPrice(item.availableBalance)} avail.</p>
          <p className="text-[10px] text-slate-500">{formatPrice(item.pendingBalance)} pending</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => (
        <Badge
          variant={item.status === 'active' ? 'success' : item.status === 'suspended' ? 'warning' : 'danger'}
          size="sm"
          dot
        >
          {item.status.toUpperCase()}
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
            onClick={() => setSelected(item)}
            className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer"
            title="Inspect shopkeeper"
          >
            <Eye size={14} />
          </button>
          {item.status === 'active' ? (
            <button
              onClick={() => {
                setStatusModalTarget(item);
                setTargetStatus('suspended');
                setReason('');
              }}
              className="p-1.5 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
              title="Suspend shopkeeper"
            >
              <Ban size={14} />
            </button>
          ) : (
            <button
              onClick={() => {
                setStatusModalTarget(item);
                setTargetStatus('active');
                setReason('');
              }}
              className="p-1.5 rounded text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 cursor-pointer"
              title="Reactivate shopkeeper"
            >
              <CheckCircle2 size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shopkeeper Management"
        description="Monitor seller accounts, owned storefronts, KYC backlog, GMV contribution, and payout wallet balances."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Shopkeepers' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/shops/verification">
              <Button size="sm" variant="outline" icon={<Store size={14} />}>
                Verification Queue
              </Button>
            </Link>
            <Button
              size="sm"
              variant="primary"
              onClick={() => void loadShopkeepers()}
              icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
            >
              Refresh
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Shopkeepers" value={total} icon={UserCheck} description="Registered merchant accounts" />
        <StatsCard title="Pending Shop KYC" value={totalPendingKyc} icon={Store} description="Storefronts awaiting approval" />
        <StatsCard title="Seller GMV (Page)" value={formatPrice(totalGmv)} icon={ShoppingBag} description="Gross order volume" />
        <StatsCard title="Available Balances" value={formatPrice(totalAvailable)} icon={Wallet} description="Withdrawable seller funds" />
      </div>

      <DataTable<ShopkeeperSummary>
        columns={columns}
        data={shopkeepers}
        loading={loading}
        searchPlaceholder="Search shopkeepers by name, email, phone, or shop..."
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="banned">Banned</option>
          </select>
        }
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

      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{selected.name || selected.email}</h3>
                <p className="text-xs text-slate-500">
                  Joined {formatDate(selected.createdAt, '—')} · {selected.email}
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[10px] text-slate-500 uppercase font-semibold">Total GMV</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{formatPrice(selected.totalGmv)}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[10px] text-slate-500 uppercase font-semibold">Available Wallet</p>
                  <p className="text-sm font-bold text-emerald-700 mt-0.5">{formatPrice(selected.availableBalance)}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-[10px] text-slate-500 uppercase font-semibold">Pending Wallet</p>
                  <p className="text-sm font-bold text-amber-700 mt-0.5">{formatPrice(selected.pendingBalance)}</p>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-2">Owned Storefronts ({selected.shops.length})</h4>
                {selected.shops.length === 0 ? (
                  <p className="text-slate-500">No storefronts registered yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selected.shops.map((s) => (
                      <div key={s.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">{s.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {s.category || 'General'} · {s.location || 'Online'} · Commission: {(s.commissionRateBps / 100).toFixed(2)}%
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={s.verificationStatus === 'verified' ? 'success' : 'warning'} size="sm">
                            {s.verificationStatus}
                          </Badge>
                          <Link href={`/admin/shops/edit/${s.id}`} className="text-indigo-600 font-semibold hover:underline">
                            Edit
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {statusModalTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleStatusSubmit} className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Update Shopkeeper Account — {statusModalTarget.name || statusModalTarget.email}
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value as UserStatus)}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="banned">Banned</option>
              </select>
            </div>
            {targetStatus !== 'active' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Reason *</label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full p-2.5 text-xs border border-slate-300 rounded-lg"
                  required
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setStatusModalTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                Save
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminShopkeepersView;
