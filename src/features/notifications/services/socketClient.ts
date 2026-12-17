import { io, type Socket } from 'socket.io-client';
import api, { getAuthToken } from '@/lib/api-client';
import { getSocketServerUrl } from '@/lib/env';

let socketInstance: Socket | null = null;
let socketUrlUsed: string | null = null;

export const resolveSocketAuthToken = async (): Promise<string | undefined> => {
  const existingToken = getAuthToken();
  if (existingToken) return existingToken;

  try {
    const response = await api.get<{ token?: string }>('/api/auth/socket-token');
    return response.data?.token || undefined;
  } catch {
    return undefined;
  }
};

export const getNotificationSocket = (): Socket | null => {
  const socketUrl = getSocketServerUrl();
  if (!socketUrl) {
    return null;
  }

  if (!socketInstance || socketUrlUsed !== socketUrl) {
    if (socketInstance) {
      socketInstance.disconnect();
    }
    socketUrlUsed = socketUrl;
    socketInstance = io(socketUrl, {
      withCredentials: true,
      autoConnect: false,
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 15000,
      auth: (cb) => {
        void resolveSocketAuthToken().then((token) => {
          cb(token ? { token } : {});
        });
      },
    });
  }
  return socketInstance;
};

export const disconnectNotificationSocket = (): void => {
  if (socketInstance) {
    socketInstance.disconnect();
  }
};
