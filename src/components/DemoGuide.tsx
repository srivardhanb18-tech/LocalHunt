import React, { useState } from 'react';
import { Play, CheckCircle, ArrowRight, Users, Store, MapPin, Star, MessageSquare } from 'lucide-react';

interface DemoGuideProps {
  onStartDemo: () => void;
}

const DemoGuide: React.FC<DemoGuideProps> = ({ onStartDemo }) => {
  const [currentStep, setCurrentStep] = useState(0);

  const demoSteps = [
    {
      title: "Vendor Registration",
      description: "Create a new vendor account with business information and store location",
      icon: Store,
      details: [
        "Fill out personal information",
        "Add business details and description",
        "Pin store location on interactive map",
        "Complete registration process"
      ]
    },
    {
      title: "Vendor Dashboard Setup",
      description: "Access the vendor dashboard to manage your business",
      icon: MapPin,
      details: [
        "View business overview and statistics",
        "Add multiple store locations",
        "Manage products with real-time map updates",
        "Monitor customer reviews and ratings"
      ]
    },
    {
      title: "Product Management",
      description: "Add and manage products with location-based inventory",
      icon: CheckCircle,
      details: [
        "Add products with descriptions and prices",
        "Assign products to specific locations",
        "View products on real-time map",
        "Monitor stock levels and status"
      ]
    },
    {
      title: "Customer Reviews",
      description: "Customers can leave reviews and ratings for vendors",
      icon: Star,
      details: [
        "Customers browse business listings",
        "Write detailed reviews with photos",
        "Rate businesses with star system",
        "Reviews appear in vendor dashboard"
      ]
    },
    {
      title: "Real-time Messaging",
      description: "Direct communication between customers and vendors",
      icon: MessageSquare,
      details: [
        "Instant messaging system",
        "Real-time message delivery",
        "Online status indicators",
        "Message history and notifications"
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-emerald-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            LocalHunt Demo Guide
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Experience the complete vendor journey from registration to customer engagement
          </p>
          <button
            onClick={onStartDemo}
            className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 mx-auto"
          >
            <Play className="h-5 w-5" />
            Start Demo
          </button>
        </div>

        {/* Demo Steps */}
        <div className="space-y-8">
          {demoSteps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={index}
                className={`bg-white rounded-xl shadow-lg p-8 transition-all duration-300 ${
                  currentStep === index ? 'ring-2 ring-blue-500' : ''
                }`}
              >
                <div className="flex items-start space-x-6">
                  <div className={`p-3 rounded-full ${
                    index <= currentStep ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                  }`}>
                    <Icon className="h-8 w-8" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-2xl font-bold text-gray-900">{step.title}</h3>
                      <span className="text-sm text-gray-500">Step {index + 1}</span>
                    </div>
                    <p className="text-gray-600 mb-4">{step.description}</p>
                    <ul className="space-y-2">
                      {step.details.map((detail, detailIndex) => (
                        <li key={detailIndex} className="flex items-center text-sm text-gray-700">
                          <CheckCircle className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Demo Credentials */}
        <div className="mt-12 bg-white rounded-xl shadow-lg p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Demo Credentials</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-blue-50 rounded-lg p-6">
              <h4 className="font-semibold text-blue-900 mb-3 flex items-center">
                <Users className="h-5 w-5 mr-2" />
                Customer Account
              </h4>
              <div className="space-y-2 text-sm">
                <div><strong>Email:</strong> john@example.com</div>
                <div><strong>Password:</strong> john123</div>
                <div className="text-blue-700 mt-2">Use this account to browse businesses and leave reviews</div>
              </div>
            </div>
            <div className="bg-green-50 rounded-lg p-6">
              <h4 className="font-semibold text-green-900 mb-3 flex items-center">
                <Store className="h-5 w-5 mr-2" />
                Vendor Account
              </h4>
              <div className="space-y-2 text-sm">
                <div><strong>Email:</strong> jagdish@electronics.com</div>
                <div><strong>Password:</strong> jagdish123</div>
                <div className="text-green-700 mt-2">Use this account to access vendor dashboard</div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-12 text-center">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => window.location.href = '/login'}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <Users className="h-5 w-5" />
              Login as Customer
            </button>
            <button
              onClick={() => window.location.href = '/login'}
              className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
            >
              <Store className="h-5 w-5" />
              Login as Vendor
            </button>
            <button
              onClick={() => window.location.href = '/categories'}
              className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
            >
              <ArrowRight className="h-5 w-5" />
              Browse Businesses
            </button>
          </div>
        </div>

        {/* Features Overview */}
        <div className="mt-12 bg-white rounded-xl shadow-lg p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Key Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-3">
                <MapPin className="h-8 w-8 text-blue-600" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Real-time Map</h4>
              <p className="text-sm text-gray-600">Interactive maps with live location updates</p>
            </div>
            <div className="text-center">
              <div className="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-3">
                <Store className="h-8 w-8 text-green-600" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Vendor Management</h4>
              <p className="text-sm text-gray-600">Complete business management dashboard</p>
            </div>
            <div className="text-center">
              <div className="bg-yellow-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-3">
                <Star className="h-8 w-8 text-yellow-600" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Reviews & Ratings</h4>
              <p className="text-sm text-gray-600">Customer feedback system with responses</p>
            </div>
            <div className="text-center">
              <div className="bg-purple-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-3">
                <MessageSquare className="h-8 w-8 text-purple-600" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Real-time Chat</h4>
              <p className="text-sm text-gray-600">Instant messaging between users and vendors</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemoGuide;

