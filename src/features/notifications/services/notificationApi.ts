import api from '@/lib/api-client';
import type {
  EmailDeliveryLog,
  InAppNotification,
  NotificationCategory,
  NotificationPagination,
  NotificationPreferenceItem,
  NotificationQueryParams,
  NotificationRecipientRole,
  UnreadCountSummary,
} from '../types/notification.types';

export const notificationApi = {
  async getNotifications(params?: NotificationQueryParams): Promise<{
    notifications: InAppNotification[];
    pagination: NotificationPagination;
  }> {
    const query: Record<string, string | number | boolean> = {};
    if (params?.role) query.role = params.role;
    if (params?.category) query.category = params.category;
    if (typeof params?.isRead === 'boolean') query.isRead = params.isRead;
    if (params?.search?.trim()) query.search = params.search.trim();
    if (params?.page) query.page = params.page;
    if (params?.limit) query.limit = params.limit;

    const response = await api.get('/api/notifications', { params: query });
    return {
      notifications: response.data?.data || [],
      pagination: response.data?.pagination || {
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
    };
  },

  async getUnreadCount(role?: NotificationRecipientRole): Promise<UnreadCountSummary> {
    const response = await api.get('/api/notifications/unread-count', {
      params: role ? { role } : undefined,
    });
    return response.data?.data || { totalUnread: 0, byCategory: {} };
  },

  async markAsRead(id: string): Promise<InAppNotification> {
    const response = await api.patch(`/api/notifications/${encodeURIComponent(id)}/read`);
    return response.data?.data;
  },

  async markAllAsRead(params?: {
    role?: NotificationRecipientRole;
    category?: NotificationCategory;
  }): Promise<{ updatedCount: number }> {
    const response = await api.patch('/api/notifications/read-all', params || {});
    return response.data?.data || { updatedCount: 0 };
  },

  async getPreferences(role?: NotificationRecipientRole): Promise<NotificationPreferenceItem[]> {
    const response = await api.get('/api/notifications/preferences', {
      params: role ? { role } : undefined,
    });
    return response.data?.data || [];
  },

  async updatePreference(payload: {
    category: NotificationCategory;
    inAppEnabled?: boolean;
    emailEnabled?: boolean;
    realtimeToastEnabled?: boolean;
  }): Promise<NotificationPreferenceItem[]> {
    const response = await api.patch('/api/notifications/preferences', payload);
    return response.data?.data || [];
  },

  async publishPlatformAlert(payload: {
    severity: 'info' | 'warning' | 'critical';
    title: string;
    message: string;
    targetRoles: NotificationRecipientRole[];
    sendInApp: boolean;
    sendEmail: boolean;
  }): Promise<{
    alertId: string;
    published: boolean;
    targetRoles: NotificationRecipientRole[];
    sendInApp: boolean;
    sendEmail: boolean;
  }> {
    const response = await api.post('/api/admin/notifications/platform-alert', payload);
    return response.data?.data;
  },

  async getAdminEmailLogs(params?: {
    page?: number;
    limit?: number;
    status?: string;
    recipientEmail?: string;
    eventName?: string;
  }): Promise<{
    logs: EmailDeliveryLog[];
    pagination: NotificationPagination;
  }> {
    const query: Record<string, string | number> = {};
    if (params?.page) query.page = params.page;
    if (params?.limit) query.limit = params.limit;
    if (params?.status) query.status = params.status;
    if (params?.recipientEmail?.trim()) query.recipientEmail = params.recipientEmail.trim();
    if (params?.eventName?.trim()) query.eventName = params.eventName.trim();

    const response = await api.get('/api/admin/notifications/logs', { params: query });
    return {
      logs: response.data?.data || [],
      pagination: response.data?.pagination || {
        total: 0,
        page: 1,
        limit: params?.limit || 10,
        totalPages: 1,
      },
    };
  },

  async retryAdminEmailLog(id: string): Promise<EmailDeliveryLog> {
    const response = await api.post(`/api/admin/notifications/logs/${encodeURIComponent(id)}/retry`);
    return response.data?.data;
  },
};
