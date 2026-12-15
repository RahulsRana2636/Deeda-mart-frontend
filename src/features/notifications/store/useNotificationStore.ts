import { create } from 'zustand';
import { notificationApi } from '../services/notificationApi';
import type {
  InAppNotification,
  NotificationCategory,
  NotificationPagination,
  NotificationPreferenceItem,
  NotificationQueryParams,
  NotificationRecipientRole,
  RealtimeNotificationAllReadPayload,
  RealtimeNotificationNewPayload,
  RealtimeNotificationReadPayload,
  RealtimeUnreadCountPayload,
} from '../types/notification.types';

interface NotificationState {
  notifications: InAppNotification[];
  pagination: NotificationPagination;
  unreadByRole: Record<string, number>;
  unreadByCategory: Record<string, number>;
  preferences: NotificationPreferenceItem[];
  activeRoleScope: NotificationRecipientRole | 'all';
  isSocketConnected: boolean;
  loading: boolean;
  preferencesLoading: boolean;
  savingCategory: NotificationCategory | null;
  error: string | null;

  setSocketConnected: (connected: boolean) => void;
  setActiveRoleScope: (scope: NotificationRecipientRole | 'all') => void;
  fetchNotifications: (params?: NotificationQueryParams) => Promise<void>;
  fetchUnreadCount: (role?: NotificationRecipientRole) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: (params?: {
    role?: NotificationRecipientRole;
    category?: NotificationCategory;
  }) => Promise<void>;
  fetchPreferences: (role?: NotificationRecipientRole) => Promise<void>;
  updatePreference: (payload: {
    category: NotificationCategory;
    inAppEnabled?: boolean;
    emailEnabled?: boolean;
    realtimeToastEnabled?: boolean;
  }) => Promise<void>;

  handleRealtimeNew: (payload: RealtimeNotificationNewPayload) => void;
  handleRealtimeRead: (payload: RealtimeNotificationReadPayload) => void;
  handleRealtimeAllRead: (payload: RealtimeNotificationAllReadPayload) => void;
  handleRealtimeUnreadCount: (payload: RealtimeUnreadCountPayload) => void;
  reset: () => void;
}

const initialPagination: NotificationPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

const initialState = {
  notifications: [] as InAppNotification[],
  pagination: initialPagination,
  unreadByRole: {} as Record<string, number>,
  unreadByCategory: {} as Record<string, number>,
  preferences: [] as NotificationPreferenceItem[],
  activeRoleScope: 'all' as NotificationRecipientRole | 'all',
  isSocketConnected: false,
  loading: false,
  preferencesLoading: false,
  savingCategory: null as NotificationCategory | null,
  error: null as string | null,
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  ...initialState,

  setSocketConnected: (connected) => set({ isSocketConnected: connected }),

  setActiveRoleScope: (scope) => set({ activeRoleScope: scope }),

  fetchNotifications: async (params) => {
    set({ loading: true, error: null });
    try {
      const result = await notificationApi.getNotifications(params);
      set({
        notifications: result.notifications,
        pagination: result.pagination,
        loading: false,
        error: null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load notifications.';
      set({ loading: false, error: message });
    }
  },

  fetchUnreadCount: async (role) => {
    try {
      const summary = await notificationApi.getUnreadCount(role);
      const scopeKey = role || 'all';
      set((state) => ({
        unreadByRole: {
          ...state.unreadByRole,
          [scopeKey]: summary.totalUnread,
        },
        unreadByCategory: summary.byCategory,
      }));
    } catch {
      // Non-blocking background count sync
    }
  },

  markAsRead: async (id) => {
    const existing = get().notifications.find((n) => n.id === id);
    if (existing && !existing.isRead) {
      const nowIso = new Date().toISOString();
      const scopeKey = existing.recipientRole;
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, isRead: true, readAt: nowIso } : n,
        ),
        unreadByRole: {
          ...state.unreadByRole,
          [scopeKey]: Math.max(0, (state.unreadByRole[scopeKey] ?? 1) - 1),
          all: Math.max(0, (state.unreadByRole.all ?? 1) - 1),
        },
      }));
    }

    try {
      const updated = await notificationApi.markAsRead(id);
      if (updated) {
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? updated : n)),
        }));
      }
    } catch {
      // Re-sync if optimistic update failed
      void get().fetchUnreadCount(existing?.recipientRole);
    }
  },

  markAllAsRead: async (params) => {
    const targetRole = params?.role;
    const targetCategory = params?.category;
    const nowIso = new Date().toISOString();

    set((state) => ({
      notifications: state.notifications.map((n) => {
        const matchesRole = !targetRole || n.recipientRole === targetRole;
        const matchesCat = !targetCategory || n.category === targetCategory;
        return matchesRole && matchesCat ? { ...n, isRead: true, readAt: nowIso } : n;
      }),
      unreadByRole: targetRole && !targetCategory
        ? { ...state.unreadByRole, [targetRole]: 0 }
        : !targetCategory
          ? { ...state.unreadByRole, all: 0, customer: 0, shopkeeper: 0, admin: 0 }
          : state.unreadByRole,
    }));

    try {
      await notificationApi.markAllAsRead(params);
      void get().fetchUnreadCount(targetRole);
    } catch {
      void get().fetchUnreadCount(targetRole);
    }
  },

  fetchPreferences: async (role) => {
    set({ preferencesLoading: true });
    try {
      const prefs = await notificationApi.getPreferences(role);
      set({ preferences: prefs, preferencesLoading: false });
    } catch {
      set({ preferencesLoading: false });
    }
  },

  updatePreference: async (payload) => {
    set({ savingCategory: payload.category });
    try {
      await notificationApi.updatePreference(payload);
      set((state) => ({
        preferences: state.preferences.map((pref) =>
          pref.category === payload.category
            ? {
                ...pref,
                inAppEnabled: payload.inAppEnabled ?? pref.inAppEnabled,
                emailEnabled: payload.emailEnabled ?? pref.emailEnabled,
                realtimeToastEnabled:
                  payload.realtimeToastEnabled ?? pref.realtimeToastEnabled,
              }
            : pref,
        ),
        savingCategory: null,
      }));
    } catch {
      set({ savingCategory: null });
    }
  },

  handleRealtimeNew: (payload) => {
    const { notification, role, unreadCount, byCategory } = payload;
    set((state) => {
      const matchesScope =
        state.activeRoleScope === 'all' || state.activeRoleScope === notification.recipientRole;
      const alreadyPresent = state.notifications.some((n) => n.id === notification.id);
      const isFirstPage = state.pagination.page === 1;

      const nextNotifications =
        matchesScope && !alreadyPresent && isFirstPage
          ? [notification, ...state.notifications].slice(0, Math.max(10, state.pagination.limit))
          : state.notifications;

      const nextTotal =
        matchesScope && !alreadyPresent
          ? state.pagination.total + 1
          : state.pagination.total;
      const pageLimit = Math.max(1, state.pagination.limit || 10);

      return {
        notifications: nextNotifications,
        pagination:
          matchesScope && !alreadyPresent
            ? {
                ...state.pagination,
                total: nextTotal,
                totalPages: Math.max(1, Math.ceil(nextTotal / pageLimit)),
              }
            : state.pagination,
        unreadByRole: {
          ...state.unreadByRole,
          [role]: unreadCount,
          all:
            state.unreadByRole.all !== undefined && !alreadyPresent
              ? state.unreadByRole.all + 1
              : unreadCount,
        },
        unreadByCategory: byCategory || state.unreadByCategory,
      };
    });
  },

  handleRealtimeRead: (payload) => {
    const nowIso = new Date().toISOString();
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === payload.notificationId ? { ...n, isRead: true, readAt: nowIso } : n,
      ),
      unreadByRole: {
        ...state.unreadByRole,
        [payload.role]: payload.unreadCount,
      },
      unreadByCategory: payload.byCategory || state.unreadByCategory,
    }));
  },

  handleRealtimeAllRead: (payload) => {
    const nowIso = new Date().toISOString();
    set((state) => ({
      notifications: state.notifications.map((n) => {
        const matchesRole = !payload.role || n.recipientRole === payload.role;
        const matchesCat = !payload.category || n.category === payload.category;
        return matchesRole && matchesCat ? { ...n, isRead: true, readAt: nowIso } : n;
      }),
      unreadByRole: {
        ...state.unreadByRole,
        [payload.role || 'all']: payload.unreadCount,
      },
      unreadByCategory: payload.byCategory || state.unreadByCategory,
    }));
  },

  handleRealtimeUnreadCount: (payload) => {
    set((state) => ({
      unreadByRole: {
        ...state.unreadByRole,
        [payload.role || 'all']: payload.totalUnread,
      },
      unreadByCategory: payload.byCategory || state.unreadByCategory,
    }));
  },

  reset: () => set({ ...initialState }),
}));
