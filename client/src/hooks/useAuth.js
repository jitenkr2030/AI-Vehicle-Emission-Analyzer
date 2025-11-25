import { useState, useEffect, createContext, useContext } from 'react';

const AuthContext = createContext();

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};

// Mock authentication hook - in a real app, this would connect to your auth system
export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate checking for existing session
    const checkAuth = () => {
      // For demo purposes, create a mock user
      const mockUser = {
        id: 'demo-user-123',
        username: 'demo_user',
        email: 'demo@example.com',
        user_type: 'individual', // individual, garage, fleet, government
        vehicles: [
          {
            id: 'vehicle-123',
            license_plate: 'DL-5C-AA-1234',
            make: 'Maruti Suzuki',
            model: 'Swift',
            year: 2018,
            engine_type: 'petrol',
            bs_version: 'BS4'
          }
        ]
      };

      setUser(mockUser);
      setIsAuthenticated(true);
      setLoading(false);
    };

    // Check for demo mode flag
    const urlParams = new URLSearchParams(window.location.search);
    const isDemo = urlParams.get('demo') !== 'false';
    
    if (isDemo) {
      checkAuth();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (credentials) => {
    // Mock login - in real app, this would call your auth API
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const mockUser = {
      id: 'user-123',
      username: credentials.username,
      email: credentials.email,
      user_type: credentials.userType || 'individual',
      vehicles: []
    };

    setUser(mockUser);
    setIsAuthenticated(true);
    setLoading(false);
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
  };

  const register = async (userData) => {
    // Mock registration
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const newUser = {
      id: `user-${Date.now()}`,
      ...userData,
      vehicles: []
    };

    setUser(newUser);
    setIsAuthenticated(true);
    setLoading(false);
  };

  return {
    user,
    isAuthenticated,
    loading,
    login,
    logout,
    register
  };
};

// Auth Provider Component
export const AuthProvider = ({ children }) => {
  const auth = useAuth();
  
  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
};