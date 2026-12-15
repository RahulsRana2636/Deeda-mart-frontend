'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, ExternalLink, Settings } from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import Badge from '@/components/ui/Badge';
import { useNotificationStore } from '../store/useNotificationStore';
import type {
  InAppNotification,
  NotificationRecipientRole,
} from '../types/notification.types';
import {
  CATEGORY_BADGE_VARIANT,
  CATEGORY_LABELS,
  formatRelativeTime,
} from '../utils/notificationFormatting';

interface NotificationBellProps {
  roleScope?: NotificationRecipientRole;
  historyHref?: string;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  roleScope,
  historyHref = '/notifications',
}) => {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const {
    notifications,
    unreadByRole,
    loading,
    fetchUnreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    setActiveRoleScope,
  } = useNotificationStore();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const scopeKey = roleScope || 'all';
  const unreadCount = unreadByRole[scopeKey] ?? 0;

  useEffect(() => {
    if (!user) return;
    setActiveRoleScope(scopeKey);
    void fetchUnreadCount(roleScope);
  }, [user, roleScope, scopeKey, fetchUnreadCount, setActiveRoleScope]);

  useEffect(() => {
    if (!isOpen) return;
    void fetchNotifications({ role: roleScope, page: 1, limit: 8 });
  }, [isOpen, roleScope, fetchNotifications]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  if (!user) return null;

  const visibleItems = notifications.filter((item) =>
    roleScope ? item.recipientRole === roleScope : true,
  );

  const handleNotificationClick = async (item: InAppNotification) => {
    if (!item.isRead) {
      await markAsRead(item.id);
    }
    setIsOpen(false);
    if (item.actionUrl) {
      router.push(item.actionUrl);
    }
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 transition-colors cursor-pointer"
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={isOpen}
      >
        <Bell size={16} className={unreadCount > 0 ? 'text-indigo-600' : 'text-slate-600'} />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold shadow-xs">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Notifications
              </h3>
              {unreadCount > 0 && (
                <Badge variant="primary" size="sm">
                  {unreadCount} new
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllAsRead({ role: roleScope })}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  <CheckCheck size={13} />
                  <span>Mark all read</span>
                </button>
              )}
              <Link
                href={`${historyHref}?tab=preferences`}
                onClick={() => setIsOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                title="Notification Preferences"
              >
                <Settings size={14} />
              </Link>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {loading && visibleItems.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Loading notifications...
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="p-8 text-center">
                <Bell size={22} className="mx-auto text-slate-300 mb-2" />
                <p className="text-xs font-medium text-slate-700">You&apos;re all caught up</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Order and account updates will appear here.
                </p>
              </div>
            ) : (
              visibleItems.slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleNotificationClick(item)}
                  className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-2.5 ${
                    item.isRead ? 'bg-white' : 'bg-indigo-50/40'
                  }`}
                >
                  <span
                    className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                      item.isRead ? 'bg-transparent' : 'bg-indigo-600'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <Badge
                        variant={CATEGORY_BADGE_VARIANT[item.category] || 'default'}
                        size="sm"
                      >
                        {CATEGORY_LABELS[item.category] || item.category}
                      </Badge>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p
                      className={`text-xs truncate ${
                        item.isRead
                          ? 'font-medium text-slate-800'
                          : 'font-semibold text-slate-900'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                      {item.message}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-end">
            <Link
              href={historyHref}
              onClick={() => setIsOpen(false)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <span>View all history</span>
              <ExternalLink size={12} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
