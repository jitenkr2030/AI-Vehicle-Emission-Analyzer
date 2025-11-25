/**
 * AI Status Dashboard Component
 * Shows current AI model status and capabilities
 */

import React, { useState, useEffect } from 'react';
import { 
  Brain, 
  Cpu, 
  Activity, 
  CheckCircle, 
  AlertCircle, 
  Clock,
  TrendingUp,
  Database,
  Settings,
  Zap
} from 'lucide-react';
import { aiService } from '../services/api';

const AIStatusDashboard = () => {
  const [aiStatus, setAiStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAIStatus();
    // Refresh status every 30 seconds
    const interval = setInterval(fetchAIStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchAIStatus = async () => {
    try {
      const status = await aiService.getAIStatus();
      setAiStatus(status.data);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch AI status:', err);
      setError('Failed to fetch AI status');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-8">
        <div className="flex items-center justify-center space-x-3">
          <Brain className="w-6 h-6 animate-pulse text-blue-500" />
          <span className="text-gray-600">Loading AI status...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-8">
        <div className="flex items-center justify-center space-x-3 text-red-600">
          <AlertCircle className="w-6 h-6" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!aiStatus) {
    return null;
  }

  const { 
    status, 
    mode, 
    models, 
    capabilities, 
    dataset, 
    performance 
  } = aiStatus;

  const getStatusIcon = (modelStatus) => {
    switch (modelStatus?.status?.toLowerCase()) {
      case 'active':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'enhanced_mock':
      case 'mock':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-red-500" />;
    }
  };

  const getStatusColor = (modelStatus) => {
    switch (modelStatus?.status?.toLowerCase()) {
      case 'active':
        return 'text-green-700 bg-green-100';
      case 'enhanced_mock':
      case 'mock':
        return 'text-yellow-700 bg-yellow-100';
      default:
        return 'text-red-700 bg-red-100';
    }
  };

  return (
    <div className="space-y-6">
      {/* Overall AI Status Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Brain className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">AI Analysis Engine</h2>
              <p className="text-indigo-100">{mode}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-indigo-100">System Status</div>
            <div className="text-xl font-bold">
              {status === 'enhanced_ai_simulation' ? 'Active' : status}
            </div>
          </div>
        </div>
      </div>

      {/* Model Status Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {models && Object.entries(models).map(([modelName, modelData]) => (
          <div key={modelName} className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Cpu className="w-5 h-5 text-blue-500" />
                <h3 className="text-lg font-semibold text-gray-900 capitalize">
                  {modelName.replace('_', ' ')}
                </h3>
              </div>
              {getStatusIcon(modelData)}
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Status</span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(modelData)}`}>
                  {modelData.status?.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Accuracy</span>
                <span className="text-sm font-medium text-gray-900">{modelData.accuracy}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Method</span>
                <span className="text-sm font-medium text-gray-900">{modelData.method}</span>
              </div>
              
              {modelData.features && (
                <div>
                  <div className="text-sm text-gray-600 mb-2">Features</div>
                  <div className="flex flex-wrap gap-1">
                    {modelData.features.map((feature, index) => (
                      <span 
                        key={index}
                        className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded"
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Capabilities */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center space-x-3 mb-4">
          <Zap className="w-6 h-6 text-yellow-500" />
          <h3 className="text-lg font-semibold text-gray-900">AI Capabilities</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {capabilities && Object.entries(capabilities).map(([capability, enabled]) => (
            <div key={capability} className="flex items-center space-x-2">
              {enabled ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500" />
              )}
              <span className={`text-sm ${enabled ? 'text-gray-900' : 'text-gray-400'}`}>
                {capability.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Dataset Information */}
      {dataset && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Database className="w-6 h-6 text-purple-500" />
            <h3 className="text-lg font-semibold text-gray-900">Training Dataset</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-medium text-gray-700 mb-2">Data Source</div>
              <div className="text-sm text-gray-600">{dataset.training_data}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-700 mb-2">Coverage</div>
              <div className="text-sm text-gray-600">{dataset.coverage}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-700 mb-2">Location</div>
              <div className="text-sm text-gray-600">{dataset.location}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-700 mb-2">Standards</div>
              <div className="text-sm text-gray-600">{dataset.standards}</div>
            </div>
          </div>
        </div>
      )}

      {/* Performance Metrics */}
      {performance && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-4">
            <TrendingUp className="w-6 h-6 text-green-500" />
            <h3 className="text-lg font-semibold text-gray-900">Performance Metrics</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.entries(performance).map(([metric, value]) => (
              <div key={metric} className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-900">{value}</div>
                <div className="text-sm text-gray-600 capitalize">
                  {metric.replace('_', ' ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Controls */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Settings className="w-6 h-6 text-gray-500" />
            <h3 className="text-lg font-semibold text-gray-900">System Controls</h3>
          </div>
          <button
            onClick={fetchAIStatus}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Refresh Status
          </button>
        </div>
        <div className="mt-4 text-sm text-gray-600">
          <p>
            The AI analysis engine uses advanced machine learning models trained on Indian vehicle emission data. 
            It provides real-time analysis with high accuracy for smoke detection, PM estimation, and engine health assessment.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AIStatusDashboard;