import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
  type: 'user' | 'vendor';
  avatar?: string;
  business?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, type: 'user' | 'vendor') => Promise<boolean>;
  register: (name: string, email: string, password: string, type: 'user' | 'vendor') => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Dummy accounts with predefined credentials
const DUMMY_ACCOUNTS = {
  vendors: [
    {
      id: 'vendor_1',
      name: 'Jagdish Electronics',
      email: 'jagdish@electronics.com',
      password: 'jagdish123',
      type: 'vendor' as const,
      business: 'Jagdish Electronics',
      avatar: 'https://images.pexels.com/photos/3184460/pexels-photo-3184460.jpeg?auto=compress&cs=tinysrgb&w=100'
    },
    {
      id: 'vendor_2',
      name: 'Karachi Bakery',
      email: 'karachi@bakery.com',
      password: 'karachi123',
      type: 'vendor' as const,
      business: 'Karachi Bakery',
      avatar: 'https://images.pexels.com/photos/1300972/pexels-photo-1300972.jpeg?auto=compress&cs=tinysrgb&w=100'
    },
    {
      id: 'vendor_3',
      name: 'Bawarchi Restaurant',
      email: 'bawarchi@restaurant.com',
      password: 'bawarchi123',
      type: 'vendor' as const,
      business: 'Bawarchi Restaurant',
      avatar: 'https://images.pexels.com/photos/3785079/pexels-photo-3785079.jpeg?auto=compress&cs=tinysrgb&w=100'
    },
    {
      id: 'vendor_4',
      name: 'Paradise Biryani',
      email: 'paradise@biryani.com',
      password: 'paradise123',
      type: 'vendor' as const,
      business: 'Paradise Biryani',
      avatar: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=100'
    }
  ],
  users: [
    {
      id: 'user_1',
      name: 'John Doe',
      email: 'john@example.com',
      password: 'john123',
      type: 'user' as const,
      avatar: 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=100'
    },
    {
      id: 'user_2',
      name: 'Sarah Wilson',
      email: 'sarah@example.com',
      password: 'sarah123',
      type: 'user' as const,
      avatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=100'
    }
  ]
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  // Check for persisted user on component mount
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        console.error('Error parsing saved user:', error);
        localStorage.removeItem('user');
      }
    }
  }, []);

  const login = async (email: string, password: string, type: 'user' | 'vendor'): Promise<boolean> => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Check dummy accounts
    const accounts = type === 'vendor' ? DUMMY_ACCOUNTS.vendors : DUMMY_ACCOUNTS.users;
    const account = accounts.find(acc => acc.email === email && acc.password === password);
    
    if (account) {
      const userData = {
        id: account.id,
        name: account.name,
        email: account.email,
        type: account.type,
        avatar: account.avatar,
        business: 'business' in account ? account.business : undefined
      };
      setUser(userData);
      
      // Store user data in localStorage for persistence
      localStorage.setItem('user', JSON.stringify(userData));
      return true;
    }
    
    // Fallback for any other credentials (for testing)
    const mockUser: User = {
      id: Date.now().toString(),
      name: type === 'vendor' ? 'Local Business Owner' : 'John Doe',
      email,
      type,
      avatar: `https://images.pexels.com/photos/${type === 'vendor' ? '3184460' : '1043471'}/pexels-photo-${type === 'vendor' ? '3184460' : '1043471'}.jpeg?auto=compress&cs=tinysrgb&w=100`
    };
    
    setUser(mockUser);
    localStorage.setItem('user', JSON.stringify(mockUser));
    return true;
  };

  const register = async (name: string, email: string, password: string, type: 'user' | 'vendor'): Promise<boolean> => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const mockUser: User = {
      id: Date.now().toString(),
      name,
      email,
      type,
      avatar: `https://images.pexels.com/photos/${type === 'vendor' ? '3184460' : '1043471'}/pexels-photo-${type === 'vendor' ? '3184460' : '1043471'}.jpeg?auto=compress&cs=tinysrgb&w=100`
    };
    
    setUser(mockUser);
    localStorage.setItem('user', JSON.stringify(mockUser));
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{
      user,
      login,
      register,
      logout,
      isAuthenticated: !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};