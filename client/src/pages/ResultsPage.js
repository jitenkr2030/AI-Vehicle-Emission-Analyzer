import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Download, 
  Share2, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  TrendingUp,
  TrendingDown,
  Wind,
  Gauge,
  Wrench
} from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { emissionService, getRiskColor, getRiskLabel, calculateProgressColor } from '../services/api';
import toast from 'react-hot-toast';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const ResultsPage = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTestResult();
  }, [testId]);

  const fetchTestResult = async () => {
    try {
      const response = await emissionService.getTestResult(testId);
      if (response.success) {
        setTestResult(response.data);
      } else {
        throw new Error(response.message);
      }
    } catch (err) {
      setError(err.message);
      toast.error('Failed to load test results');
    } finally {
      setLoading(false);
    }
  };

  const getRecommendationIcon = (type) => {
    switch (type) {
      case 'urgent': return XCircle;
      case 'maintenance': return Wrench;
      case 'diagnosis': return AlertTriangle;
      case 'oil': return AlertTriangle;
      case 'turbo': return AlertTriangle;
      case 'coolant': return AlertTriangle;
      case 'environmental': return Wind;
      default: return AlertTriangle;
    }
  };

  const CircularProgress = ({ score, size = 200, strokeWidth = 8 }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (score / 100) * circumference;
    const color = calculateProgressColor(score);

    return (
      <div className="relative inline-flex items-center justify-center">
        <svg width={size} height={size} className="progress-ring">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E5E7EB"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="progress-ring-circle"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold" style={{ color }}>
            {Math.round(score)}
          </span>
          <span className="text-sm text-neutral-600">Engine Health</span>
        </div>
      </div>
    );
  };

  const MetricCard = ({ icon: Icon, title, value, unit, color, trend }) => (
    <div className="dashboard-card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3">
          <Icon className={color} size={24} />
          <h3 className="font-semibold">{title}</h3>
        </div>
        {trend && (
          <div className={`flex items-center space-x-1 ${trend > 0 ? 'text-red-500' : 'text-green-500'}`}>
            {trend > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            <span className="text-sm font-medium">{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
      <div className="text-2xl font-bold">
        {value}
        {unit && <span className="text-sm font-normal text-neutral-600 ml-1">{unit}</span>}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="dashboard-card text-center">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p>Loading test results...</p>
        </div>
      </div>
    );
  }

  if (error || !testResult) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="dashboard-card text-center">
          <XCircle className="mx-auto text-red-500 mb-4" size={64} />
          <h2 className="text-2xl font-semibold mb-2">Test Result Not Found</h2>
          <p className="text-neutral-600 mb-4">
            {error || 'The requested test result could not be found.'}
          </p>
          <button
            onClick={() => navigate('/history')}
            className="primary-button"
          >
            View History
          </button>
        </div>
      </div>
    );
  }

  const colorAnalysis = testResult.color_analysis || {};
  const recommendations = testResult.recommendations || [];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/history')}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-3xl font-bold">Emission Analysis Results</h1>
            <p className="text-neutral-600">
              Test completed on {new Date(testResult.tested_at).toLocaleDateString()}
            </p>
          </div>
        </div>
        
        <div className="flex space-x-2">
          <button className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
            <Download size={20} />
          </button>
          <button className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
            <Share2 size={20} />
          </button>
        </div>
      </div>

      {/* Risk Assessment */}
      <div className="dashboard-card text-center">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold mb-2">Pollution Risk Assessment</h2>
          <div className={`inline-block px-4 py-2 rounded-full text-lg font-semibold ${getRiskColor(testResult.pollution_risk)}`}>
            {getRiskLabel(testResult.pollution_risk)}
          </div>
        </div>
        
        {testResult.pollution_risk === 'HIGH' && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-left">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="text-red-500 flex-shrink-0 mt-1" size={20} />
              <div>
                <h3 className="font-semibold text-red-800">Immediate Attention Required</h3>
                <p className="text-red-700 text-sm mt-1">
                  Your vehicle is emitting pollution levels that exceed recommended standards. 
                  Immediate service is recommended to prevent environmental impact and potential fines.
                </p>
              </div>
            </div>
          </div>
        )}
        
        {testResult.pollution_risk === 'LOW' && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-left">
            <div className="flex items-start space-x-3">
              <CheckCircle className="text-green-500 flex-shrink-0 mt-1" size={20} />
              <div>
                <h3 className="font-semibold text-green-800">Good Emission Levels</h3>
                <p className="text-green-700 text-sm mt-1">
                  Your vehicle is operating within acceptable emission limits. 
                  Continue regular maintenance to keep it that way.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Engine Health Score */}
      <div className="dashboard-card text-center">
        <h2 className="text-2xl font-semibold mb-6">Engine Health Assessment</h2>
        <div className="flex justify-center">
          <CircularProgress score={testResult.engine_health_score} />
        </div>
        <div className="mt-4">
          <p className="text-lg">
            {testResult.engine_health_score >= 80 && "Excellent engine performance!"}
            {testResult.engine_health_score >= 60 && testResult.engine_health_score < 80 && "Engine performance is good, minor maintenance recommended."}
            {testResult.engine_health_score >= 40 && testResult.engine_health_score < 60 && "Engine needs attention. Schedule service soon."}
            {testResult.engine_health_score < 40 && "Engine requires immediate professional inspection."}
          </p>
        </div>
      </div>

      {/* Emission Metrics */}
      <div className="dashboard-grid">
        <MetricCard
          icon={Wind}
          title="PM2.5 Estimate"
          value={testResult.pm25_estimate}
          unit="μg/m³"
          color="text-blue-500"
          trend={testResult.pm25_estimate > 75 ? 15 : testResult.pm25_estimate > 35 ? -5 : -10}
        />
        <MetricCard
          icon={Wind}
          title="PM10 Estimate"
          value={testResult.pm10_estimate}
          unit="μg/m³"
          color="text-orange-500"
          trend={testResult.pm10_estimate > 100 ? 12 : testResult.pm10_estimate > 50 ? -3 : -8}
        />
        <MetricCard
          icon={Gauge}
          title="Smoke Density"
          value={testResult.smoke_density}
          unit="opacity"
          color={testResult.smoke_density > 60 ? "text-red-500" : testResult.smoke_density > 30 ? "text-yellow-500" : "text-green-500"}
          trend={testResult.smoke_density > 60 ? 8 : -2}
        />
      </div>

      {/* Smoke Color Analysis */}
      {colorAnalysis.dominant_color && (
        <div className="dashboard-card">
          <h2 className="text-xl font-semibold mb-4">Smoke Color Analysis</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold mb-1">{colorAnalysis.intensity}%</div>
              <div className="text-sm text-neutral-600">Density</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold mb-1">{colorAnalysis.transparency}%</div>
              <div className="text-sm text-neutral-600">Transparency</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold mb-1 capitalize">{colorAnalysis.dominant_color}</div>
              <div className="text-sm text-neutral-600">Dominant Color</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold mb-1">High</div>
              <div className="text-sm text-neutral-600">Visibility</div>
            </div>
          </div>
        </div>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="dashboard-card">
          <h2 className="text-xl font-semibold mb-4">Recommendations</h2>
          <div className="space-y-4">
            {recommendations.map((rec, index) => {
              const Icon = getRecommendationIcon(rec.type);
              return (
                <div
                  key={index}
                  className={`p-4 rounded-lg border ${
                    rec.priority === 'high' 
                      ? 'bg-red-50 border-red-200' 
                      : rec.priority === 'medium' 
                        ? 'bg-yellow-50 border-yellow-200' 
                        : 'bg-blue-50 border-blue-200'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <Icon 
                      className={
                        rec.priority === 'high' 
                          ? 'text-red-500' 
                          : rec.priority === 'medium' 
                            ? 'text-yellow-500' 
                            : 'text-blue-500'
                      } 
                      size={20} 
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold">{rec.title}</h3>
                      <p className="text-sm mt-1 text-neutral-600">{rec.description}</p>
                      <div className={`inline-block px-2 py-1 rounded-full text-xs font-medium mt-2 ${
                        rec.priority === 'high' 
                          ? 'bg-red-200 text-red-800' 
                          : rec.priority === 'medium' 
                            ? 'bg-yellow-200 text-yellow-800' 
                            : 'bg-blue-200 text-blue-800'
                      }`}>
                        {rec.priority.toUpperCase()} PRIORITY
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Environmental Impact */}
      <div className="dashboard-card">
        <h2 className="text-xl font-semibold mb-4">Environmental Impact</h2>
        <div className="bg-gradient-to-r from-primary-50 to-secondary-50 p-6 rounded-lg">
          <div className="text-center">
            <div className="text-3xl font-bold text-primary-600 mb-2">
              {Math.max(0, Math.round((100 - testResult.pm25_estimate) * 0.23))}%
            </div>
            <div className="text-neutral-700">PM2.5 Reduction Contribution</div>
            <div className="text-sm text-neutral-600 mt-2">
              You've helped reduce air pollution by maintaining your vehicle properly
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <button
          onClick={() => navigate('/camera')}
          className="primary-button"
        >
          Run New Test
        </button>
        <button
          onClick={() => navigate('/history')}
          className="secondary-button"
        >
          View Test History
        </button>
        <button
          onClick={() => navigate('/dashboard')}
          className="secondary-button"
        >
          Government Dashboard
        </button>
      </div>
    </div>
  );
};

export default ResultsPage;