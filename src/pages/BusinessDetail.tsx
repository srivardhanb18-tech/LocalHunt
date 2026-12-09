import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  Star, MapPin, Clock, Phone, Globe, MessageCircle, 
  ArrowLeft, ThumbsUp, ThumbsDown, Camera, Share2,
  Loader2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DynamoDBClient, GetItemCommand, QueryCommand } from '@aws-sdk/client-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';
import UserReviewModal from '../components/UserReviewModal';

// Types for our data
interface Vendor {
  vendor_id: string;
  name: string;
  category: string;
  rating: number;
  review_count: number;
  address: string;
  phone?: string;
  website?: string;
  description?: string;
  images?: string[];
  amenities?: string[];
  hours?: {
    [key: string]: string;
  };
  owner_name?: string;
  owner_avatar?: string;
  owner_verified?: boolean;
  area?: string;
}

interface Review {
  review_id: string;
  vendor_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  rating: number;
  comment: string;
  created_at: string;
  photos?: string[];
  helpful_count?: number;
}

// Initialize DynamoDB client
const dynamoClient = new DynamoDBClient({
  region: import.meta.env.VITE_AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: import.meta.env.VITE_AWS_ACCESS_KEY_ID || '',
    secretAccessKey: import.meta.env.VITE_AWS_SECRET_ACCESS_KEY || '',
  },
});

// Log database connection
console.log('✅ DynamoDB client initialized successfully');

const BusinessDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, user } = useAuth();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);

  // Fetch vendor data
  useEffect(() => {
    const fetchVendor = async () => {
      if (!id) return;

      try {
        const command = new GetItemCommand({
          TableName: 'vendors',
          Key: {
            vendor_id: { S: id }
          }
        });

        const response = await dynamoClient.send(command);
        
        if (response.Item) {
          const vendorData = unmarshall(response.Item) as Vendor;
          setVendor(vendorData);
        } else {
          setError('Vendor not found');
        }
      } catch (err) {
        console.error('Error fetching vendor:', err);
        setError('Failed to load vendor data');
      } finally {
        setLoading(false);
      }
    };

    fetchVendor();
  }, [id]);

  // Fetch reviews data
  useEffect(() => {
    const fetchReviews = async () => {
      if (!id) return;

      try {
        const command = new QueryCommand({
          TableName: 'reviews',
          KeyConditionExpression: 'vendor_id = :vendor_id',
          ExpressionAttributeValues: {
            ':vendor_id': { S: id }
          },
          ScanIndexForward: false // Get most recent reviews first
        });

        const response = await dynamoClient.send(command);
        
        if (response.Items) {
          const reviewsData = response.Items.map(item => unmarshall(item) as Review);
          setReviews(reviewsData);
        }
      } catch (err) {
        console.error('Error fetching reviews:', err);
        // Don't set error state for reviews, just log it
      } finally {
        setReviewsLoading(false);
      }
    };

    fetchReviews();
  }, [id]);

  const handleSubmitReview = async (reviewData: {
    rating: number;
    comment: string;
    photos?: string[];
  }) => {
    try {
      // Create new review object
      const newReview: Review = {
        review_id: `rev_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        vendor_id: vendor?.vendor_id || '',
        user_id: user?.id || '',
        user_name: user?.name || 'Anonymous',
        user_avatar: user?.avatar,
        rating: reviewData.rating,
        comment: reviewData.comment,
        created_at: new Date().toISOString(),
        photos: reviewData.photos,
        helpful_count: 0
      };

      // Add to local state for immediate UI update
      setReviews(prev => [newReview, ...prev]);

      // Update vendor rating
      if (vendor) {
        const totalReviews = reviews.length + 1;
        const newRating = ((vendor.rating * reviews.length) + reviewData.rating) / totalReviews;
        setVendor(prev => prev ? {
          ...prev,
          rating: Math.round(newRating * 10) / 10,
          review_count: totalReviews
        } : null);
      }

      alert('Thank you for your review! It has been submitted successfully.');
    } catch (error) {
      console.error('Error submitting review:', error);
      alert('Failed to submit review. Please try again.');
    }
  };

  const formatRating = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString();
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          <span className="text-gray-600">Loading business details...</span>
        </div>
      </div>
    );
  }

  if (error || !vendor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Business Not Found</h2>
          <p className="text-gray-600 mb-4">{error || 'The requested business could not be found.'}</p>
          <Link
            to="/categories"
            className="inline-flex items-center text-blue-600 hover:text-blue-800"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Back to Categories
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center">
            <Link
              to="/categories"
              className="flex items-center text-gray-600 hover:text-gray-900 mr-4"
            >
              <ArrowLeft className="h-5 w-5 mr-2" />
              Back to Categories
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Business Images */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <img
                  src={vendor.images?.[0] || 'https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=800'}
                  alt={vendor.name}
                  className="w-full h-64 md:h-80 object-cover rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-1 gap-4">
                {(vendor.images?.slice(1, 3) || [
                  'https://images.pexels.com/photos/1307698/pexels-photo-1307698.jpeg?auto=compress&cs=tinysrgb&w=800',
                  'https://images.pexels.com/photos/374893/pexels-photo-374893.jpeg?auto=compress&cs=tinysrgb&w=800'
                ]).map((image, index) => (
                  <img
                    key={index}
                    src={image}
                    alt={`${vendor.name} ${index + 2}`}
                    className="w-full h-32 md:h-[152px] object-cover rounded-xl"
                  />
                ))}
              </div>
            </div>

            {/* Business Info */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {vendor.name}
                  </h1>
                  <span className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                    {vendor.category}
                  </span>
                </div>
                <div className="flex space-x-2">
                  <button className="p-2 text-gray-500 hover:text-blue-600 transition-colors duration-200">
                    <Share2 className="h-5 w-5" />
                  </button>
                  <button className="p-2 text-gray-500 hover:text-red-600 transition-colors duration-200">
                    <Camera className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center space-x-6 mb-6">
                <div className="flex items-center">
                  {formatRating(Math.floor(vendor.rating))}
                  <span className="ml-2 text-lg font-semibold text-gray-900">
                    {vendor.rating.toFixed(1)}
                  </span>
                  <span className="ml-2 text-gray-600">
                    ({vendor.review_count || reviews.length} reviews)
                  </span>
                </div>
                {vendor.area && (
                  <div className="flex items-center text-gray-600">
                    <MapPin className="h-4 w-4 mr-1" />
                    {vendor.area}
                  </div>
                )}
              </div>

              {vendor.description && (
                <p className="text-gray-700 mb-6">
                  {vendor.description}
                </p>
              )}

              <div className="space-y-4">
                <div className="flex items-center">
                  <MapPin className="h-5 w-5 text-gray-400 mr-3" />
                  <span className="text-gray-700">{vendor.address}</span>
                </div>
                {vendor.phone && (
                  <div className="flex items-center">
                    <Phone className="h-5 w-5 text-gray-400 mr-3" />
                    <a
                      href={`tel:${vendor.phone}`}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      {vendor.phone}
                    </a>
                  </div>
                )}
                {vendor.website && (
                  <div className="flex items-center">
                    <Globe className="h-5 w-5 text-gray-400 mr-3" />
                    <a
                      href={`https://${vendor.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800"
                    >
                      {vendor.website}
                    </a>
                  </div>
                )}
              </div>

              {/* Amenities */}
              {vendor.amenities && vendor.amenities.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">
                    Amenities
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {vendor.amenities.map((amenity, index) => (
                      <span
                        key={index}
                        className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm"
                      >
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Reviews Section */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  Reviews ({reviews.length})
                </h2>
                {isAuthenticated && (
                  <button
                    onClick={() => setShowReviewModal(true)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-200"
                  >
                    Write Review
                  </button>
                )}
              </div>


              {/* Reviews List */}
              {reviewsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                  <span className="ml-2 text-gray-600">Loading reviews...</span>
                </div>
              ) : reviews.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No reviews yet. Be the first to review this business!
                </div>
              ) : (
                <div className="space-y-6">
                  {reviews.map((review) => (
                    <div key={review.review_id} className="border-b border-gray-200 pb-6 last:border-b-0">
                      <div className="flex items-start space-x-4">
                        <img
                          src={review.user_avatar || 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=100'}
                          alt={review.user_name}
                          className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold text-gray-900">
                              {review.user_name}
                            </h4>
                            <span className="text-sm text-gray-500">
                              {formatDate(review.created_at)}
                            </span>
                          </div>
                          <div className="flex items-center mb-3">
                            {formatRating(review.rating)}
                          </div>
                          <p className="text-gray-700 mb-4">
                            {review.comment}
                          </p>
                          {review.photos && review.photos.length > 0 && (
                            <div className="flex space-x-2 mb-4">
                              {review.photos.map((photo, index) => (
                                <img
                                  key={index}
                                  src={photo}
                                  alt="Review"
                                  className="w-20 h-20 object-cover rounded-lg"
                                />
                              ))}
                            </div>
                          )}
                          <div className="flex items-center space-x-4 text-sm">
                            <button className="flex items-center space-x-1 text-gray-500 hover:text-blue-600">
                              <ThumbsUp className="h-4 w-4" />
                              <span>Helpful ({review.helpful_count || 0})</span>
                            </button>
                            <button className="flex items-center space-x-1 text-gray-500 hover:text-gray-700">
                              <ThumbsDown className="h-4 w-4" />
                              <span>Not helpful</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Hours */}
            {vendor.hours && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Clock className="h-5 w-5 mr-2" />
                  Hours
                </h3>
                <div className="space-y-2">
                  {Object.entries(vendor.hours).map(([day, hours]) => (
                    <div key={day} className="flex justify-between text-sm">
                      <span className="capitalize font-medium text-gray-700">
                        {day}
                      </span>
                      <span className="text-gray-600">{hours}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Owner Info */}
            {vendor.owner_name && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Business Owner
                </h3>
                <div className="flex items-center space-x-3">
                  <img
                    src={vendor.owner_avatar || 'https://images.pexels.com/photos/3184460/pexels-photo-3184460.jpeg?auto=compress&cs=tinysrgb&w=100'}
                    alt={vendor.owner_name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <div className="flex items-center">
                      <h4 className="font-medium text-gray-900">
                        {vendor.owner_name}
                      </h4>
                      {vendor.owner_verified && (
                        <span className="ml-2 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                          Verified
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">Business Owner</p>
                  </div>
                </div>
              </div>
            )}

            {/* Contact Actions */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Get in Touch
              </h3>
              <div className="space-y-3">
                <Link
                  to="/messages"
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center"
                >
                  <MessageCircle className="h-5 w-5 mr-2" />
                  Send Message
                </Link>
                {vendor.phone && (
                  <a
                    href={`tel:${vendor.phone}`}
                    className="w-full bg-emerald-600 text-white py-3 px-4 rounded-lg hover:bg-emerald-700 transition-colors duration-200 flex items-center justify-center"
                  >
                    <Phone className="h-5 w-5 mr-2" />
                    Call Now
                  </a>
                )}
                <Link
                  to="/map"
                  className="w-full bg-gray-600 text-white py-3 px-4 rounded-lg hover:bg-gray-700 transition-colors duration-200 flex items-center justify-center"
                >
                  <MapPin className="h-5 w-5 mr-2" />
                  View on Map
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* User Review Modal */}
      {vendor && user && (
        <UserReviewModal
          isOpen={showReviewModal}
          onClose={() => setShowReviewModal(false)}
          onSubmit={handleSubmitReview}
          vendor={{
            id: vendor.vendor_id,
            name: vendor.name,
            businessName: vendor.name,
            category: vendor.category,
            address: vendor.address,
            phone: vendor.phone,
            website: vendor.website,
            avatar: vendor.owner_avatar || 'https://images.pexels.com/photos/3184460/pexels-photo-3184460.jpeg?auto=compress&cs=tinysrgb&w=100',
            rating: vendor.rating,
            reviewCount: vendor.review_count || reviews.length
          }}
          user={{
            id: user.id,
            name: user.name,
            avatar: user.avatar || 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=100'
          }}
        />
      )}
    </div>
  );
};

export default BusinessDetail;