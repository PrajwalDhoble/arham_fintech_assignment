import { io } from 'socket.io-client';

const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000', {
  autoConnect: true,
  transports: ['websocket', 'polling'],
});

export default socket;
