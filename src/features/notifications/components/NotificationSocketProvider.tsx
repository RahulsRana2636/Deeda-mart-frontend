'use client';

import React, { useEffect } from 'react';
import { toast } from 'react-toastify';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useOrderStore } from '@/features/orders/store/useOrderStore';
import { useShopkeeperOrderStore } from '@/features/shopkeeper/orders/store/useShopkeeperOrderStore';
import {
  disconnectNotificationSocket,
  getNotificationSocket,
} from '../services/socketClient';
import { useNotificationStore } from '../store/useNotificationStore';
import type {
  RealtimeNotificationAllReadPayload,
  RealtimeNotificationNewPayload,
  RealtimeNotificationReadPayload,
  RealtimeUnreadCountPayload,
} from '../types/notification.types';

const COLD_START_POLL_INTERVAL_MS = 15_000;

export const NotificationSocketProvider: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      disconnectNotificationSocket();
      useNotificationStore.getState().setSocketConnected(false);
      return;
    }

    const socket = getNotificationSocket();
    let fallbackPollTimer: ReturnType<typeof setInterval> | null = null;
    let isDisposed = false;

    const stopFallbackPolling = () => {
      if (fallbackPollTimer) {
        clearInterval(fallbackPollTimer);
        fallbackPollTimer = null;
      }
    };

    const syncUnreadCount = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      const { activeRoleScope, fetchUnreadCount } = useNotificationStore.getState();
      const scope = activeRoleScope === 'all' ? undefined : activeRoleScope;
      void fetchUnreadCount(scope);
    };

    const startFallbackPolling = () => {
      if (fallbackPollTimer || isDisposed) return;
      fallbackPollTimer = setInterval(syncUnreadCount, COLD_START_POLL_INTERVAL_MS);
    };

    if (!socket) {
      startFallbackPolling();
      return () => {
        isDisposed = true;
        stopFallbackPolling();
      };
    }

    const onConnect = () => {
      useNotificationStore.getState().setSocketConnected(true);
      stopFallbackPolling();
    };

    const onDisconnect = () => {
      useNotificationStore.getState().setSocketConnected(false);
      startFallbackPolling();
    };

    const onConnectError = () => {
      useNotificationStore.getState().setSocketConnected(false);
      startFallbackPolling();
    };

    const onNewNotification = (payload: RealtimeNotificationNewPayload) => {
      const store = useNotificationStore.getState();
      store.handleRealtimeNew(payload);

      const { notification, showToast } = payload;

      if (showToast !== false) {
        const content = `${notification.title}: ${notification.message}`;
        if (notification.priority === 'critical' || notification.priority === 'high') {
          toast.warning(content, { toastId: `notif-${notification.id}` });
        } else {
          toast.info(content, { toastId: `notif-${notification.id}` });
        }
      }

      // Contextual live cache sync across active portal stores
      if (notification.recipientRole === 'shopkeeper' && notification.category === 'orders') {
        void useShopkeeperOrderStore.getState().pollPendingCount();
        useShopkeeperOrderStore.getState().invalidate();
      } else if (
        notification.recipientRole === 'customer' &&
        (notification.category === 'orders' ||
          notification.category === 'payments' ||
          notification.category === 'refunds')
      ) {
        const orderStore = useOrderStore.getState();
        const targetOrderId =
          (notification.metadata?.orderId as string | undefined) ||
          (notification.entityType === 'order' ? notification.entityId || undefined : undefined);

        if (targetOrderId && orderStore.currentOrder?.orderId === targetOrderId) {
          void orderStore.fetchOrderById(targetOrderId);
        }
      }
    };

    const onReadNotification = (payload: RealtimeNotificationReadPayload) => {
      useNotificationStore.getState().handleRealtimeRead(payload);
    };

    const onAllReadNotification = (payload: RealtimeNotificationAllReadPayload) => {
      useNotificationStore.getState().handleRealtimeAllRead(payload);
    };

    const onUnreadCount = (payload: RealtimeUnreadCountPayload) => {
      useNotificationStore.getState().handleRealtimeUnreadCount(payload);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('notification:new', onNewNotification);
    socket.on('notification:read', onReadNotification);
    socket.on('notification:all_read', onAllReadNotification);
    socket.on('notification:unread_count', onUnreadCount);

    if (!socket.connected) {
      startFallbackPolling();
      socket.connect();
    } else {
      useNotificationStore.getState().setSocketConnected(true);
    }

    return () => {
      isDisposed = true;
      stopFallbackPolling();
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('notification:new', onNewNotification);
      socket.off('notification:read', onReadNotification);
      socket.off('notification:all_read', onAllReadNotification);
      socket.off('notification:unread_count', onUnreadCount);
    };
  }, [userId]);

  return null;
};

export default NotificationSocketProvider;
