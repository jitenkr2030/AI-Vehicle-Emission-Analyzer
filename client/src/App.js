import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Camera, BarChart3, Map, User, Shield, Truck } from 'lucide-react';

// Import pages
import HomePage from './pages/HomePage';
import CameraPage from './pages/CameraPage';
import ResultsPage from './pages/ResultsPage';
import HistoryPage from './pages/HistoryPage';
import DashboardPage from './pages/DashboardPage';
import FleetPage from './pages/FleetPage';
import ProfilePage from './pages/ProfilePage';

// Import hooks
import { useAuth } from './hooks/useAuth';

// App layout with bottom navigation for mobile
function App() {
  const { user, isAuthenticated } = useAuth();
  const [currentPage, setCurrentPage] = useState('home');

  const navigation = [
    { id: 'home', name: 'Home', icon: Camera, path: '/' },
    { id: 'history', name: 'History', icon: BarChart3, path: '/history' },
    { id: 'dashboard', name: 'Dashboard', icon: Map, path: '/dashboard' },
  ];

  // Add Fleet option for fleet managers
  if (user?.user_type === 'fleet') {
    navigation.splice(2, 0, { id: 'fleet', name: 'Fleet', icon: Truck, path: '/fleet' });
  }

  // Add Profile for all authenticated users
  navigation.push({ id: 'profile', name: 'Profile', icon: User, path: '/profile' });

  useEffect(() => {
    // Handle route changes
    const currentPath = window.location.pathname;
    const currentNav = navigation.find(nav => nav.path === currentPath);
    if (currentNav) {
      setCurrentPage(currentNav.id);
    }
  }, []);

  return (
    <div className="min-h-screen bg-neutral-100">
      {/* Mobile Navigation */}
      <div className="lg:hidden">
        <div className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/camera" element={<CameraPage />} />
            <Route path="/results/:testId" element={<ResultsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/fleet" element={<FleetPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Routes>
        </div>
        
        {/* Bottom Navigation */}
        <nav className="bottom-nav">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`nav-item ${currentPage === item.id ? 'active' : 'inactive'}`}
              >
                <Icon size={28} />
                <span className="text-xs mt-1">{item.name}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Desktop Layout */}
      <div className="hidden lg:block">
        <div className="flex">
          {/* Side Navigation */}
          <nav className="side-nav">
            <div className="px-6 mb-8">
              <h1 className="text-xl font-bold text-primary-500 flex items-center">
                <Shield className="mr-2" size={24} />
                Emission Analyzer
              </h1>
            </div>
            
            <div className="space-y-2 px-4">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.id}
                    href={item.path}
                    className={`flex items-center px-4 py-3 rounded-lg transition-colors ${
                      currentPage === item.id
                        ? 'bg-secondary-50 text-secondary-500 border-r-2 border-secondary-500'
                        : 'text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    <Icon size={20} className="mr-3" />
                    <span className="font-medium">{item.name}</span>
                  </a>
                );
              })}
            </div>
          </nav>
          
          {/* Main Content */}
          <main className="flex-1 p-8">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/camera" element={<CameraPage />} />
              <Route path="/results/:testId" element={<ResultsPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/fleet" element={<FleetPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;