/**
 * Enhanced AI Analysis Results Component
 * Displays comprehensive AI analysis results with real-time insights
 */

import React from 'react';
import {
  Brain,
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Gauge,
  Wrench,
  Eye,
  Activity,
  Shield,
  Zap,
  Info
} from 'lucide-react';
import {
  getDPCCComplianceColor,
  getDPCCComplianceLabel,
  getSmokeColorLabel,
  getSmokeColorColor,
  formatAIIProcessingMethod,
  calculateEnvironmentalImpact,
  getMaintenancePriority
} from '../services/api';

const EnhancedAIResults = ({ analysisData }) => {
  if (!analysisData) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
        <Brain className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600">No AI analysis data available</p>
      </div>
    );
  }

  const {
    smoke_density,
    pm25_estimate,
    pm10_estimate,
    engine_health_score,
    pollution_risk,
    dpcc_compliant,
    smoke_color,
    color_analysis,
    recommendations,
    analysis_confidence,
    processing_method,
    timestamp,
    vehicle_info,
    environmental_data,
    ai_insights
  } = analysisData;

  const environmentalImpact = calculateEnvironmentalImpact(pm25_estimate, pm10_estimate);
  const maintenancePriority = getMaintenancePriority(engine_health_score, pollution_risk);

  return (
    <div className="space-y-6">
      {/* AI Analysis Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Brain className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">AI Analysis Complete</h2>
              <p className="text-blue-100">{formatAIIProcessingMethod(processing_method)}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-blue-100">Analysis Confidence</div>
            <div className="text-2xl font-bold">{Math.round(analysis_confidence * 100)}%</div>
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* PM2.5 Level */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-600">PM2.5 Level</h3>
            <Activity className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{pm25_estimate} µg/m³</div>
          <div className="mt-2">
            <div className="flex items-center text-sm text-gray-500">
              <TrendingUp className="w-4 h-4 mr-1" />
              <span>DPCC Limit: 35 µg/m³</span>
            </div>
            {pm25_estimate > 35 && (
              <div className="text-xs text-red-600 mt-1">
                ⚠️ Exceeds DPCC limit by {(pm25_estimate - 35).toFixed(1)} µg/m³
              </div>
            )}
          </div>
        </div>

        {/* PM10 Level */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-600">PM10 Level</h3>
            <Gauge className="w-5 h-5 text-green-500" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{pm10_estimate} µg/m³</div>
          <div className="mt-2">
            <div className="flex items-center text-sm text-gray-500">
              <TrendingUp className="w-4 h-4 mr-1" />
              <span>DPCC Limit: 100 µg/m³</span>
            </div>
            {pm10_estimate > 100 && (
              <div className="text-xs text-red-600 mt-1">
                ⚠️ Exceeds DPCC limit by {(pm10_estimate - 100).toFixed(1)} µg/m³
              </div>
            )}
          </div>
        </div>

        {/* Engine Health */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-600">Engine Health</h3>
            <Wrench className="w-5 h-5 text-orange-500" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{engine_health_score}/100</div>
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="h-2 rounded-full transition-all duration-300"
                style={{ 
                  width: `${engine_health_score}%`,
                  backgroundColor: calculateProgressColor(engine_health_score)
                }}
              />
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {engine_health_score >= 80 ? 'Excellent' : 
               engine_health_score >= 60 ? 'Good' : 
               engine_health_score >= 40 ? 'Fair' : 'Poor'}
            </div>
          </div>
        </div>

        {/* Smoke Density */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-600">Smoke Density</h3>
            <Eye className="w-5 h-5 text-gray-500" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{smoke_density}%</div>
          <div className="mt-2">
            <div className="flex items-center text-sm text-gray-500">
              <TrendingUp className="w-4 h-4 mr-1" />
              <span>Limit: 25%</span>
            </div>
            {smoke_density > 25 && (
              <div className="text-xs text-red-600 mt-1">
                ⚠️ Exceeds limit by {(smoke_density - 25).toFixed(1)}%
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compliance and Risk Assessment */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* DPCC Compliance */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Shield className="w-6 h-6 text-blue-500" />
            <h3 className="text-lg font-semibold text-gray-900">DPCC Compliance</h3>
          </div>
          <div className="flex items-center space-x-2">
            {dpcc_compliant ? (
              <CheckCircle className="w-6 h-6 text-green-500" />
            ) : (
              <XCircle className="w-6 h-6 text-red-500" />
            )}
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getDPCCComplianceColor(dpcc_compliant)}`}>
              {getDPCCComplianceLabel(dpcc_compliant)}
            </span>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            {dpcc_compliant 
              ? '✓ Vehicle meets Delhi Pollution Control Committee standards'
              : '✗ Vehicle violates DPCC emission standards'
            }
          </div>
        </div>

        {/* Pollution Risk */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-4">
            <AlertTriangle className="w-6 h-6 text-orange-500" />
            <h3 className="text-lg font-semibold text-gray-900">Pollution Risk</h3>
          </div>
          <div className="flex items-center space-x-2">
            {pollution_risk === 'HIGH' && <AlertTriangle className="w-6 h-6 text-red-500" />}
            {pollution_risk === 'MEDIUM' && <AlertTriangle className="w-6 h-6 text-yellow-500" />}
            {pollution_risk === 'LOW' && <CheckCircle className="w-6 h-6 text-green-500" />}
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRiskColor(pollution_risk)}`}>
              {getRiskLabel(pollution_risk)}
            </span>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            Environmental impact: {environmentalImpact.level}
          </div>
        </div>

        {/* Smoke Color Analysis */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Eye className="w-6 h-6 text-purple-500" />
            <h3 className="text-lg font-semibold text-gray-900">Smoke Analysis</h3>
          </div>
          <div className="flex items-center space-x-2">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSmokeColorColor(smoke_color)}`}>
              {getSmokeColorLabel(smoke_color)}
            </span>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            <div>Intensity: {color_analysis?.intensity?.toFixed(1) || 0}%</div>
            <div>Opacity: {color_analysis?.opacity || 0}%</div>
            <div>Combustion: {color_analysis?.combustion_quality || 'Unknown'}</div>
          </div>
        </div>
      </div>

      {/* Maintenance Priority */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center space-x-3 mb-4">
          <Zap className="w-6 h-6 text-yellow-500" />
          <h3 className="text-lg font-semibold text-gray-900">Maintenance Priority</h3>
        </div>
        <div className="flex items-center space-x-4">
          <div className={`px-4 py-2 rounded-lg font-medium ${
            maintenancePriority.color === 'red' ? 'bg-red-100 text-red-800' :
            maintenancePriority.color === 'orange' ? 'bg-orange-100 text-orange-800' :
            maintenancePriority.color === 'yellow' ? 'bg-yellow-100 text-yellow-800' :
            'bg-green-100 text-green-800'
          }`}>
            {maintenancePriority.priority} PRIORITY
          </div>
          <div className="text-gray-600">
            Score: {engine_health_score}/100
          </div>
          <div className="text-gray-600">
            Risk: {pollution_risk}
          </div>
        </div>
      </div>

      {/* AI Recommendations */}
      {recommendations && recommendations.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Brain className="w-6 h-6 text-indigo-500" />
            <h3 className="text-lg font-semibold text-gray-900">AI Recommendations</h3>
          </div>
          <div className="space-y-4">
            {recommendations.map((rec, index) => (
              <div key={index} className={`p-4 rounded-lg border ${getRecommendationColor(rec.priority)}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold mb-1">{rec.title}</h4>
                    <p className="text-sm mb-2">{rec.description}</p>
                    {rec.estimated_cost && (
                      <div className="text-sm font-medium">
                        Estimated Cost: {rec.estimated_cost}
                      </div>
                    )}
                    {rec.timeframe && (
                      <div className="text-sm">
                        Timeframe: {rec.timeframe}
                      </div>
                    )}
                    {rec.checks && rec.checks.length > 0 && (
                      <div className="mt-2">
                        <div className="text-sm font-medium">Checks required:</div>
                        <ul className="text-sm list-disc list-inside">
                          {rec.checks.map((check, i) => (
                            <li key={i}>{check}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Insights */}
      {ai_insights && ai_insights.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Info className="w-6 h-6 text-blue-500" />
            <h3 className="text-lg font-semibold text-gray-900">AI Insights</h3>
          </div>
          <div className="space-y-2">
            {ai_insights.map((insight, index) => (
              <div key={index} className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                <p className="text-sm text-gray-700">{insight}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Vehicle and Environmental Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Vehicle Information */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Vehicle Information</h3>
          <div className="space-y-2 text-sm">
            <div><span className="font-medium">Type:</span> {vehicle_info?.type || 'Unknown'}</div>
            <div><span className="font-medium">Make:</span> {vehicle_info?.make || 'Unknown'}</div>
            <div><span className="font-medium">Model:</span> {vehicle_info?.model || 'Unknown'}</div>
            <div><span className="font-medium">Year:</span> {vehicle_info?.year || 'Unknown'}</div>
            <div><span className="font-medium">Engine Type:</span> {vehicle_info?.engineType || 'Unknown'}</div>
            <div><span className="font-medium">BS Version:</span> {vehicle_info?.bsVersion || 'Unknown'}</div>
          </div>
        </div>

        {/* Environmental Conditions */}
        {environmental_data && (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Environmental Conditions</h3>
            <div className="space-y-2 text-sm">
              <div><span className="font-medium">Temperature:</span> {environmental_data.temperature}°C</div>
              <div><span className="font-medium">Humidity:</span> {environmental_data.humidity}%</div>
              <div><span className="font-medium">Wind Speed:</span> {environmental_data.windSpeed} m/s</div>
              <div><span className="font-medium">Air Pressure:</span> {environmental_data.airPressure} hPa</div>
            </div>
          </div>
        )}
      </div>

      {/* Analysis Metadata */}
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="text-xs text-gray-500 space-y-1">
          <div><span className="font-medium">Analysis Time:</span> {new Date(timestamp).toLocaleString()}</div>
          <div><span className="font-medium">Processing Method:</span> {formatAIIProcessingMethod(processing_method)}</div>
          <div><span className="font-medium">AI Confidence:</span> {Math.round(analysis_confidence * 100)}%</div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedAIResults;