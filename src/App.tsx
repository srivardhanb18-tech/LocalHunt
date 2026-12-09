import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import VendorRoute from './components/VendorRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import MapView from './pages/MapView';
import Categories from './pages/Categories';
import BusinessDetail from './pages/BusinessDetail';
import Messages from './pages/Messages';
import VendorDashboard from './pages/VendorDashboard';
import { AuthProvider } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { MessagingProvider } from './context/MessagingContext';

function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <MessagingProvider>
          <Router>
            <div className="min-h-screen bg-gray-50">
              <Navbar />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/map" element={<MapView />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/business/:id" element={<BusinessDetail />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/vendor/dashboard" element={<VendorRoute><VendorDashboard /></VendorRoute>} />
              </Routes>
            </div>
          </Router>
        </MessagingProvider>
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;