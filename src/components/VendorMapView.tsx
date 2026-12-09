import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { MapPin, Package, Filter, Eye, EyeOff, Plus, Edit, Trash2, Star } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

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

interface VendorMapViewProps {
  locations: Location[];
  products: Product[];
  onLocationClick?: (location: Location) => void;
  onProductClick?: (product: Product) => void;
  onAddLocation?: () => void;
  onEditLocation?: (location: Location) => void;
  onDeleteLocation?: (locationId: string) => void;
}

// Custom icon for products
const createProductIcon = (category: string, stock: number) => {
  const color = stock > 10 ? 'green' : stock > 0 ? 'orange' : 'red';
  const size = '30px';
  
  return L.divIcon({
    html: `
      <div style="
        background-color: ${color};
        width: ${size};
        height: ${size};
        border-radius: 50%;
        border: 3px solid white;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        position: relative;
      ">
        <svg width="16" height="16" fill="white" viewBox="0 0 24 24">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
        <div style="
          position: absolute;
          bottom: -8px;
          right: -8px;
          background: white;
          border-radius: 50%;
          width: 16px;
          height: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: bold;
          color: ${color};
        ">${stock}</div>
      </div>
    `,
    className: 'custom-product-icon',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15]
  });
};

// Custom icon for locations
const createLocationIcon = (status: 'active' | 'inactive') => {
  const color = status === 'active' ? '#3B82F6' : '#9CA3AF';
  
  return L.divIcon({
    html: `
      <div style="
        background-color: ${color};
        width: 40px;
        height: 40px;
        border-radius: 50%;
        border: 3px solid white;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      ">
        <svg width="20" height="20" fill="white" viewBox="0 0 24 24">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
        </svg>
      </div>
    `,
    className: 'custom-location-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20]
  });
};

const VendorMapView: React.FC<VendorMapViewProps> = ({
  locations,
  products,
  onLocationClick,
  onProductClick,
  onAddLocation,
  onEditLocation,
  onDeleteLocation
}) => {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [showLocations, setShowLocations] = useState(true);
  const [showProducts, setShowProducts] = useState(true);
  const [mapCenter, setMapCenter] = useState<[number, number]>([17.3850, 78.4867]);
  const [mapZoom, setMapZoom] = useState(13);

  // Get all unique categories from both locations and products
  const allCategories = useMemo(() => {
    const locationCategories = locations.map(loc => loc.category);
    const productCategories = products.map(prod => prod.category);
    return [...new Set([...locationCategories, ...productCategories])];
  }, [locations, products]);

  // Filter locations and products based on selected categories
  const filteredLocations = useMemo(() => {
    if (selectedCategories.length === 0) return locations;
    return locations.filter(loc => selectedCategories.includes(loc.category));
  }, [locations, selectedCategories]);

  const filteredProducts = useMemo(() => {
    if (selectedCategories.length === 0) return products;
    return products.filter(prod => selectedCategories.includes(prod.category));
  }, [products, selectedCategories]);

  // Update map center when locations change
  useEffect(() => {
    if (locations.length > 0) {
      const avgLat = locations.reduce((sum, loc) => sum + loc.latitude, 0) / locations.length;
      const avgLng = locations.reduce((sum, loc) => sum + loc.longitude, 0) / locations.length;
      setMapCenter([avgLat, avgLng]);
    }
  }, [locations]);

  const handleCategoryToggle = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const clearFilters = () => {
    setSelectedCategories([]);
  };

  return (
    <div className="space-y-6">
      {/* Map Controls */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold text-gray-900">Your Business Map</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowLocations(!showLocations)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  showLocations 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {showLocations ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                Locations ({filteredLocations.length})
              </button>
              <button
                onClick={() => setShowProducts(!showProducts)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  showProducts 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {showProducts ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                Products ({filteredProducts.length})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={onAddLocation}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Location
            </button>
          </div>
        </div>

        {/* Category Filters */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center gap-4 mb-3">
            <Filter className="h-5 w-5 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Filter by Category:</span>
            {selectedCategories.length > 0 && (
              <button
                onClick={clearFilters}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Clear all
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {allCategories.map(category => (
              <button
                key={category}
                onClick={() => handleCategoryToggle(category)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  selectedCategories.includes(category)
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="h-96 w-full">
          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            style={{ height: '100%', width: '100%' }}
            key={`${mapCenter[0]}-${mapCenter[1]}-${mapZoom}`}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            
            {/* Location Markers */}
            {showLocations && filteredLocations.map(location => (
              <Marker
                key={`location-${location.id}`}
                position={[location.latitude, location.longitude]}
                icon={createLocationIcon(location.status)}
                eventHandlers={{
                  click: () => onLocationClick?.(location)
                }}
              >
                <Popup>
                  <div className="p-2 min-w-[200px]">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{location.name}</h3>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        location.status === 'active' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {location.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{location.address}</p>
                    <p className="text-sm text-blue-600 mb-3">{location.category}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => onEditLocation?.(location)}
                        className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs hover:bg-blue-200"
                      >
                        <Edit className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        onClick={() => onDeleteLocation?.(location.id)}
                        className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded text-xs hover:bg-red-200"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Product Markers - Show products near their locations */}
            {showProducts && filteredProducts.map(product => {
              // Find the location for this product or use a default location
              const location = locations.find(loc => loc.id === product.locationId) || locations[0];
              if (!location) return null;

              return (
                <Marker
                  key={`product-${product.id}`}
                  position={[location.latitude, location.longitude]}
                  icon={createProductIcon(product.category, product.stock)}
                  eventHandlers={{
                    click: () => onProductClick?.(product)
                  }}
                >
                  <Popup>
                    <div className="p-2 min-w-[200px]">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">{product.name}</h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          product.stock > 10 
                            ? 'bg-green-100 text-green-800'
                            : product.stock > 0 
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {product.stock} in stock
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{product.description}</p>
                      <p className="text-lg font-semibold text-blue-600 mb-2">₹{product.price.toLocaleString()}</p>
                      <p className="text-sm text-gray-500 mb-3">{product.category}</p>
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <MapPin className="h-3 w-3" />
                        <span>{location.name}</span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-sm font-medium text-gray-900 mb-3">Map Legend</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-xs font-medium text-gray-700 mb-2">Locations</h4>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-sm"></div>
                <span className="text-xs text-gray-600">Active Location</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-gray-400 rounded-full border-2 border-white shadow-sm"></div>
                <span className="text-xs text-gray-600">Inactive Location</span>
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-medium text-gray-700 mb-2">Products</h4>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm relative">
                  <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-white rounded-full text-[6px] flex items-center justify-center text-green-500 font-bold">5</div>
                </div>
                  <span className="text-xs text-gray-600">Good Stock (&gt;10)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-orange-500 rounded-full border-2 border-white shadow-sm relative">
                  <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-white rounded-full text-[6px] flex items-center justify-center text-orange-500 font-bold">3</div>
                </div>
                <span className="text-xs text-gray-600">Low Stock (1-10)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-sm relative">
                  <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-white rounded-full text-[6px] flex items-center justify-center text-red-500 font-bold">0</div>
                </div>
                <span className="text-xs text-gray-600">Out of Stock</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorMapView;
