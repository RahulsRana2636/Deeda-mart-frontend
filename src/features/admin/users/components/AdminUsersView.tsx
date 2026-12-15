'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useAdminUserStore, AdminUser } from '@/features/admin/users/store/useAdminUserStore';
import { getApiErrorMessage } from '@/lib/api-client';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type { AdminUserDetail, UserStatus } from '@/features/admin/types/adminMarketplace.types';
import {
  Edit2,
  Trash2,
  Plus,
  Mail,
  Phone,
  Eye,
  Ban,
  CheckCircle2,
  ShieldAlert,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import DataTable, { Column } from '@/components/ui/DataTable';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import {
  normalizeUserRole,
  getRoleBadgeVariant,
  safeString,
  formatDate,
} from '@/lib/data-normalizers';
import { formatPrice } from '@/features/orders/utils/order.utils';

export const AdminUsersView: React.FC = () => {
  const {
    users: allUsers,
    loading,
    isDeleting,
    fetchAdminUsers,
    deleteUser,
    upsertUser,
  } = useAdminUserStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [detailTarget, setDetailTarget] = useState<AdminUserDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null);
  const [nextStatus, setNextStatus] = useState<UserStatus>('suspended');
  const [statusReason, setStatusReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    fetchAdminUsers({ force: true });
  }, [fetchAdminUsers]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete user "${name}"?`)) return;
    await deleteUser(id);
    const err = useAdminUserStore.getState().error;
    if (err) {
      toast.error(err);
    } else {
      toast.success(`User "${name}" deleted successfully!`);
    }
  };

  const handleInspectUser = async (userId: string) => {
    setLoadingDetail(true);
    try {
      const detail = await adminMarketplaceApi.getUserDetail(userId);
      setDetailTarget(detail);
    } catch {
      toast.error('Failed to load user details.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const openStatusModal = (user: AdminUser, target: UserStatus) => {
    setStatusTarget(user);
    setNextStatus(target);
    setStatusReason(user.suspended_reason || '');
  };

  const handleConfirmStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusTarget) return;
    if (nextStatus !== 'active' && !statusReason.trim()) {
      toast.error('Please enter a reason for suspending or banning this account.');
      return;
    }
    setUpdatingStatus(true);
    try {
      const updated = await adminMarketplaceApi.updateUserStatus(
        statusTarget.id,
        nextStatus,
        statusReason.trim() || undefined,
      );
      upsertUser({
        ...statusTarget,
        status: updated.status,
        suspended_reason: updated.suspended_reason,
      });
      toast.success(`Account status updated to ${nextStatus}.`);
      setStatusTarget(null);
      setStatusReason('');
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to update user status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const roles = ['All', 'admin', 'shopkeeper', 'wholesaler', 'user'];
  const statuses = ['All', 'active', 'suspended', 'banned'];

  const filteredUsers = useMemo(() => {
    let list = Array.isArray(allUsers) ? allUsers : [];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((u) => {
        const nameStr = safeString(u.name).toLowerCase();
        const emailStr = safeString(u.email).toLowerCase();
        const phoneStr = safeString(u.phone_number).toLowerCase();
        const roleStr = normalizeUserRole(u.role).toLowerCase();
        return nameStr.includes(q) || emailStr.includes(q) || phoneStr.includes(q) || roleStr.includes(q);
      });
    }
    if (roleFilter !== 'All') {
      list = list.filter((u) => normalizeUserRole(u.role) === roleFilter.toLowerCase());
    }
    if (statusFilter !== 'All') {
      list = list.filter((u) => (u.status || 'active') === statusFilter);
    }
    return list;
  }, [allUsers, searchQuery, roleFilter, statusFilter]);

  const columns: Column<AdminUser>[] = [
    {
      key: 'name',
      header: 'User Account',
      render: (item) => {
        const displayName = safeString(item.name, 'Unnamed User');
        const emailDisplay = safeString(item.email, 'No email linked');
        const initial = (displayName.charAt(0) || emailDisplay.charAt(0) || 'U').toUpperCase();

        return (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs shrink-0 border border-slate-200">
              {initial}
            </div>
            <div className="max-w-xs">
              <p className="font-semibold text-slate-900 truncate">{displayName}</p>
              <p className="text-[10px] text-slate-400 truncate font-mono">#{item.id?.slice(0, 8)}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'contact',
      header: 'Contact Details',
      render: (item) => {
        const emailDisplay = safeString(item.email, '—');
        const phoneDisplay = safeString(item.phone_number);

        return (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1 text-slate-700 text-xs">
              <Mail size={12} className="text-slate-400 shrink-0" />
              <span className="truncate max-w-[180px]">{emailDisplay}</span>
            </div>
            {phoneDisplay && (
              <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                <Phone size={11} className="text-slate-400 shrink-0" />
                <span>{phoneDisplay}</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'role',
      header: 'RBAC Role',
      render: (item) => {
        const role = normalizeUserRole(item.role);
        return (
          <Badge variant={getRoleBadgeVariant(role)} size="sm">
            {role.toUpperCase()}
          </Badge>
        );
      },
    },
    {
      key: 'status',
      header: 'Account Status',
      render: (item) => {
        const st = item.status || 'active';
        const variant = st === 'active' ? 'success' : st === 'suspended' ? 'warning' : 'danger';
        return (
          <div>
            <Badge variant={variant} size="sm" dot>
              {st.toUpperCase()}
            </Badge>
            {item.suspended_reason && st !== 'active' && (
              <p className="text-[10px] text-rose-600 mt-0.5 truncate max-w-[140px]" title={item.suspended_reason}>
                {item.suspended_reason}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'last_login_at',
      header: 'Last Active',
      render: (item) => (
        <span className="text-[11px] text-slate-500">
          {item.last_login_at ? formatDate(item.last_login_at, '—') : formatDate(item.created_at, '—')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => {
        const targetName = safeString(item.name, safeString(item.email, 'User'));
        const st = item.status || 'active';
        return (
          <div className="flex items-center justify-end gap-1">
            <button
              onClick={() => handleInspectUser(item.id)}
              className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Inspect user profile & stats"
            >
              <Eye size={14} />
            </button>
            <Link
              href={`/admin/users/edit/${item.id}`}
              className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors"
              title="Edit user"
            >
              <Edit2 size={14} />
            </Link>
            {st === 'active' ? (
              <button
                onClick={() => openStatusModal(item, 'suspended')}
                className="p-1.5 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                title="Suspend or ban user"
              >
                <Ban size={14} />
              </button>
            ) : (
              <button
                onClick={() => openStatusModal(item, 'active')}
                className="p-1.5 rounded text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                title="Reactivate user"
              >
                <CheckCircle2 size={14} />
              </button>
            )}
            <button
              onClick={() => handleDelete(item.id, targetName)}
              disabled={isDeleting === item.id}
              className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
              title="Delete user"
            >
              <Trash2 size={14} />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management & Access Control"
        description="Manage customer, shopkeeper, wholesaler, and admin accounts, permissions, and account suspensions."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'User Management' },
        ]}
        actions={
          <Link href="/admin/users/add">
            <Button size="sm" variant="primary" icon={<Plus size={14} />}>
              Add User
            </Button>
          </Link>
        }
      />

      <DataTable<AdminUser>
        columns={columns}
        data={filteredUsers}
        loading={loading || loadingDetail}
        searchPlaceholder="Search users by name, email, phone, or role..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        filters={
          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 font-medium outline-none focus:border-indigo-500 cursor-pointer"
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r === 'All' ? 'All Roles' : r.toUpperCase()}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 px-2 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 font-medium outline-none focus:border-indigo-500 cursor-pointer"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s === 'All' ? 'All Statuses' : s.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* User Detail Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{detailTarget.name || 'User Account'}</h3>
                <p className="text-xs text-slate-500">{detailTarget.email}</p>
              </div>
              <button
                onClick={() => setDetailTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500 text-[10px] uppercase font-semibold">Orders</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">{detailTarget.ordersCount}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500 text-[10px] uppercase font-semibold">Total Spend</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">{formatPrice(detailTarget.totalSpend)}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500 text-[10px] uppercase font-semibold">Shops</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">{detailTarget.shopsCount}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500 text-[10px] uppercase font-semibold">Addresses</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">{detailTarget.addressesCount}</p>
                </div>
              </div>
              <div className="space-y-1.5 text-slate-700">
                <p><span className="font-semibold">Role:</span> {detailTarget.role.toUpperCase()}</p>
                <p><span className="font-semibold">Status:</span> {detailTarget.status.toUpperCase()}</p>
                <p><span className="font-semibold">Phone:</span> {detailTarget.phone_number || '—'}</p>
                <p><span className="font-semibold">Address:</span> {detailTarget.address || '—'}</p>
                <p><span className="font-semibold">Joined:</span> {formatDate(detailTarget.created_at, '—')}</p>
                {detailTarget.suspended_reason && (
                  <p className="text-rose-600"><span className="font-semibold">Suspension Reason:</span> {detailTarget.suspended_reason}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Moderation Modal */}
      {statusTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmStatusChange}
            className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <ShieldAlert size={18} className="text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Update Account Status — {statusTarget.name || statusTarget.email}
              </h3>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Status</label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as UserStatus)}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="active">Active (Restore Access)</option>
                <option value="suspended">Suspended (Temporary Block)</option>
                <option value="banned">Banned (Permanent Block)</option>
              </select>
            </div>
            {nextStatus !== 'active' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="Provide policy or compliance reason..."
                  className="w-full p-2.5 text-xs border border-slate-300 rounded-lg"
                  required
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setStatusTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={updatingStatus}>
                Confirm Update
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminUsersView;
