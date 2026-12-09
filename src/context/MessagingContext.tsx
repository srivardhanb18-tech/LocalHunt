import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';

interface Message {
  id: string;
  sender: 'user' | 'vendor';
  senderId: string;
  content: string;
  timestamp: string;
}

interface Conversation {
  id: string;
  participant: {
    id: string;
    name: string;
    avatar: string;
    business: string;
    type: 'vendor' | 'user';
    online: boolean;
  };
  lastMessage: string;
  timestamp: string;
  unread: number;
  messages: Message[];
}

interface MessagingContextType {
  conversations: Conversation[];
  sendMessage: (conversationId: string, content: string) => void;
  markAsRead: (conversationId: string) => void;
}

const MessagingContext = createContext<MessagingContextType | undefined>(undefined);

// Dummy conversations with real business accounts
const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv_1',
    participant: {
      id: 'vendor_1',
      name: 'Jagdish Electronics',
      avatar: 'https://images.pexels.com/photos/3184460/pexels-photo-3184460.jpeg?auto=compress&cs=tinysrgb&w=100',
      business: 'Jagdish Electronics',
      type: 'vendor',
      online: true
    },
    lastMessage: 'We have the latest smartphones in stock! Visit us today.',
    timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    unread: 2,
    messages: [
      {
        id: 'msg_1',
        sender: 'user',
        senderId: 'user_1',
        content: 'Hi! Do you have iPhone 15 in stock?',
        timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_2',
        sender: 'vendor',
        senderId: 'vendor_1',
        content: 'Yes, we have iPhone 15 available in all colors. Would you like to know the price?',
        timestamp: new Date(Date.now() - 40 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_3',
        sender: 'user',
        senderId: 'user_1',
        content: 'Yes, please share the price for 128GB model.',
        timestamp: new Date(Date.now() - 35 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_4',
        sender: 'vendor',
        senderId: 'vendor_1',
        content: 'We have the latest smartphones in stock! Visit us today.',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString()
      }
    ]
  },
  {
    id: 'conv_2',
    participant: {
      id: 'vendor_2',
      name: 'Karachi Bakery',
      avatar: 'https://images.pexels.com/photos/1300972/pexels-photo-1300972.jpeg?auto=compress&cs=tinysrgb&w=100',
      business: 'Karachi Bakery',
      type: 'vendor',
      online: false
    },
    lastMessage: 'Fresh biscuits and cakes available! Order now for home delivery.',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    unread: 0,
    messages: [
      {
        id: 'msg_5',
        sender: 'user',
        senderId: 'user_1',
        content: 'Do you deliver to Banjara Hills?',
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_6',
        sender: 'vendor',
        senderId: 'vendor_2',
        content: 'Yes, we deliver to Banjara Hills. Minimum order is ₹500.',
        timestamp: new Date(Date.now() - 2.5 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_7',
        sender: 'vendor',
        senderId: 'vendor_2',
        content: 'Fresh biscuits and cakes available! Order now for home delivery.',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
      }
    ]
  },
  {
    id: 'conv_3',
    participant: {
      id: 'vendor_3',
      name: 'Bawarchi Restaurant',
      avatar: 'https://images.pexels.com/photos/3785079/pexels-photo-3785079.jpeg?auto=compress&cs=tinysrgb&w=100',
      business: 'Bawarchi Restaurant',
      type: 'vendor',
      online: true
    },
    lastMessage: 'Our special biryani is ready! Would you like to place an order?',
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    unread: 1,
    messages: [
      {
        id: 'msg_8',
        sender: 'user',
        senderId: 'user_1',
        content: 'What are your timings today?',
        timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_9',
        sender: 'vendor',
        senderId: 'vendor_3',
        content: 'We are open from 11 AM to 11 PM today. What would you like to order?',
        timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_10',
        sender: 'vendor',
        senderId: 'vendor_3',
        content: 'Our special biryani is ready! Would you like to place an order?',
        timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString()
      }
    ]
  },
  {
    id: 'conv_4',
    participant: {
      id: 'vendor_4',
      name: 'Paradise Biryani',
      avatar: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=100',
      business: 'Paradise Biryani',
      type: 'vendor',
      online: true
    },
    lastMessage: 'Thank you for your order! It will be ready in 30 minutes.',
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    unread: 0,
    messages: [
      {
        id: 'msg_11',
        sender: 'user',
        senderId: 'user_1',
        content: 'I want to order chicken biryani for 4 people.',
        timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_12',
        sender: 'vendor',
        senderId: 'vendor_4',
        content: 'Sure! That will be ₹800. Would you like to add any starters?',
        timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_13',
        sender: 'user',
        senderId: 'user_1',
        content: 'Yes, add chicken 65 as well.',
        timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString()
      },
      {
        id: 'msg_14',
        sender: 'vendor',
        senderId: 'vendor_4',
        content: 'Thank you for your order! It will be ready in 30 minutes.',
        timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString()
      }
    ]
  }
];

// Auto-reply messages for vendors
const AUTO_REPLIES = {
  'vendor_1': [
    'Thanks for your interest! We have great deals on electronics.',
    'Visit our store for the best prices in the city!',
    'We offer warranty on all our products.'
  ],
  'vendor_2': [
    'Our fresh biscuits are baked daily!',
    'Try our special fruit cakes - they\'re amazing!',
    'We use only premium ingredients in all our products.'
  ],
  'vendor_3': [
    'Our biryani is made with authentic spices!',
    'We also serve delicious kebabs and curries.',
    'Would you like to try our chef\'s special today?'
  ],
  'vendor_4': [
    'Paradise Biryani - the taste you\'ll never forget!',
    'We have been serving authentic Hyderabadi biryani for 50+ years.',
    'Our mutton biryani is also very popular!'
  ]
};

export const MessagingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const { user } = useAuth();

  // Simulate real-time messages from vendors
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      // Randomly send messages from online vendors
      const onlineVendors = conversations.filter(conv => conv.participant.online);
      if (onlineVendors.length === 0) return;

      const randomConv = onlineVendors[Math.floor(Math.random() * onlineVendors.length)];
      const vendorId = randomConv.participant.id;
      const replies = AUTO_REPLIES[vendorId as keyof typeof AUTO_REPLIES];
      
      if (replies && Math.random() < 0.3) { // 30% chance every 10 seconds
        const randomReply = replies[Math.floor(Math.random() * replies.length)];
        
        setConversations(prev => prev.map(conv => {
          if (conv.id === randomConv.id) {
            const newMessage: Message = {
              id: `msg_${Date.now()}`,
              sender: 'vendor',
              senderId: vendorId,
              content: randomReply,
              timestamp: new Date().toISOString()
            };
            
            return {
              ...conv,
              messages: [...conv.messages, newMessage],
              lastMessage: randomReply,
              timestamp: new Date().toISOString(),
              unread: conv.unread + 1
            };
          }
          return conv;
        }));
      }
    }, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, [user, conversations]);

  const sendMessage = (conversationId: string, content: string) => {
    if (!user) return;

    const newMessage: Message = {
      id: `msg_${Date.now()}`,
      sender: user.type,
      senderId: user.id,
      content,
      timestamp: new Date().toISOString()
    };

    setConversations(prev => prev.map(conv => {
      if (conv.id === conversationId) {
        return {
          ...conv,
          messages: [...conv.messages, newMessage],
          lastMessage: content,
          timestamp: new Date().toISOString()
        };
      }
      return conv;
    }));

    // Simulate vendor auto-reply after 2-5 seconds
    const conversation = conversations.find(conv => conv.id === conversationId);
    if (conversation && conversation.participant.online && user.type === 'user') {
      const vendorId = conversation.participant.id;
      const replies = AUTO_REPLIES[vendorId as keyof typeof AUTO_REPLIES];
      
      if (replies) {
        setTimeout(() => {
          const randomReply = replies[Math.floor(Math.random() * replies.length)];
          const autoReply: Message = {
            id: `msg_${Date.now()}`,
            sender: 'vendor',
            senderId: vendorId,
            content: randomReply,
            timestamp: new Date().toISOString()
          };

          setConversations(prev => prev.map(conv => {
            if (conv.id === conversationId) {
              return {
                ...conv,
                messages: [...conv.messages, autoReply],
                lastMessage: randomReply,
                timestamp: new Date().toISOString(),
                unread: conv.unread + 1
              };
            }
            return conv;
          }));
        }, Math.random() * 3000 + 2000); // 2-5 seconds delay
      }
    }
  };

  const markAsRead = (conversationId: string) => {
    setConversations(prev => prev.map(conv => {
      if (conv.id === conversationId) {
        return { ...conv, unread: 0 };
      }
      return conv;
    }));
  };

  return (
    <MessagingContext.Provider value={{
      conversations,
      sendMessage,
      markAsRead
    }}>
      {children}
    </MessagingContext.Provider>
  );
};

export const useMessaging = () => {
  const context = useContext(MessagingContext);
  if (!context) {
    throw new Error('useMessaging must be used within a MessagingProvider');
  }
  return context;
};