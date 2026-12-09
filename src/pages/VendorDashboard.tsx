import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useMessaging } from '../context/MessagingContext';
import { MapPin, Package, MessageSquare, Star, Settings, Plus, Trash2, Edit, Eye, MessageCircle, Map } from 'lucide-react';
import LocationModal from '../components/LocationModal';
import ProductModal from '../components/ProductModal';
import ProductEditModal from '../components/ProductEditModal';
import VendorMessaging from '../components/VendorMessaging';
import ReviewResponseModal from '../components/ReviewResponseModal';
import VendorMapView from '../components/VendorMapView';
import RealTimeNotification, { useNotifications } from '../components/RealTimeNotification';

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

interface Review {
  id: string;
  userName: string;
  userAvatar: string;
  rating: number;
  comment: string;
  timestamp: string;
  helpful: number;
  response?: {
    text: string;
    timestamp: string;
  };
}

const VendorDashboard: React.FC = () => {
  const { user } = useAuth();
  const { conversations, sendMessage, markAsRead } = useMessaging();
  const {
    notifications,
    removeNotification,
    notifyLocationAdded,
    notifyProductAdded,
    notifyLowStock,
    notifyOutOfStock
  } = useNotifications();
  
  const [activeTab, setActiveTab] = useState<'overview' | 'locations' | 'products' | 'reviews' | 'messages' | 'map'>('overview');
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showProductEdit, setShowProductEdit] = useState(false);
  const [showReviewResponse, setShowReviewResponse] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);

  // Mock data - in real app, this would come from API
  const [locations, setLocations] = useState<Location[]>([
    {
      id: '1',
      name: 'Main Store',
      address: '123 Main Street, Hyderabad',
      latitude: 17.3850,
      longitude: 78.4867,
      category: 'Electronics',
      status: 'active'
    },
    {
      id: '2',
      name: 'Branch Store',
      address: '456 Park Avenue, Hyderabad',
      latitude: 17.4065,
      longitude: 78.4772,
      category: 'Electronics',
      status: 'active'
    }
  ]);

  const [products, setProducts] = useState<Product[]>([
    {
      id: '1',
      name: 'iPhone 15',
      description: 'Latest iPhone with advanced features',
      price: 79999,
      category: 'Electronics',
      status: 'active',
      stock: 25,
      locationId: '1'
    },
    {
      id: '2',
      name: 'Samsung Galaxy S24',
      description: 'Premium Android smartphone',
      price: 69999,
      category: 'Electronics',
      status: 'active',
      stock: 15,
      locationId: '1'
    },
    {
      id: '3',
      name: 'MacBook Pro',
      description: 'Professional laptop for work',
      price: 129999,
      category: 'Electronics',
      status: 'active',
      stock: 8,
      locationId: '2'
    },
    {
      id: '4',
      name: 'Wireless Headphones',
      description: 'Noise cancelling wireless headphones',
      price: 15999,
      category: 'Electronics',
      status: 'active',
      stock: 0,
      locationId: '2'
    }
  ]);

  const [reviews, setReviews] = useState<Review[]>([
    {
      id: '1',
      userName: 'John Doe',
      userAvatar: 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=100',
      rating: 5,
      comment: 'Great service and quality products! The staff was very helpful and the store was well organized.',
      timestamp: '2024-01-15T10:30:00Z',
      helpful: 12
    },
    {
      id: '2',
      userName: 'Sarah Wilson',
      userAvatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=100',
      rating: 4,
      comment: 'Good experience, would recommend. Found exactly what I was looking for.',
      timestamp: '2024-01-14T15:45:00Z',
      helpful: 8
    },
    {
      id: '3',
      userName: 'Mike Johnson',
      userAvatar: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
      rating: 3,
      comment: 'The product was okay, but delivery was slow. Could improve on shipping times.',
      timestamp: '2024-01-13T09:15:00Z',
      helpful: 3,
      response: {
        text: 'Thank you for your feedback, Mike. We apologize for the delivery delay and have improved our shipping process.',
        timestamp: '2024-01-13T14:30:00Z'
      }
    },
    {
      id: '4',
      userName: 'Emily Chen',
      userAvatar: 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=100',
      rating: 5,
      comment: 'Excellent customer service! The team went above and beyond to help me find the perfect product. Highly recommended!',
      timestamp: '2024-01-12T16:20:00Z',
      helpful: 15
    },
    {
      id: '5',
      userName: 'David Kumar',
      userAvatar: 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=100',
      rating: 4,
      comment: 'Good selection of products and competitive prices. The store is clean and well-maintained.',
      timestamp: '2024-01-11T11:45:00Z',
      helpful: 7
    }
  ]);

  const handleDeleteLocation = (id: string) => {
    setLocations(prev => prev.filter(loc => loc.id !== id));
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(prev => prev.filter(prod => prod.id !== id));
  };

  const handleSaveLocation = (locationData: Omit<Location, 'id'>) => {
    try {
      // Validate location data
      if (!locationData.name || !locationData.address || !locationData.category) {
        throw new Error('Please fill in all required fields');
      }

      if (!locationData.latitude || !locationData.longitude) {
        throw new Error('Please select a location on the map');
      }

      if (selectedLocation) {
        // Update existing location
        setLocations(prev => prev.map(loc => 
          loc.id === selectedLocation.id 
            ? { ...locationData, id: selectedLocation.id }
            : loc
        ));
        setSelectedLocation(null);
      } else {
        // Add new location
        const newLocation: Location = {
          ...locationData,
          id: Date.now().toString()
        };
        setLocations(prev => [...prev, newLocation]);
        
        // Show notification
        notifyLocationAdded(locationData.name);
        
        // Auto-switch to map view to show the new location
        setTimeout(() => {
          setActiveTab('map');
        }, 1000);
      }
      setShowAddLocation(false);
    } catch (error) {
      console.error('Error saving location:', error);
      alert(error instanceof Error ? error.message : 'Failed to save location');
    }
  };

  const handleSaveProduct = (productData: Omit<Product, 'id'>) => {
    try {
      // Validate product data
      if (!productData.name || !productData.description || !productData.category) {
        throw new Error('Please fill in all required fields');
      }

      if (productData.price <= 0) {
        throw new Error('Price must be greater than 0');
      }

      if (productData.stock < 0) {
        throw new Error('Stock cannot be negative');
      }

      const newProduct: Product = {
        ...productData,
        id: Date.now().toString()
      };
      setProducts(prev => [...prev, newProduct]);
      setShowAddProduct(false);
      
      // Show notification
      notifyProductAdded(productData.name);
      
      // Check for low stock alerts
      if (productData.stock === 0) {
        setTimeout(() => {
          notifyOutOfStock(productData.name);
        }, 2000);
      } else if (productData.stock <= 5) {
        setTimeout(() => {
          notifyLowStock(productData.name, productData.stock);
        }, 2000);
      }
    } catch (error) {
      console.error('Error saving product:', error);
      alert(error instanceof Error ? error.message : 'Failed to save product');
    }
  };

  const handleRespondToReview = (reviewId: string, response: string) => {
    setReviews(prev => prev.map(review => 
      review.id === reviewId 
        ? {
            ...review,
            response: {
              text: response,
              timestamp: new Date().toISOString()
            }
          }
        : review
    ));
  };

  const handleEditProduct = (updatedProduct: Product) => {
    setProducts(prev => prev.map(prod => 
      prod.id === updatedProduct.id ? updatedProduct : prod
    ));
  };

  const renderOverview = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center">
          <div className="p-2 bg-blue-100 rounded-lg">
            <MapPin className="h-6 w-6 text-blue-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Total Locations</p>
            <p className="text-2xl font-semibold text-gray-900">{locations.length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center">
          <div className="p-2 bg-green-100 rounded-lg">
            <Package className="h-6 w-6 text-green-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Total Products</p>
            <p className="text-2xl font-semibold text-gray-900">{products.length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center">
          <div className="p-2 bg-yellow-100 rounded-lg">
            <Star className="h-6 w-6 text-yellow-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Average Rating</p>
            <p className="text-2xl font-semibold text-gray-900">4.5</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center">
          <div className="p-2 bg-purple-100 rounded-lg">
            <MessageSquare className="h-6 w-6 text-purple-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Total Reviews</p>
            <p className="text-2xl font-semibold text-gray-900">{reviews.length}</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderLocations = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Manage Locations</h2>
        <button
          onClick={() => setShowAddLocation(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Location
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {locations.map((location) => (
          <div key={location.id} className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{location.name}</h3>
                <p className="text-gray-600">{location.address}</p>
                <span className="inline-block mt-2 px-2 py-1 text-xs font-semibold bg-blue-100 text-blue-800 rounded">
                  {location.category}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedLocation(location)}
                  className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDeleteLocation(location.id)}
                  className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="mt-4">
              <div className="h-32 bg-gray-100 rounded-lg flex items-center justify-center">
                <MapPin className="h-8 w-8 text-gray-400" />
              </div>
              <p className="text-sm text-gray-500 mt-2">
                Lat: {location.latitude.toFixed(4)}, Lng: {location.longitude.toFixed(4)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderProducts = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Manage Products</h2>
        <button
          onClick={() => setShowAddProduct(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Product
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Category
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Stock
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center mr-3">
                      <Package className="h-5 w-5 text-gray-400" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">{product.name}</div>
                      <div className="text-sm text-gray-500">{product.description}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {product.category}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  ₹{product.price.toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {product.stock}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    product.status === 'active' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {product.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex gap-2">
                    <button className="text-blue-600 hover:text-blue-900">
                      <Edit className="h-4 w-4" />
                    </button>
                    <button 
                      onClick={() => handleDeleteProduct(product.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderReviews = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Customer Reviews</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Average Rating:</span>
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-5 w-5 ${
                  star <= 4.5 ? 'text-yellow-400 fill-current' : 'text-gray-300'
                }`}
              />
            ))}
            <span className="ml-2 text-sm font-medium text-gray-900">4.5</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {reviews.map((review) => (
          <div key={review.id} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-start space-x-4">
              <img
                src={review.userAvatar}
                alt={review.userName}
                className="h-10 w-10 rounded-full"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">{review.userName}</h4>
                    <div className="flex items-center mt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-sm text-gray-500">
                    {new Date(review.timestamp).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-2 text-sm text-gray-700">{review.comment}</p>
                <div className="mt-3 flex items-center gap-4">
                  <button className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
                    <span>👍</span>
                    <span>{review.helpful}</span>
                  </button>
                  {!review.response && (
                    <button 
                      onClick={() => {
                        setSelectedReview(review);
                        setShowReviewResponse(true);
                      }}
                      className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Reply
                    </button>
                  )}
                </div>
                {review.response && (
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="text-sm font-medium text-blue-900">Owner Response</h5>
                      <span className="text-xs text-blue-600">
                        {new Date(review.response.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-blue-800">{review.response.text}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderMessages = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Customer Messages</h2>
      <VendorMessaging
        conversations={conversations}
        onSendMessage={sendMessage}
        onMarkAsRead={markAsRead}
      />
    </div>
  );

  const renderMapView = () => (
    <div className="space-y-6">
      <VendorMapView
        locations={locations}
        products={products}
        onLocationClick={(location) => {
          setSelectedLocation(location);
          setShowAddLocation(true);
        }}
        onProductClick={(product) => {
          setSelectedProduct(product);
          setShowProductEdit(true);
        }}
        onAddLocation={() => setShowAddLocation(true)}
        onEditLocation={(location) => {
          setSelectedLocation(location);
          setShowAddLocation(true);
        }}
        onDeleteLocation={handleDeleteLocation}
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Vendor Dashboard</h1>
              <p className="text-gray-600">Welcome back, {user?.name}</p>
            </div>
            <div className="flex items-center space-x-4">
              <button className="p-2 text-gray-600 hover:text-gray-900">
                <Settings className="h-6 w-6" />
              </button>
              <img
                src={user?.avatar}
                alt={user?.name}
                className="h-10 w-10 rounded-full"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="-mb-px flex space-x-8 overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview', icon: Eye },
              { id: 'map', label: 'Map View', icon: Map },
              { id: 'locations', label: 'Locations', icon: MapPin },
              { id: 'products', label: 'Products', icon: Package },
              { id: 'reviews', label: 'Reviews', icon: Star },
              { id: 'messages', label: 'Messages', icon: MessageSquare },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div>
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'map' && renderMapView()}
          {activeTab === 'locations' && renderLocations()}
          {activeTab === 'products' && renderProducts()}
          {activeTab === 'reviews' && renderReviews()}
          {activeTab === 'messages' && renderMessages()}
        </div>
      </div>

      {/* Modals */}
      <LocationModal
        isOpen={showAddLocation || !!selectedLocation}
        onClose={() => {
          setShowAddLocation(false);
          setSelectedLocation(null);
        }}
        onSave={handleSaveLocation}
        location={selectedLocation}
      />

      <ProductModal
        isOpen={showAddProduct}
        onClose={() => setShowAddProduct(false)}
        onSave={handleSaveProduct}
      />

      <ProductEditModal
        isOpen={showProductEdit}
        onClose={() => {
          setShowProductEdit(false);
          setSelectedProduct(null);
        }}
        onEdit={handleEditProduct}
        onDelete={handleDeleteProduct}
        product={selectedProduct}
        locations={locations.map(loc => ({ id: loc.id, name: loc.name }))}
      />

      <ReviewResponseModal
        isOpen={showReviewResponse}
        onClose={() => {
          setShowReviewResponse(false);
          setSelectedReview(null);
        }}
        onRespond={handleRespondToReview}
        review={selectedReview}
      />

      {/* Real-time Notifications */}
      <RealTimeNotification
        notifications={notifications}
        onRemove={removeNotification}
      />
    </div>
  );
};

export default VendorDashboard;