import React, { useState, useEffect } from 'react';
import { CheckCircle, AlertCircle, Info, X, MapPin, Package } from 'lucide-react';

interface Notification {
  id: string;
  type: 'success' | 'warning' | 'info' | 'error';
  title: string;
  message: string;
  timestamp: Date;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface RealTimeNotificationProps {
  notifications: Notification[];
  onRemove: (id: string) => void;
}

const RealTimeNotification: React.FC<RealTimeNotificationProps> = ({
  notifications,
  onRemove
}) => {
  const [visibleNotifications, setVisibleNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    setVisibleNotifications(notifications);
    
    // Auto-remove notifications after 5 seconds
    const timers = notifications.map(notification => 
      setTimeout(() => {
        onRemove(notification.id);
      }, 5000)
    );

    return () => {
      timers.forEach(timer => clearTimeout(timer));
    };
  }, [notifications, onRemove]);

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getBackgroundColor = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'error':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  if (visibleNotifications.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {visibleNotifications.map(notification => (
        <div
          key={notification.id}
          className={`${getBackgroundColor(notification.type)} border rounded-lg p-4 shadow-lg transform transition-all duration-300 ease-in-out`}
        >
          <div className="flex items-start">
            <div className="flex-shrink-0">
              {getIcon(notification.type)}
            </div>
            <div className="ml-3 flex-1">
              <h4 className="text-sm font-medium text-gray-900">
                {notification.title}
              </h4>
              <p className="mt-1 text-sm text-gray-600">
                {notification.message}
              </p>
              {notification.action && (
                <button
                  onClick={notification.action.onClick}
                  className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-500"
                >
                  {notification.action.label}
                </button>
              )}
              <p className="mt-1 text-xs text-gray-500">
                {notification.timestamp.toLocaleTimeString()}
              </p>
            </div>
            <button
              onClick={() => onRemove(notification.id)}
              className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

// Hook for managing notifications
export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp'>) => {
    const newNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date()
    };
    
    setNotifications(prev => [...prev, newNotification]);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  // Helper functions for different notification types
  const notifySuccess = (title: string, message: string, action?: Notification['action']) => {
    addNotification({ type: 'success', title, message, action });
  };

  const notifyWarning = (title: string, message: string, action?: Notification['action']) => {
    addNotification({ type: 'warning', title, message, action });
  };

  const notifyError = (title: string, message: string, action?: Notification['action']) => {
    addNotification({ type: 'error', title, message, action });
  };

  const notifyInfo = (title: string, message: string, action?: Notification['action']) => {
    addNotification({ type: 'info', title, message, action });
  };

  // Real-time update notifications
  const notifyLocationAdded = (locationName: string) => {
    notifySuccess(
      'Location Added',
      `${locationName} has been added to your map`,
      {
        label: 'View on Map',
        onClick: () => console.log('Navigate to map')
      }
    );
  };

  const notifyProductAdded = (productName: string) => {
    notifySuccess(
      'Product Added',
      `${productName} has been added to your inventory`,
      {
        label: 'View on Map',
        onClick: () => console.log('Navigate to map')
      }
    );
  };

  const notifyLowStock = (productName: string, stock: number) => {
    notifyWarning(
      'Low Stock Alert',
      `${productName} has only ${stock} items left in stock`,
      {
        label: 'Restock Now',
        onClick: () => console.log('Navigate to product management')
      }
    );
  };

  const notifyOutOfStock = (productName: string) => {
    notifyError(
      'Out of Stock',
      `${productName} is now out of stock`,
      {
        label: 'Restock Now',
        onClick: () => console.log('Navigate to product management')
      }
    );
  };

  return {
    notifications,
    addNotification,
    removeNotification,
    clearAll,
    notifySuccess,
    notifyWarning,
    notifyError,
    notifyInfo,
    notifyLocationAdded,
    notifyProductAdded,
    notifyLowStock,
    notifyOutOfStock
  };
};

export default RealTimeNotification;
