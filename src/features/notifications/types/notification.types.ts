export type NotificationRecipientRole = 'customer' | 'shopkeeper' | 'wholesaler' | 'admin';

export type NotificationCategory =
  | 'orders'
  | 'payments'
  | 'refunds'
  | 'returns'
  | 'inventory'
  | 'shops'
  | 'disputes'
  | 'platform'
  | 'account'
  | 'alerts';

export type NotificationPriority = 'low' | 'normal' | 'high' | 'critical';

export interface InAppNotification {
  id: string;
  userId: string;
  recipientRole: NotificationRecipientRole;
  category: NotificationCategory;
  eventName: string;
  title: string;
  message: string;
  priority: NotificationPriority;
  actionUrl: string | null;
  entityType: string | null;
  entityId: string | null;
  metadata: Record<string, unknown>;
  isRead: boolean;
  readAt: string | null;
  correlationId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UnreadCountSummary {
  totalUnread: number;
  byCategory: Record<string, number>;
}

export interface NotificationPreferenceItem {
  id?: string;
  userId: string;
  category: NotificationCategory;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  realtimeToastEnabled: boolean;
  label: string;
  description: string;
  updatedAt?: string;
}

export interface NotificationQueryParams {
  role?: NotificationRecipientRole;
  category?: NotificationCategory | '';
  isRead?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface EmailDeliveryLog {
  id: string;
  eventName: string;
  recipientEmail: string;
  recipientRole: NotificationRecipientRole;
  templateName: string;
  subject: string;
  status: 'pending' | 'processing' | 'sent' | 'failed' | 'dead_letter';
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string;
}

export interface RealtimeNotificationNewPayload {
  notification: InAppNotification;
  role: NotificationRecipientRole;
  unreadCount: number;
  byCategory: Record<string, number>;
  showToast: boolean;
}

export interface RealtimeNotificationReadPayload {
  notificationId: string;
  role: NotificationRecipientRole;
  unreadCount: number;
  byCategory: Record<string, number>;
}

export interface RealtimeNotificationAllReadPayload {
  role: NotificationRecipientRole | null;
  category: NotificationCategory | null;
  unreadCount: number;
  byCategory: Record<string, number>;
}

export interface RealtimeUnreadCountPayload {
  role: NotificationRecipientRole | null;
  totalUnread: number;
  byCategory: Record<string, number>;
}
