import axios from 'axios';

// Configure axios
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds for video uploads
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for adding auth tokens
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// API service functions
export const emissionService = {
  // Enhanced upload and analyze video with AI
  uploadAndAnalyze: async (videoFile, vehicleInfo, location = null, environmentalData = {}) => {
    const formData = new FormData();
    formData.append('video', videoFile);
    formData.append('vehicleId', vehicleInfo.id);
    
    // Enhanced vehicle information
    formData.append('vehicleType', vehicleInfo.type || 'Car');
    formData.append('vehicleMake', vehicleInfo.make || 'Unknown');
    formData.append('vehicleModel', vehicleInfo.model || 'Unknown');
    formData.append('vehicleYear', vehicleInfo.year || new Date().getFullYear() - 5);
    formData.append('engineType', vehicleInfo.engineType || 'petrol');
    formData.append('bsVersion', vehicleInfo.bsVersion || 'BS4');
    
    // Environmental data
    if (environmentalData.temperature) {
      formData.append('temperature', environmentalData.temperature);
    }
    if (environmentalData.humidity) {
      formData.append('humidity', environmentalData.humidity);
    }
    if (environmentalData.windSpeed) {
      formData.append('windSpeed', environmentalData.windSpeed);
    }
    if (environmentalData.airPressure) {
      formData.append('airPressure', environmentalData.airPressure);
    }
    
    if (location) {
      formData.append('latitude', location.latitude);
      formData.append('longitude', location.longitude);
    }

    const response = await api.post('/upload-analyze', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        console.log(`Upload progress: ${percentCompleted}%`);
      },
    });
    
    return response.data;
  },

  // AI-powered analysis without file upload (for re-analysis)
  analyzeWithAI: async (testId, vehicleInfo, environmentalData = {}) => {
    const response = await api.post('/ai/analyze-existing', {
      testId,
      vehicleInfo,
      environmentalData
    });
    return response.data;
  },

  // Get test results
  getTestResult: async (testId) => {
    const response = await api.get(`/tests/${testId}`);
    return response.data;
  },

  // Get user's test history
  getTestHistory: async (userId) => {
    const response = await api.get(`/history/${userId}`);
    return response.data;
  },

  // Vehicle management
  addVehicle: async (vehicleData) => {
    const response = await api.post('/vehicles', vehicleData);
    return response.data;
  },

  getUserVehicles: async (userId) => {
    const response = await api.get(`/vehicles/${userId}`);
    return response.data;
  },
};

export const governmentService = {
  // Get dashboard data
  getDashboard: async () => {
    const response = await api.get('/government/dashboard');
    return response.data;
  },

  // Get emission trends
  getTrends: async () => {
    const response = await api.get('/government/trends');
    return response.data;
  },

  // Get hotspots
  getHotspots: async () => {
    const response = await api.get('/government/hotspots');
    return response.data;
  },
};

export const fleetService = {
  // Get fleet data
  getFleet: async (fleetId) => {
    const response = await api.get(`/fleet/${fleetId}`);
    return response.data;
  },

  // Add vehicle to fleet
  addVehicle: async (vehicleData) => {
    const response = await api.post('/fleet/vehicle', vehicleData);
    return response.data;
  },

  // Update vehicle status
  updateVehicleStatus: async (vehicleId, status) => {
    const response = await api.put(`/fleet/vehicle/${vehicleId}`, { emission_status: status });
    return response.data;
  },

  // AI-powered fleet analysis
  analyzeFleet: async (fleetId, vehicleIds = [], environmentalData = {}) => {
    const response = await api.post('/fleet/analyze', {
      fleetId,
      vehicleIds,
      environmentalData
    });
    return response.data;
  },
};

export const aiService = {
  // Get AI model status
  getAIStatus: async () => {
    const response = await api.get('/ai/status');
    return response.data;
  },

  // Direct AI analysis without file upload
  analyzeVehicle: async (vehicleInfo, environmentalData = {}) => {
    const response = await api.post('/upload-analyze', {
      vehicleType: vehicleInfo.type || 'Car',
      vehicleMake: vehicleInfo.make || 'Unknown',
      vehicleModel: vehicleInfo.model || 'Unknown',
      vehicleYear: vehicleInfo.year || new Date().getFullYear() - 5,
      engineType: vehicleInfo.engineType || 'petrol',
      bsVersion: vehicleInfo.bsVersion || 'BS4',
      ...environmentalData
    });
    return response.data;
  },

  // Get AI insights for a vehicle
  getAIInsights: async (vehicleInfo) => {
    const status = await aiService.getAIStatus();
    const analysis = await aiService.analyzeVehicle(vehicleInfo);
    
    return {
      modelStatus: status.data,
      analysis: analysis.data,
      insights: analysis.data.ai_insights || [],
      recommendations: analysis.data.recommendations || []
    };
  }
};

// Utility functions
export const formatEmissionScore = (score) => {
  return Math.round(score);
};

export const getRiskColor = (risk) => {
  switch (risk.toLowerCase()) {
    case 'high':
      return 'text-red-700 bg-red-100';
    case 'medium':
      return 'text-yellow-800 bg-yellow-100';
    case 'low':
      return 'text-primary-700 bg-primary-100';
    default:
      return 'text-neutral-700 bg-neutral-100';
  }
};

export const getRiskLabel = (risk) => {
  switch (risk.toLowerCase()) {
    case 'high':
      return 'HIGH RISK';
    case 'medium':
      return 'MEDIUM RISK';
    case 'low':
      return 'LOW RISK';
    default:
      return 'UNKNOWN';
  }
};

export const calculateProgressColor = (score) => {
  if (score >= 80) return '#059669'; // Green for good
  if (score >= 60) return '#F59E0B'; // Yellow for okay
  return '#EF4444'; // Red for poor
};

export const getRecommendationColor = (priority) => {
  switch (priority.toLowerCase()) {
    case 'high':
    case 'critical':
      return 'text-red-700 bg-red-50 border-red-200';
    case 'medium':
      return 'text-yellow-700 bg-yellow-50 border-yellow-200';
    case 'low':
      return 'text-primary-700 bg-primary-50 border-primary-200';
    default:
      return 'text-neutral-700 bg-neutral-50 border-neutral-200';
  }
};

// AI-specific utility functions
export const getDPCCComplianceColor = (compliant) => {
  return compliant ? 'text-green-700 bg-green-100' : 'text-red-700 bg-red-100';
};

export const getDPCCComplianceLabel = (compliant) => {
  return compliant ? 'COMPLIANT' : 'VIOLATION';
};

export const getSmokeColorLabel = (color) => {
  const colorMap = {
    'transparent': 'Transparent',
    'light_grey': 'Light Grey',
    'grey': 'Grey',
    'blue': 'Blue',
    'black': 'Black',
    'white': 'White'
  };
  return colorMap[color] || color;
};

export const getSmokeColorColor = (color) => {
  const colorMap = {
    'transparent': 'text-green-700 bg-green-100',
    'light_grey': 'text-blue-700 bg-blue-100',
    'grey': 'text-yellow-700 bg-yellow-100',
    'blue': 'text-purple-700 bg-purple-100',
    'black': 'text-red-700 bg-red-100',
    'white': 'text-gray-700 bg-gray-100'
  };
  return colorMap[color] || 'text-neutral-700 bg-neutral-100';
};

export const formatAIIProcessingMethod = (method) => {
  switch (method) {
    case 'enhanced_ai_simulation':
      return 'Enhanced AI Analysis';
    case 'ai_models':
      return 'Deep Learning Models';
    default:
      return 'AI Analysis';
  }
};

export const calculateEnvironmentalImpact = (pm25, pm10) => {
  const impactScore = (pm25 / 75 + pm10 / 100) / 2 * 100;
  
  if (impactScore > 80) return { level: 'Severe', color: 'red' };
  if (impactScore > 60) return { level: 'High', color: 'orange' };
  if (impactScore > 40) return { level: 'Moderate', color: 'yellow' };
  if (impactScore > 20) return { level: 'Low', color: 'green' };
  return { level: 'Minimal', color: 'blue' };
};

export const getMaintenancePriority = (healthScore, riskLevel) => {
  if (healthScore < 30 || riskLevel === 'HIGH') {
    return { priority: 'URGENT', color: 'red', urgency: 5 };
  }
  if (healthScore < 50) {
    return { priority: 'HIGH', color: 'orange', urgency: 4 };
  }
  if (healthScore < 70) {
    return { priority: 'MEDIUM', color: 'yellow', urgency: 3 };
  }
  return { priority: 'LOW', color: 'green', urgency: 1 };
};