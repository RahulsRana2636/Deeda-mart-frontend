import { io, type Socket } from 'socket.io-client';

let socketInstance: Socket | null = null;

const getSocketServerUrl = (): string => {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
};

export const getNotificationSocket = (): Socket => {
  if (!socketInstance) {
    socketInstance = io(getSocketServerUrl(), {
      withCredentials: true,
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 15000,
    });
  }
  return socketInstance;
};

export const disconnectNotificationSocket = (): void => {
  if (socketInstance) {
    socketInstance.disconnect();
  }
};
