import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

interface Location {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  category: string;
  status: 'active' | 'inactive';
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image?: string;
  status: 'active' | 'inactive';
  stock: number;
  locationId?: string;
}

interface UseRealTimeMapProps {
  locations: Location[];
  products: Product[];
  onLocationsChange?: (locations: Location[]) => void;
  onProductsChange?: (products: Product[]) => void;
}

interface UseRealTimeMapReturn {
  locations: Location[];
  products: Product[];
  addLocation: (location: Omit<Location, 'id'>) => void;
  updateLocation: (id: string, updates: Partial<Location>) => void;
  deleteLocation: (id: string) => void;
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  isConnected: boolean;
}

export const useRealTimeMap = ({
  initialLocations = [],
  initialProducts = [],
  onLocationsChange,
  onProductsChange
}: {
  initialLocations?: Location[];
  initialProducts?: Product[];
  onLocationsChange?: (locations: Location[]) => void;
  onProductsChange?: (products: Product[]) => void;
}): UseRealTimeMapReturn => {
  const { user } = useAuth();
  const [locations, setLocations] = useState<Location[]>(initialLocations);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [isConnected, setIsConnected] = useState(false);

  // Simulate WebSocket connection for real-time updates
  useEffect(() => {
    if (!user || user.type !== 'vendor') return;

    // Simulate connection
    setIsConnected(true);
    
    // Simulate real-time updates every 30 seconds
    const interval = setInterval(() => {
      // In a real app, this would receive updates from WebSocket
      console.log('Real-time map data updated');
      
      // Notify parent components of changes
      onLocationsChange?.(locations);
      onProductsChange?.(products);
    }, 30000);

    return () => {
      clearInterval(interval);
      setIsConnected(false);
    };
  }, [user, locations, products, onLocationsChange, onProductsChange]);

  // Location management functions
  const addLocation = useCallback((locationData: Omit<Location, 'id'>) => {
    const newLocation: Location = {
      ...locationData,
      id: `loc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
    setLocations(prev => {
      const updated = [...prev, newLocation];
      onLocationsChange?.(updated);
      return updated;
    });
  }, [onLocationsChange]);

  const updateLocation = useCallback((id: string, updates: Partial<Location>) => {
    setLocations(prev => {
      const updated = prev.map(loc => 
        loc.id === id ? { ...loc, ...updates } : loc
      );
      onLocationsChange?.(updated);
      return updated;
    });
  }, [onLocationsChange]);

  const deleteLocation = useCallback((id: string) => {
    setLocations(prev => {
      const updated = prev.filter(loc => loc.id !== id);
      onLocationsChange?.(updated);
      return updated;
    });
    
    // Also remove products from this location
    setProducts(prev => {
      const updated = prev.filter(prod => prod.locationId !== id);
      onProductsChange?.(updated);
      return updated;
    });
  }, [onLocationsChange, onProductsChange]);

  // Product management functions
  const addProduct = useCallback((productData: Omit<Product, 'id'>) => {
    const newProduct: Product = {
      ...productData,
      id: `prod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
    setProducts(prev => {
      const updated = [...prev, newProduct];
      onProductsChange?.(updated);
      return updated;
    });
  }, [onProductsChange]);

  const updateProduct = useCallback((id: string, updates: Partial<Product>) => {
    setProducts(prev => {
      const updated = prev.map(prod => 
        prod.id === id ? { ...prod, ...updates } : prod
      );
      onProductsChange?.(updated);
      return updated;
    });
  }, [onProductsChange]);

  const deleteProduct = useCallback((id: string) => {
    setProducts(prev => {
      const updated = prev.filter(prod => prod.id !== id);
      onProductsChange?.(updated);
      return updated;
    });
  }, [onProductsChange]);

  // Sync with external changes
  useEffect(() => {
    setLocations(initialLocations);
  }, [initialLocations]);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  return {
    locations,
    products,
    addLocation,
    updateLocation,
    deleteLocation,
    addProduct,
    updateProduct,
    deleteProduct,
    isConnected
  };
};
