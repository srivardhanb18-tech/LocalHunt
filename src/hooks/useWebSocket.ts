import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseWebSocketProps {
  userId: string;
  userType: 'user' | 'vendor';
  enabled?: boolean;
}

interface WebSocketHook {
  socket: Socket | null;
  isConnected: boolean;
  sendMessage: (conversationId: string, content: string) => void;
  joinConversation: (conversationId: string) => void;
  startTyping: (conversationId: string) => void;
  stopTyping: (conversationId: string) => void;
}

export const useWebSocket = ({ userId, userType, enabled = true }: UseWebSocketProps): WebSocketHook => {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!enabled || !userId) return;

    // Initialize socket connection
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    socketRef.current = socket;

    // Connection event handlers
    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
      setIsConnected(true);
      
      // Authenticate user
      socket.emit('authenticate', { userId, userType });
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      setIsConnected(false);
    });

    // Message event handlers
    socket.on('new_message', (message) => {
      console.log('New message received:', message);
      // Handle new message - this will be handled by the messaging context
    });

    socket.on('message_delivered', (data) => {
      console.log('Message delivered:', data.messageId);
    });

    socket.on('user_status_changed', (data) => {
      console.log('User status changed:', data);
    });

    socket.on('user_typing', (data) => {
      console.log('User typing:', data);
    });

    socket.on('vendor_notification', (notification) => {
      console.log('Vendor notification:', notification);
    });

    socket.on('user_notification', (notification) => {
      console.log('User notification:', notification);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [userId, userType, enabled]);

  const sendMessage = (conversationId: string, content: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('send_message', {
        conversationId,
        senderId: userId,
        senderType: userType,
        content
      });
    }
  };

  const joinConversation = (conversationId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('join_conversation', { conversationId });
    }
  };

  const startTyping = (conversationId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('typing_start', { conversationId, userId });
    }
  };

  const stopTyping = (conversationId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('typing_stop', { conversationId, userId });
    }
  };

  return {
    socket: socketRef.current,
    isConnected,
    sendMessage,
    joinConversation,
    startTyping,
    stopTyping
  };
};
