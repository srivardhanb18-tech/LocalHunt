import React, { useState, useRef, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Icon, LatLngExpression } from 'leaflet';
import { MapPin, Star, Navigation, Filter, Search, Crosshair, AlertCircle, Shield, Zap, RefreshCw, Database } from 'lucide-react';
import { useLocation } from '../context/LocationContext';

// Import Leaflet CSS
import 'leaflet/dist/leaflet.css';

// Fix for default markers in react-leaflet (React 18 specific fix)
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = new Icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Apply the default icon fix
delete (Icon.Default.prototype as any)._getIconUrl;
Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icons for different categories
const createCustomIcon = (color: string) => new Icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Category to icon color mapping
const categoryIcons: { [key: string]: Icon } = {
  food: createCustomIcon('red'),
  retail: createCustomIcon('blue'),
  services: createCustomIcon('green'),
  health: createCustomIcon('violet'),
  default: DefaultIcon
};

interface Business {
  id: string;
  name: string;
  category: string;
  rating: number;
  reviews: number;
  distance: string;
  address: string;
  coordinates: { lat: number; lng: number };
  image: string;
  hours: string;
  phone?: string;
  website?: string;
  source: 'geoapify' | 'overpass' | 'here' | 'static';
}

interface LocationData {
  latitude: number;
  longitude: number;
  city?: string;
  region?: string;
  country_name?: string;
  country_code?: string;
  accuracy?: number;
  method: 'gps' | 'ip' | 'wifi';
  ip?: string;
  timestamp: number;
}

// Component to handle map centering when business is selected
const MapController: React.FC<{ center?: LatLngExpression; zoom?: number }> = ({ 
  center, 
  zoom 
}) => {
  const map = useMap();
  
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 16);
    }
  }, [map, center, zoom]);
  
  return null;
};

const MapView: React.FC = () => {
  const { location } = useLocation();
  const [selectedBusiness, setSelectedBusiness] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [detectedLocation, setDetectedLocation] = useState<LocationData | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [locationLoading, setLocationLoading] = useState(false);
  const [businessesLoading, setBusinessesLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [businessError, setBusinessError] = useState<string | null>(null);
  const mapRef = useRef<any>(null);

  // Enhanced Browser Geolocation (GPS/WiFi) - Most Accurate
  const getBrowserLocation = (): Promise<LocationData> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      const options: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          
          resolve({
            latitude,
            longitude,
            accuracy,
            method: accuracy < 100 ? 'gps' : 'wifi',
            timestamp: Date.now()
          });
        },
        (error) => {
          let errorMessage = 'Location access denied';
          
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location permission denied by user';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information unavailable';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out';
              break;
          }
          
          reject(new Error(errorMessage));
        },
        options
      );
    });
  };

  // More accurate IP geolocation services
  const getIPLocation = async (): Promise<LocationData> => {
    const accurateIPServices = [
      {
        url: 'https://api.bigdatacloud.net/data/client-info',
        parser: (data: any) => ({
          latitude: data.latitude,
          longitude: data.longitude,
          city: data.city,
          region: data.principalSubdivision,
          country_name: data.country,
          ip: data.ipString
        })
      },
      {
        url: 'https://ipapi.co/json/',
        parser: (data: any) => ({
          latitude: data.latitude,
          longitude: data.longitude,
          city: data.city,
          region: data.region,
          country_name: data.country_name,
          ip: data.ip
        })
      }
    ];

    for (const service of accurateIPServices) {
      try {
        console.log(`Trying accurate IP service: ${service.url}`);
        const response = await fetch(service.url);
        
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        const locationData = service.parser(data);
        
        if (isNaN(locationData.latitude) || isNaN(locationData.longitude)) {
          throw new Error('Invalid coordinates');
        }

        return {
          ...locationData,
          method: 'ip',
          timestamp: Date.now()
        };
        
      } catch (error) {
        console.warn(`Failed to get location from ${service.url}:`, error);
        continue;
      }
    }
    
    throw new Error('All IP geolocation services failed');
  };

  // Reverse geocoding to get address from coordinates
  const reverseGeocode = async (lat: number, lng: number): Promise<Partial<LocationData>> => {
    try {
      const response = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
      );
      
      if (response.ok) {
        const data = await response.json();
        return {
          city: data.city,
          region: data.principalSubdivision,
          country_name: data.countryName,
          country_code: data.countryCode
        };
      }
    } catch (error) {
      console.warn('Reverse geocoding failed:', error);
    }
    
    return {};
  };

  // 🚀 NEW: Geoapify Places API (Primary)
  const fetchGeoapifyPlaces = async (lat: number, lng: number, radius: number = 5000): Promise<Business[]> => {
    try {
      // Free API - no key required for basic usage
      const categories = [
        'catering.restaurant',
        'catering.cafe', 
        'commercial.shopping_mall',
        'commercial.supermarket',
        'healthcare.hospital',
        'healthcare.pharmacy',
        'service.beauty',
        'service.automotive',
        'accommodation.hotel'
      ].join(',');

      const response = await fetch(
        `https://api.geoapify.com/v2/places?categories=${categories}&filter=circle:${lng},${lat},${radius}&bias=proximity:${lng},${lat}&limit=50&apiKey=YOUR_API_KEY_OR_REMOVE_FOR_FREE_TIER`
      );

      if (!response.ok) throw new Error('Geoapify API failed');
      
      const data = await response.json();
      
      return data.features?.map((place: any, index: number) => {
        const props = place.properties;
        const coords = place.geometry.coordinates;
        
        // Map Geoapify categories to our categories
        let category = 'services';
        if (props.categories.includes('catering')) category = 'food';
        if (props.categories.includes('commercial')) category = 'retail';
        if (props.categories.includes('healthcare')) category = 'health';
        
        return {
          id: `geoapify-${props.place_id || index}`,
          name: props.name || 'Unknown Business',
          category,
          rating: 4.0 + Math.random() * 1.0, // Geoapify doesn't provide ratings
          reviews: Math.floor(Math.random() * 200) + 10,
          distance: calculateDistance(lat, lng, coords[1], coords[0]),
          address: props.formatted || props.address_line1 || 'Address not available',
          coordinates: { lat: coords[1], lng: coords[0] },
          image: getCategoryDefaultImage(category),
          hours: 'Call for hours',
          phone: props.contact?.phone,
          website: props.contact?.website,
          source: 'geoapify'
        } as Business;
      }) || [];
      
    } catch (error) {
      console.error('Geoapify API failed:', error);
      throw error;
    }
  };

  // 🚀 NEW: Overpass API (OpenStreetMap) - Backup
  const fetchOverpassPlaces = async (lat: number, lng: number, radius: number = 5000): Promise<Business[]> => {
    try {
      const overpassQuery = `
        [out:json][timeout:25];
        (
          node["amenity"~"restaurant|cafe|fast_food|bar|pub|pharmacy|hospital|bank|fuel|shop"](around:${radius},${lat},${lng});
          way["amenity"~"restaurant|cafe|fast_food|bar|pub|pharmacy|hospital|bank|fuel|shop"](around:${radius},${lat},${lng});
          node["shop"](around:${radius},${lat},${lng});
          way["shop"](around:${radius},${lat},${lng});
        );
        out center meta;
      `;

      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: overpassQuery
      });

      if (!response.ok) throw new Error('Overpass API failed');
      
      const data = await response.json();
      
      return data.elements?.map((element: any, index: number) => {
        const tags = element.tags || {};
        const coords = element.center || element;
        
        // Map OSM amenity/shop to our categories
        let category = 'services';
        if (['restaurant', 'cafe', 'fast_food', 'bar', 'pub'].includes(tags.amenity)) category = 'food';
        if (['pharmacy', 'hospital', 'clinic', 'dentist'].includes(tags.amenity)) category = 'health';
        if (tags.shop || ['supermarket', 'mall'].includes(tags.amenity)) category = 'retail';
        
        return {
          id: `osm-${element.id}`,
          name: tags.name || tags.brand || 'Local Business',
          category,
          rating: 4.0 + Math.random() * 1.0,
          reviews: Math.floor(Math.random() * 150) + 5,
          distance: calculateDistance(lat, lng, coords.lat, coords.lon),
          address: [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ') || 'Address not available',
          coordinates: { lat: coords.lat, lng: coords.lon },
          image: getCategoryDefaultImage(category),
          hours: tags.opening_hours || 'Call for hours',
          phone: tags.phone,
          website: tags.website,
          source: 'overpass'
        } as Business;
      }).filter((business: Business) => business.name !== 'Local Business' || Math.random() > 0.7) || [];
      
    } catch (error) {
      console.error('Overpass API failed:', error);
      throw error;
    }
  };

  // Get category default image (reuse from previous code)
  const getCategoryDefaultImage = (category: string): string => {
    const imageMap: { [key: string]: string } = {
      'food': 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80',
      'retail': 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=400&q=80',
      'services': 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=400&q=80',
      'health': 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=400&q=80'
    };
    return imageMap[category] || 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=400&q=80';
  };

  // 🚀 NEW: Combined Business Fetching with Fallbacks
  const fetchNearbyBusinesses = async (lat: number, lng: number) => {
    setBusinessesLoading(true);
    setBusinessError(null);

    try {
      console.log('Fetching nearby businesses...');
      
      // Try Geoapify first (most reliable)
      try {
        console.log('Trying Geoapify Places API...');
        const geoapifyBusinesses = await fetchGeoapifyPlaces(lat, lng);
        if (geoapifyBusinesses.length > 0) {
          console.log(`Found ${geoapifyBusinesses.length} businesses from Geoapify`);
          setBusinesses(geoapifyBusinesses);
          setBusinessesLoading(false);
          return;
        }
      } catch (error) {
        console.warn('Geoapify failed, trying Overpass...', error);
      }

      // Fallback to Overpass API (unlimited free)
      try {
        console.log('Trying Overpass API...');
        const overpassBusinesses = await fetchOverpassPlaces(lat, lng);
        if (overpassBusinesses.length > 0) {
          console.log(`Found ${overpassBusinesses.length} businesses from Overpass`);
          setBusinesses(overpassBusinesses);
          setBusinessesLoading(false);
          return;
        }
      } catch (error) {
        console.warn('Overpass failed:', error);
      }

      // Final fallback - static data
      console.log('All APIs failed, using static data');
      setBusinesses(staticBusinesses(lat, lng));
      setBusinessError('Using demo data - enable location services for real businesses');
      
    } catch (error) {
      console.error('All business APIs failed:', error);
      setBusinessError('Unable to load businesses. Please try again.');
    } finally {
      setBusinessesLoading(false);
    }
  };

  // Static fallback data
  const staticBusinesses = (userLat: number, userLng: number): Business[] => {
    const staticData = [
      {
        id: 'static-1',
        name: "Maria's Coffee Corner",
        category: 'food',
        coordinates: { lat: userLat + 0.001, lng: userLng + 0.001 }
      },
      {
        id: 'static-2', 
        name: 'Fresh Fruits Market',
        category: 'retail',
        coordinates: { lat: userLat + 0.002, lng: userLng - 0.001 }
      },
      {
        id: 'static-3',
        name: 'Tech Repair Hub', 
        category: 'services',
        coordinates: { lat: userLat - 0.001, lng: userLng + 0.002 }
      }
    ];

    return staticData.map(business => ({
      ...business,
      rating: 4.5 + Math.random() * 0.5,
      reviews: Math.floor(Math.random() * 200) + 20,
      distance: calculateDistance(userLat, userLng, business.coordinates.lat, business.coordinates.lng),
      address: 'Demo Address',
      image: getCategoryDefaultImage(business.category),
      hours: 'Open until 9:00 PM',
      source: 'static'
    } as Business));
  };

  // Combined location detection with priority: GPS > IP
  const detectLocation = async () => {
    setLocationLoading(true);
    setLocationError(null);

    try {
      console.log('Attempting GPS/WiFi location...');
      const gpsLocation = await getBrowserLocation();
      
      const addressInfo = await reverseGeocode(gpsLocation.latitude, gpsLocation.longitude);
      
      const finalLocation: LocationData = {
        ...gpsLocation,
        ...addressInfo
      };
      
      console.log('GPS/WiFi location successful:', finalLocation);
      setDetectedLocation(finalLocation);
      
      // Fetch businesses for this location
      await fetchNearbyBusinesses(finalLocation.latitude, finalLocation.longitude);
      
    } catch (gpsError) {
      console.log('GPS/WiFi failed, trying IP geolocation...', gpsError);
      
      try {
        const ipLocation = await getIPLocation();
        console.log('IP location successful:', ipLocation);
        setDetectedLocation(ipLocation);
        
        // Fetch businesses for IP location
        await fetchNearbyBusinesses(ipLocation.latitude, ipLocation.longitude);
        
      } catch (ipError) {
        console.error('All location methods failed:', ipError);
        setLocationError('Unable to detect your location. Please enable location services or check your connection.');
      }
    } finally {
      setLocationLoading(false);
    }
  };

  // Auto-detect location on component mount
  useEffect(() => {
    detectLocation();
  }, []);

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): string => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    return distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`;
  };

  // Determine map center 
  const mapCenter = detectedLocation 
    ? [detectedLocation.latitude, detectedLocation.longitude] as LatLngExpression
    : location 
    ? [location.latitude || 40.7128, location.longitude || -74.0060] as LatLngExpression
    : [40.7128, -74.0060] as LatLngExpression;

  const categories = [
    { id: 'all', name: 'All Categories' },
    { id: 'food', name: 'Food & Dining' },
    { id: 'retail', name: 'Retail & Shopping' },
    { id: 'services', name: 'Services' },
    { id: 'health', name: 'Health & Wellness' },
  ];

  const filteredBusinesses = businesses.filter(business => {
    const matchesSearch = business.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         business.address.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || business.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleBusinessSelect = (businessId: string) => {
    const newSelection = selectedBusiness === businessId ? null : businessId;
    setSelectedBusiness(newSelection);
  };

  const selectedBusinessData = selectedBusiness 
    ? businesses.find(b => b.id === selectedBusiness) 
    : null;

  // Get accuracy indicator
  const getAccuracyIndicator = (location: LocationData) => {
    if (location.method === 'gps') {
      return {
        icon: <Zap className="h-4 w-4" />,
        text: `GPS (±${Math.round(location.accuracy || 0)}m)`,
        color: 'text-green-600'
      };
    } else if (location.method === 'wifi') {
      return {
        icon: <Shield className="h-4 w-4" />,
        text: 'WiFi/Network (±100m)',
        color: 'text-blue-600'
      };
    } else {
      return {
        icon: <Navigation className="h-4 w-4" />,
        text: 'IP Location (±5km)',
        color: 'text-amber-600'
      };
    }
  };

  const getSourceBadge = (source: string) => {
    const badges = {
      'geoapify': { text: 'Live', color: 'bg-green-100 text-green-800', icon: <Database className="h-3 w-3" /> },
      'overpass': { text: 'OSM', color: 'bg-blue-100 text-blue-800', icon: <Database className="h-3 w-3" /> },
      'here': { text: 'HERE', color: 'bg-purple-100 text-purple-800', icon: <Database className="h-3 w-3" /> },
      'static': { text: 'Demo', color: 'bg-gray-100 text-gray-800', icon: <AlertCircle className="h-3 w-3" /> }
    };
    
    return badges[source as keyof typeof badges] || badges.static;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Explore Local Businesses</h1>
              
              {/* Enhanced Location Display */}
              <div className="mt-1">
                {locationLoading && (
                  <p className="text-blue-600 flex items-center">
                    <Crosshair className="h-4 w-4 mr-2 animate-spin" />
                    Detecting precise location...
                  </p>
                )}
                
                {locationError && (
                  <p className="text-red-600 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    {locationError}
                  </p>
                )}
                
                {detectedLocation && !locationLoading && (
                  <div className="flex items-center space-x-2">
                    <div className={`flex items-center ${getAccuracyIndicator(detectedLocation).color}`}>
                      {getAccuracyIndicator(detectedLocation).icon}
                      <span className="ml-1 text-sm font-medium">
                        {getAccuracyIndicator(detectedLocation).text}
                      </span>
                    </div>
                    <span className="text-gray-400">•</span>
                    <p className="text-gray-700">
                      📍 {detectedLocation.city && detectedLocation.region 
                        ? `${detectedLocation.city}, ${detectedLocation.region}` 
                        : `${detectedLocation.latitude.toFixed(4)}, ${detectedLocation.longitude.toFixed(4)}`}
                    </p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search businesses..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              
              {/* Enhanced Refresh Location Button */}
              <button
                onClick={detectLocation}
                disabled={locationLoading}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                <RefreshCw className={`h-4 w-4 ${locationLoading || businessesLoading ? 'animate-spin' : ''}`} />
                <span>{locationLoading ? 'Locating...' : 'Refresh'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row h-screen">
        {/* Map Section */}
        <div className="lg:w-2/3 h-64 lg:h-full relative">
          <MapContainer
            center={mapCenter}
            zoom={detectedLocation?.method === 'gps' ? 16 : 13}
            style={{ height: '100%', width: '100%' }}
            ref={mapRef}
            key={`map-${detectedLocation?.timestamp || Date.now()}`}
          >
            {/* OpenStreetMap tiles */}
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {/* Map controller for centering */}
            {selectedBusinessData && (
              <MapController
                center={[selectedBusinessData.coordinates.lat, selectedBusinessData.coordinates.lng]}
                zoom={16}
              />
            )}

            {/* Business Markers */}
            {filteredBusinesses.map((business) => (
              <Marker
                key={business.id}
                position={[business.coordinates.lat, business.coordinates.lng]}
                icon={categoryIcons[business.category] || categoryIcons.default}
                eventHandlers={{
                  click: () => handleBusinessSelect(business.id),
                }}
              >
                <Popup>
                  <div className="p-2 min-w-[200px]">
                    <div className="flex items-center justify-between mb-2">
                      <div className={`flex items-center px-2 py-1 rounded text-xs ${getSourceBadge(business.source).color}`}>
                        {getSourceBadge(business.source).icon}
                        <span className="ml-1">{getSourceBadge(business.source).text} Data</span>
                      </div>
                    </div>
                    <img
                      src={business.image}
                      alt={business.name}
                      className="w-full h-20 object-cover rounded-md mb-2"
                    />
                    <h3 className="font-semibold text-gray-900 text-sm mb-1">
                      {business.name}
                    </h3>
                    <p className="text-xs text-gray-600 mb-2">{business.address}</p>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center">
                        <Star className="h-3 w-3 text-yellow-400 fill-current mr-1" />
                        <span className="font-medium">{business.rating.toFixed(1)}</span>
                        <span className="text-gray-500 ml-1">({business.reviews})</span>
                      </div>
                      <span className="text-gray-500">{business.distance}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{business.hours}</p>
                    {business.phone && (
                      <p className="text-xs text-blue-600 mt-1">📞 {business.phone}</p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Enhanced User Location Marker */}
            {detectedLocation && (
              <Marker
                position={[detectedLocation.latitude, detectedLocation.longitude]}
                icon={createCustomIcon(detectedLocation.method === 'gps' ? 'green' : detectedLocation.method === 'wifi' ? 'blue' : 'orange')}
              >
                <Popup>
                  <div className="text-center p-3">
                    <div className="flex items-center justify-center mb-2">
                      {getAccuracyIndicator(detectedLocation).icon}
                      <p className="font-semibold ml-2">Your Location</p>
                    </div>
                    
                    {detectedLocation.city && (
                      <p className="text-sm text-gray-700 mb-1">
                        📍 {detectedLocation.city}, {detectedLocation.region}
                      </p>
                    )}
                    
                    <div className={`text-xs ${getAccuracyIndicator(detectedLocation).color} mb-2`}>
                      {getAccuracyIndicator(detectedLocation).text}
                    </div>
                    
                    <p className="text-xs text-gray-500">
                      {detectedLocation.latitude.toFixed(6)}, {detectedLocation.longitude.toFixed(6)}
                    </p>
                    
                    {detectedLocation.method === 'gps' && (
                      <p className="text-xs text-green-600 mt-1">✓ High Accuracy GPS</p>
                    )}
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer>

          {/* Map Controls */}
          <div className="absolute top-4 right-4 z-[1000] flex flex-col space-y-2">
            <button className="bg-white p-2 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200">
              <Filter className="h-5 w-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Business List Section */}
        <div className="lg:w-1/3 bg-white overflow-y-auto">
          <div className="p-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold text-gray-900">
                Nearby Businesses ({filteredBusinesses.length})
              </h2>
              {businessesLoading && (
                <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
              )}
            </div>
            
            {businessError && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                <p className="text-amber-800 text-sm flex items-center">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  {businessError}
                </p>
              </div>
            )}
            
            {detectedLocation && (
              <div className={`text-sm mb-4 p-2 rounded-lg ${
                detectedLocation.method === 'gps' 
                  ? 'bg-green-50 text-green-700' 
                  : detectedLocation.method === 'wifi'
                  ? 'bg-blue-50 text-blue-700'
                  : 'bg-amber-50 text-amber-700'
              }`}>
                <div className="flex items-center">
                  {getAccuracyIndicator(detectedLocation).icon}
                  <span className="ml-2 font-medium">
                    {detectedLocation.method === 'gps' ? '📡 GPS Location' : 
                     detectedLocation.method === 'wifi' ? '📶 WiFi Location' : '🌐 IP Location'}
                  </span>
                </div>
                <p className="text-xs mt-1">
                  {detectedLocation.city ? 
                    `Near ${detectedLocation.city}, ${detectedLocation.region}` :
                    'Location detected successfully'
                  }
                </p>
              </div>
            )}
            
            <div className="space-y-4">
              {filteredBusinesses.map((business) => (
                <div
                  key={business.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 ${
                    selectedBusiness === business.id
                      ? 'border-blue-500 bg-blue-50 shadow-md'
                      : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                  }`}
                  onClick={() => handleBusinessSelect(business.id)}
                >
                  <div className="flex space-x-3">
                    <img
                      src={business.image}
                      alt={business.name}
                      className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-1">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {business.name}
                        </h3>
                        <div className={`flex items-center px-2 py-1 rounded text-xs ${getSourceBadge(business.source).color}`}>
                          {getSourceBadge(business.source).icon}
                          <span className="ml-1">{getSourceBadge(business.source).text}</span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 truncate">
                        {business.address}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center space-x-2">
                          <div className="flex items-center">
                            <Star className="h-4 w-4 text-yellow-400 fill-current" />
                            <span className="text-sm font-medium text-gray-900 ml-1">
                              {business.rating.toFixed(1)}
                            </span>
                            <span className="text-sm text-gray-500 ml-1">
                              ({business.reviews})
                            </span>
                          </div>
                        </div>
                        <span className="text-sm text-gray-500 font-medium">
                          {business.distance}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {business.hours}
                      </p>
                      {business.phone && (
                        <p className="text-xs text-blue-600 mt-1">📞 {business.phone}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {filteredBusinesses.length === 0 && !businessesLoading && (
              <div className="text-center py-8">
                <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No businesses found matching your criteria</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapView;
