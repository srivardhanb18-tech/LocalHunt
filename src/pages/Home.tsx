import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Star, Users, ArrowRight, Smartphone, Play } from 'lucide-react';
import { useLocation } from '../context/LocationContext';
import DemoGuide from '../components/DemoGuide';

const Home: React.FC = () => {
  const { location } = useLocation();
  const [showDemoGuide, setShowDemoGuide] = useState(false);

  const features = [
    {
      icon: MapPin,
      title: 'Location-Based Discovery',
      description: 'Find local businesses and vendors near your exact location with precision mapping.'
    },
    {
      icon: Star,
      title: 'Reviews & Ratings',
      description: 'Read authentic reviews and ratings from verified customers to make informed decisions.'
    },
    {
      icon: Users,
      title: 'Connect with Vendors',
      description: 'Direct messaging with local business owners for personalized service and support.'
    },
    {
      icon: Smartphone,
      title: 'Mobile Optimized',
      description: 'Seamless experience across all devices - desktop, tablet, and mobile.'
    }
  ];

  const nearbyBusinesses = [
    {
      id: 1,
      name: "Maria's Coffee Corner",
      category: 'Coffee Shop',
      rating: 4.8,
      distance: '0.2 km',
      image: 'https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=400'
    },
    {
      id: 2,
      name: 'Fresh Fruits Market',
      category: 'Grocery',
      rating: 4.6,
      distance: '0.5 km',
      image: 'https://images.pexels.com/photos/1300972/pexels-photo-1300972.jpeg?auto=compress&cs=tinysrgb&w=400'
    },
    {
      id: 3,
      name: 'Tech Repair Hub',
      category: 'Electronics',
      rating: 4.9,
      distance: '0.8 km',
      image: 'https://images.pexels.com/photos/3785079/pexels-photo-3785079.jpeg?auto=compress&cs=tinysrgb&w=400'
    }
  ];

  if (showDemoGuide) {
    return <DemoGuide onStartDemo={() => setShowDemoGuide(false)} />;
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
              Discover Local
              <span className="bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent block">
                Businesses Near You
              </span>
            </h1>
            <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto text-blue-100">
              Connect with nearby vendors, small businesses, and street shops in your area. 
              Support local entrepreneurs and find exactly what you need.
            </p>
            {location && (
              <p className="text-blue-200 mb-8 flex items-center justify-center">
                <MapPin className="h-5 w-5 mr-2" />
                Currently showing businesses near {location.city}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/map"
                className="bg-white text-blue-600 px-8 py-4 rounded-full font-semibold text-lg hover:bg-gray-100 transition-all duration-200 transform hover:scale-105 shadow-lg"
              >
                Explore Map View
              </Link>
              <button
                onClick={() => setShowDemoGuide(true)}
                className="bg-yellow-500 text-white px-8 py-4 rounded-full font-semibold text-lg hover:bg-yellow-600 transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center justify-center gap-2"
              >
                <Play className="h-5 w-5" />
                View Demo
              </button>
              <Link
                to="/categories"
                className="border-2 border-white text-white px-8 py-4 rounded-full font-semibold text-lg hover:bg-white hover:text-blue-600 transition-all duration-200 transform hover:scale-105"
              >
                Browse Categories
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Why Choose LocalHunt?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              We make it easy to discover, connect, and support local businesses in your community
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="text-center p-6 rounded-2xl bg-gray-50 hover:bg-blue-50 transition-all duration-300 transform hover:-translate-y-2 hover:shadow-lg"
              >
                <div className="bg-blue-600 text-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <feature.icon className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Nearby Businesses Preview */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Businesses Near You
              </h2>
              <p className="text-xl text-gray-600">
                Discover highly-rated local businesses in your area
              </p>
            </div>
            <Link
              to="/categories"
              className="hidden sm:flex items-center space-x-2 text-blue-600 font-semibold hover:text-blue-800 transition-colors duration-200"
            >
              <span>View All</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {nearbyBusinesses.map((business) => (
              <Link
                key={business.id}
                to={`/business/${business.id}`}
                className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 overflow-hidden"
              >
                <img
                  src={business.image}
                  alt={business.name}
                  className="w-full h-48 object-cover"
                />
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                      {business.category}
                    </span>
                    <span className="text-sm text-gray-500">
                      {business.distance} away
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {business.name}
                  </h3>
                  <div className="flex items-center">
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="text-sm font-medium text-gray-900 ml-1">
                        {business.rating}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-8 sm:hidden">
            <Link
              to="/categories"
              className="inline-flex items-center space-x-2 text-blue-600 font-semibold hover:text-blue-800 transition-colors duration-200"
            >
              <span>View All Businesses</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-emerald-600 to-blue-600 text-white">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Support Local Business?
          </h2>
          <p className="text-xl mb-8 text-blue-100">
            Join thousands of users discovering amazing local businesses and vendors in their community
          </p>
          <Link
            to="/map"
            className="bg-white text-blue-600 px-8 py-4 rounded-full font-semibold text-lg hover:bg-gray-100 transition-all duration-200 transform hover:scale-105 shadow-lg inline-block"
          >
            Start Exploring Now
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;