import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Coffee, ShoppingBag, Wrench, Heart, Car, Utensils, 
  Shirt, Home, Smartphone, Star, MapPin, Clock, Loader2, 
  Database
} from 'lucide-react';
import { DynamoDBClient, ScanCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';

console.log('AWS Region:', import.meta.env.VITE_AWS_REGION);
console.log('Access Key exists:', !!import.meta.env.VITE_AWS_ACCESS_KEY_ID);
console.log('Secret Key exists:', !!import.meta.env.VITE_AWS_SECRET_ACCESS_KEY);

// Types for our data
interface Vendor {
  vendor_id: string;
  name: string;
  category: string;
  rating: number;
  review_count?: number;
  address: string;
  phone?: string;
  website?: string;
  description?: string;
  images?: string[];
  area?: string;
  hours?: {
    [key: string]: string;
  };
  featured?: boolean;
  distance?: string;
  coordinates?: { lat: number; lng: number };
  source?: 'database';
  isPrimary?: boolean;
}

interface CategoryInfo {
  id: string;
  name: string;
  icon: React.ElementType;
  color: string;
  count: number;
  description: string;
  defaultImage: string;
}

// Initialize DynamoDB client
const dynamoClient = new DynamoDBClient({
  region: import.meta.env.VITE_AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: import.meta.env.VITE_AWS_ACCESS_KEY_ID || '',
    secretAccessKey: import.meta.env.VITE_AWS_SECRET_ACCESS_KEY || '',
  },
});

console.log('DynamoDB client initialized for Categories page');

const Categories: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [dbVendors, setDbVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Static category configuration with specific default images
  const categoryConfig: CategoryInfo[] = [
    {
      id: 'food-dining',
      name: 'Food & Dining',
      icon: Utensils,
      color: 'bg-red-500',
      count: 0,
      description: 'Restaurants, cafes, street food',
      defaultImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80'
    },
    {
      id: 'retail-shopping',
      name: 'Retail & Shopping',
      icon: ShoppingBag,
      color: 'bg-purple-500',
      count: 0,
      description: 'Stores, markets, boutiques',
      defaultImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=400&q=80'
    },
    {
      id: 'services',
      name: 'Services',
      icon: Wrench,
      color: 'bg-blue-500',
      count: 0,
      description: 'Repair, maintenance, professional',
      defaultImage: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=400&q=80'
    },
    {
      id: 'health-wellness',
      name: 'Health & Wellness',
      icon: Heart,
      color: 'bg-emerald-500',
      count: 0,
      description: 'Medical, fitness, beauty',
      defaultImage: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=400&q=80'
    },
    {
      id: 'automotive',
      name: 'Automotive',
      icon: Car,
      color: 'bg-orange-500',
      count: 0,
      description: 'Car repair, parts, services',
      defaultImage: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=400&q=80'
    },
    {
      id: 'fashion-clothing',
      name: 'Fashion & Clothing',
      icon: Shirt,
      color: 'bg-pink-500',
      count: 0,
      description: 'Clothing, accessories, tailoring',
      defaultImage: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=400&q=80'
    },
    {
      id: 'home-garden',
      name: 'Home & Garden',
      icon: Home,
      color: 'bg-green-500',
      count: 0,
      description: 'Furniture, plants, home improvement',
      defaultImage: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=400&q=80'
    },
    {
      id: 'electronics',
      name: 'Electronics',
      icon: Smartphone,
      color: 'bg-indigo-500',
      count: 0,
      description: 'Gadgets, repair, accessories',
      defaultImage: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=400&q=80'
    }
  ];

  const [categories, setCategories] = useState<CategoryInfo[]>(categoryConfig);

  // Function to get category-specific default image
  const getCategoryImage = (vendorCategory: string): string => {
    const matchedCategory = categories.find(category => 
      vendorCategory.toLowerCase().includes(category.name.toLowerCase()) ||
      category.name.toLowerCase().includes(vendorCategory.toLowerCase())
    );
    
    return matchedCategory?.defaultImage || 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=400&q=80';
  };

  // Fetch vendors from DynamoDB - DATABASE ONLY
  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const command = new ScanCommand({
          TableName: 'vendors',
        });
        const response = await dynamoClient.send(command);
        
        if (response.Items) {
          const vendorsData = response.Items.map(item => {
            const vendor = unmarshall(item) as Vendor;
            return {
              ...vendor,
              source: 'database',
              isPrimary: true
            };
          });
          
          setDbVendors(vendorsData);
          
          // Update category counts based ONLY on DB data
          const updatedCategories = categoryConfig.map(category => ({
            ...category,
            count: vendorsData.filter(vendor => 
              vendor.category.toLowerCase().includes(category.name.toLowerCase()) ||
              category.name.toLowerCase().includes(vendor.category.toLowerCase())
            ).length
          }));
          setCategories(updatedCategories);
        }
      } catch (err) {
        console.error('Error fetching vendors:', err);
        setError('Failed to load businesses. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchVendors();
  }, []);

  // Filter vendors by selected category - DATABASE VENDORS ONLY
  const filteredVendors = selectedCategory
    ? dbVendors.filter(vendor => {
        const selectedCategoryName = categories.find(cat => cat.id === selectedCategory)?.name;
        return selectedCategoryName && (
          vendor.category.toLowerCase().includes(selectedCategoryName.toLowerCase()) ||
          selectedCategoryName.toLowerCase().includes(vendor.category.toLowerCase())
        );
      })
    : dbVendors;

  // Featured vendors - ONLY from database
  const featuredVendors = dbVendors
    .filter(vendor => vendor.rating >= 4.7)
    .slice(0, 3);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          <span className="text-gray-600">Loading businesses...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Explore Business Categories
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-4">
              Discover local businesses organized by category. Find exactly what you're looking for.
            </p>
            
            {/* Database Status Display */}
            <div className="flex items-center justify-center space-x-2 text-sm">
              <div className="flex items-center text-emerald-600">
                <Database className="h-4 w-4 mr-2" />
                <span className="font-medium">{dbVendors.length} verified businesses loaded</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Categories Grid */}
        <section className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Browse by Category</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(
                  selectedCategory === category.id ? null : category.id
                )}
                className={`p-6 rounded-2xl text-left transition-all duration-300 transform hover:scale-105 ${
                  selectedCategory === category.id
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white hover:shadow-lg'
                }`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${
                  selectedCategory === category.id ? 'bg-white bg-opacity-20' : category.color
                }`}>
                  <category.icon className={`h-6 w-6 text-white`} />
                </div>
                <h3 className={`font-semibold mb-2 ${
                  selectedCategory === category.id ? 'text-white' : 'text-gray-900'
                }`}>
                  {category.name}
                </h3>
                <p className={`text-sm mb-2 ${
                  selectedCategory === category.id ? 'text-blue-100' : 'text-gray-600'
                }`}>
                  {category.description}
                </p>
                <span className={`text-sm font-medium ${
                  selectedCategory === category.id ? 'text-white' : 'text-blue-600'
                }`}>
                  {category.count} verified businesses
                </span>
              </button>
            ))}
          </div>
          {selectedCategory && (
            <div className="mt-6 text-center">
              <button
                onClick={() => setSelectedCategory(null)}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                Clear filter
              </button>
            </div>
          )}
        </section>

        {/* Featured Businesses - DATABASE ONLY */}
        {!selectedCategory && featuredVendors.length > 0 && (
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Featured Businesses</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {featuredVendors.map((vendor) => (
                <Link
                  key={vendor.vendor_id}
                  to={`/business/${vendor.vendor_id}`}
                  className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 overflow-hidden"
                >
                  <div className="relative">
                    <img
                      src={vendor.images?.[0] || getCategoryImage(vendor.category)}
                      alt={vendor.name}
                      className="w-full h-48 object-cover"
                    />
                    <div className="absolute top-4 left-4">
                      <span className="bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-sm font-medium">
                        Featured
                      </span>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                        {vendor.category}
                      </span>
                      <div className="flex items-center text-emerald-600 text-xs">
                        <Database className="h-3 w-3 mr-1" />
                        <span>Verified</span>
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {vendor.name}
                    </h3>
                    <p className="text-gray-600 mb-3">{vendor.address}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="flex items-center">
                          <Star className="h-4 w-4 text-yellow-400 fill-current" />
                          <span className="text-sm font-medium text-gray-900 ml-1">
                            {vendor.rating.toFixed(1)}
                          </span>
                          <span className="text-sm text-gray-500 ml-1">
                            ({vendor.review_count || 0})
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="h-3 w-3 mr-1" />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Business Listings - DATABASE ONLY */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              {selectedCategory 
                ? `${categories.find(cat => cat.id === selectedCategory)?.name} Businesses`
                : 'All Businesses'
              }
            </h2>
            <div className="flex items-center space-x-4 text-sm">
              <span className="text-emerald-600 font-medium flex items-center">
                <Database className="h-4 w-4 mr-1" />
                {filteredVendors.length} verified businesses
              </span>
            </div>
          </div>
          
          <div className="grid gap-6">
            {filteredVendors.map((vendor) => (
              <Link
                key={vendor.vendor_id}
                to={`/business/${vendor.vendor_id}`}
                className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 p-6 ring-2 ring-emerald-100"
              >
                <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-6">
                  <img
                    src={vendor.images?.[0] || getCategoryImage(vendor.category)}
                    alt={vendor.name}
                    className="w-full md:w-48 h-32 object-cover rounded-lg flex-shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-1">
                          {vendor.name}
                        </h3>
                        <p className="text-gray-600 mb-2">{vendor.address}</p>
                        {vendor.description && (
                          <p className="text-sm text-gray-500 mb-2 line-clamp-2">
                            {vendor.description}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end space-y-2">
                        <span className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full whitespace-nowrap">
                          {vendor.category}
                        </span>
                        <div className="flex items-center px-2 py-1 rounded text-xs bg-emerald-100 text-emerald-800">
                          <Database className="h-3 w-3 mr-1" />
                          <span>Verified</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <div className="flex items-center">
                        <Star className="h-4 w-4 text-yellow-400 fill-current mr-1" />
                        <span className="font-medium text-gray-900">
                          {vendor.rating.toFixed(1)}
                        </span>
                        <span className="text-gray-500 ml-1">
                          ({vendor.review_count || 0} reviews)
                        </span>
                      </div>
                      
                      <div className="flex items-center text-gray-500">
                        <Clock className="h-4 w-4 mr-1" />
                        <span>Open today</span>
                      </div>
                      
                      {vendor.area && (
                        <div className="flex items-center text-gray-500">
                          <span className="text-xs bg-gray-100 px-2 py-1 rounded-full">
                            {vendor.area}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          
          {filteredVendors.length === 0 && (
            <div className="text-center py-12">
              <Database className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-gray-900 mb-2">
                No verified businesses found
              </h3>
              <p className="text-gray-600">
                {selectedCategory 
                  ? 'Try selecting a different category or check back later.'
                  : 'No businesses available in the database at the moment. Check back later.'
                }
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Categories;
