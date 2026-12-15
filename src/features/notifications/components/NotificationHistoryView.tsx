'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Mail,
  Search,
  Settings,
  Layers,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';
import type {
  InAppNotification,
  NotificationCategory,
  NotificationRecipientRole,
} from '../types/notification.types';
import {
  CATEGORY_BADGE_VARIANT,
  CATEGORY_LABELS,
  PRIORITY_BADGE_VARIANT,
  formatRelativeTime,
} from '../utils/notificationFormatting';
import NotificationPreferencesPanel from './NotificationPreferencesPanel';
import AdminPlatformAlertPanel from './AdminPlatformAlertPanel';
import AdminEmailLogsPanel from './AdminEmailLogsPanel';
import AdminOutboxPanel from './AdminOutboxPanel';

interface NotificationHistoryViewProps {
  roleScope?: NotificationRecipientRole;
  title?: string;
  description?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
}

type NotificationTab = 'history' | 'preferences' | 'platform-alerts' | 'email-logs' | 'outbox';

const ROLE_FILTER_CATEGORIES: Record<NotificationRecipientRole, NotificationCategory[]> = {
  customer: ['orders', 'payments', 'refunds', 'returns', 'platform', 'account'],
  shopkeeper: ['orders', 'returns', 'payments', 'inventory', 'shops', 'platform', 'account'],
  wholesaler: ['orders', 'payments', 'platform', 'account'],
  admin: ['shops', 'payments', 'disputes', 'returns', 'refunds', 'platform', 'account'],
};

const LIMIT_OPTIONS = [10, 20, 50, 100];

export const NotificationHistoryView: React.FC<NotificationHistoryViewProps> = ({
  roleScope,
  title = 'Notification Center',
  description = 'Review real-time activity, filter by category, and manage your alert preferences.',
  breadcrumbs = [{ label: 'Home', href: '/' }, { label: 'Notifications' }],
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const {
    notifications,
    pagination,
    unreadByRole,
    loading,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
    setActiveRoleScope,
  } = useNotificationStore();

  const rawTab = searchParams.get('tab');
  const initialTab: NotificationTab =
    rawTab === 'preferences'
      ? 'preferences'
      : rawTab === 'platform-alerts' && roleScope === 'admin'
        ? 'platform-alerts'
        : rawTab === 'email-logs' && roleScope === 'admin'
          ? 'email-logs'
          : rawTab === 'outbox' && roleScope === 'admin'
            ? 'outbox'
            : 'history';

  const [activeTab, setActiveTab] = useState<NotificationTab>(initialTab);
  const [selectedCategory, setSelectedCategory] = useState<NotificationCategory | ''>('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const scopeKey = roleScope || 'all';
  const unreadCount = unreadByRole[scopeKey] ?? 0;

  const categories = useMemo<NotificationCategory[]>(() => {
    if (roleScope) return ROLE_FILTER_CATEGORIES[roleScope];
    return [
      'orders',
      'payments',
      'refunds',
      'returns',
      'inventory',
      'shops',
      'disputes',
      'platform',
      'account',
    ];
  }, [roleScope]);

  useEffect(() => {
    setActiveRoleScope(scopeKey);
  }, [scopeKey, setActiveRoleScope]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!user) return;
    void fetchUnreadCount(roleScope);
    void fetchNotifications({
      role: roleScope,
      category: selectedCategory,
      isRead: unreadOnly ? false : undefined,
      search: debouncedSearch || undefined,
      page,
      limit,
    });
  }, [
    user,
    roleScope,
    selectedCategory,
    unreadOnly,
    debouncedSearch,
    page,
    limit,
    fetchNotifications,
    fetchUnreadCount,
  ]);

  const handleOpenNotification = async (item: InAppNotification) => {
    if (!item.isRead) {
      await markAsRead(item.id);
    }
    if (item.actionUrl) {
      router.push(item.actionUrl);
    }
  };

  const rangeStart = pagination.total > 0 ? (pagination.page - 1) * limit + 1 : 0;
  const rangeEnd = Math.min(pagination.page * limit, pagination.total);

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        actions={
          unreadCount > 0 ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void markAllAsRead({
                  role: roleScope,
                  category: selectedCategory || undefined,
                })
              }
              icon={<CheckCheck size={14} />}
            >
              Mark all read ({unreadCount})
            </Button>
          ) : undefined
        }
      />

      {/* Primary View Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'history'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Bell size={14} />
          <span>Notification History</span>
          {unreadCount > 0 && (
            <span
              className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                activeTab === 'history'
                  ? 'bg-white/20 text-white'
                  : 'bg-indigo-100 text-indigo-700'
              }`}
            >
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('preferences')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'preferences'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Settings size={14} />
          <span>Preferences</span>
        </button>

        {roleScope === 'admin' && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('platform-alerts')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'platform-alerts'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle size={14} />
              <span>Platform Alerts</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('email-logs')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'email-logs'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Mail size={14} />
              <span>Email Logs</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('outbox')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'outbox'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Layers size={14} />
              <span>Outbox Queue</span>
            </button>
          </>
        )}
      </div>

      {activeTab === 'preferences' ? (
        <NotificationPreferencesPanel roleScope={roleScope} />
      ) : activeTab === 'platform-alerts' && roleScope === 'admin' ? (
        <AdminPlatformAlertPanel />
      ) : activeTab === 'email-logs' && roleScope === 'admin' ? (
        <AdminEmailLogsPanel />
      ) : activeTab === 'outbox' && roleScope === 'admin' ? (
        <AdminOutboxPanel />
      ) : (
        <div className="space-y-4">
          {/* Category, Search & Unread Filters */}
          <div className="space-y-3 bg-white p-3.5 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search notifications..."
                  className="w-full h-8 pl-8 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-indigo-500 focus:outline-none transition-colors"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={unreadOnly}
                  onChange={(e) => {
                    setUnreadOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Unread only</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('');
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === ''
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {CATEGORY_LABELS[cat] || cat}
                </button>
              ))}
            </div>
          </div>

          {/* Notification List */}
          {loading && notifications.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications found"
              description={
                unreadOnly || selectedCategory || debouncedSearch
                  ? 'Try clearing your category, search, or unread filter to see older activity.'
                  : 'Notifications about your orders, payments, and alerts will appear here.'
              }
              actionLabel={
                unreadOnly || selectedCategory || debouncedSearch ? 'Clear filters' : undefined
              }
              onAction={
                unreadOnly || selectedCategory || debouncedSearch
                  ? () => {
                      setSelectedCategory('');
                      setUnreadOnly(false);
                      setSearchInput('');
                      setDebouncedSearch('');
                      setPage(1);
                    }
                  : undefined
              }
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="divide-y divide-slate-100">
                {notifications.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      item.isRead ? 'bg-white' : 'bg-indigo-50/35'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleOpenNotification(item)}
                      className="flex-1 text-left flex items-start gap-3 cursor-pointer"
                    >
                      <span
                        className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                          item.isRead ? 'bg-slate-200' : 'bg-indigo-600'
                        }`}
                      />
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={CATEGORY_BADGE_VARIANT[item.category] || 'default'}
                            size="sm"
                          >
                            {CATEGORY_LABELS[item.category] || item.category}
                          </Badge>
                          {item.priority !== 'normal' && (
                            <Badge
                              variant={PRIORITY_BADGE_VARIANT[item.priority] || 'default'}
                              size="sm"
                            >
                              {item.priority}
                            </Badge>
                          )}
                          <span className="text-[11px] text-slate-400">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <h4
                          className={`text-sm ${
                            item.isRead
                              ? 'font-medium text-slate-800'
                              : 'font-bold text-slate-900'
                          }`}
                        >
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {!item.isRead && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void markAsRead(item.id)}
                          icon={<Check size={13} />}
                        >
                          Mark read
                        </Button>
                      )}
                      {item.actionUrl && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleOpenNotification(item)}
                        >
                          View
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Server-Side Pagination Footer */}
              <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-3">
                  <span>
                    Showing{' '}
                    <strong className="font-semibold text-slate-800">{rangeStart}</strong> to{' '}
                    <strong className="font-semibold text-slate-800">{rangeEnd}</strong> of{' '}
                    <strong className="font-semibold text-slate-800">{pagination.total}</strong>{' '}
                    notifications
                  </span>

                  <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
                    <span>Rows:</span>
                    <select
                      value={limit}
                      onChange={(e) => {
                        setLimit(Number(e.target.value));
                        setPage(1);
                      }}
                      aria-label="Notifications per page"
                      className="h-7 px-2 bg-white border border-slate-200 rounded text-xs text-slate-700 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      {LIMIT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    icon={<ChevronLeft size={14} />}
                  >
                    Previous
                  </Button>
                  <span className="px-2 text-xs font-medium text-slate-700">
                    Page {pagination.page} of {Math.max(1, pagination.totalPages)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page >= pagination.totalPages || loading}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    icon={<ChevronRight size={14} />}
                    iconPosition="right"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationHistoryView;
