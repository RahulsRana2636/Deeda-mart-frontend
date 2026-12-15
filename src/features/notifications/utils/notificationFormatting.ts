import type { BadgeVariant } from '@/components/ui/Badge';
import type {
  NotificationCategory,
  NotificationPriority,
} from '../types/notification.types';

export const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  orders: 'Orders',
  payments: 'Payments',
  refunds: 'Refunds',
  returns: 'Returns',
  inventory: 'Inventory',
  shops: 'Shops',
  disputes: 'Disputes',
  platform: 'Platform',
  account: 'Account',
  alerts: 'Price & Stock Alerts',
};

export const CATEGORY_BADGE_VARIANT: Record<NotificationCategory, BadgeVariant> = {
  orders: 'primary',
  payments: 'success',
  refunds: 'info',
  returns: 'warning',
  inventory: 'warning',
  shops: 'info',
  disputes: 'danger',
  platform: 'danger',
  account: 'neutral',
  alerts: 'info',
};

export const PRIORITY_BADGE_VARIANT: Record<NotificationPriority, BadgeVariant> = {
  low: 'neutral',
  normal: 'default',
  high: 'warning',
  critical: 'danger',
};

export const formatRelativeTime = (isoDate: string): string => {
  const date = new Date(isoDate);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (!Number.isFinite(diffSec) || diffSec < 0) return 'Just now';
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
