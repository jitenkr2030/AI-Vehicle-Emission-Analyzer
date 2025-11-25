/**
 * Enhanced Camera Page with AI Analysis
 * Captures video and performs real-time AI emission analysis
 */

import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import { 
  Camera, 
  StopCircle, 
  Play, 
  ArrowLeft, 
  MapPin, 
  Thermometer,
  Wind,
  Droplets,
  Brain,
  Gauge,
  AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { emissionService, aiService } from '../services/api';
import { useAuth } from '../hooks/useAuth';

const EnhancedCameraPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const webcamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(user?.vehicles?.[0]?.id || '');
  const [location, setLocation] = useState(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [environmentalData, setEnvironmentalData] = useState({
    temperature: 25,
    humidity: 60,
    windSpeed: 5,
    airPressure: 1013
  });
  const [vehicleInfo, setVehicleInfo] = useState({
    type: 'Car',
    make: '',
    model: '',
    year: new Date().getFullYear() - 5,
    engineType: 'petrol',
    bsVersion: 'BS4'
  });
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [showQuickAnalysis, setShowQuickAnalysis] = useState(false);

  // Get user's location for hotspot tracking
  React.useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.log('Location access denied:', error);
        }
      );
    }
  }, []);

  // Handle recording timer
  React.useEffect(() => {
    let interval;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const startRecording = useCallback(() => {
    const stream = webcamRef.current?.stream;
    if (stream) {
      const mediaRecorder = new MediaRecorder(stream);
      const chunks = [];
      
      mediaRecorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/mp4' });
        const videoFile = new File([blob], 'emission-test.mp4', { type: 'video/mp4' });
        setRecordedVideo(videoFile);
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleQuickAIAnalysis = async () => {
    if (!selectedVehicle) {
      toast.error('Please select a vehicle');
      return;
    }

    setIsAnalyzing(true);
    setShowQuickAnalysis(true);

    try {
      // Use AI service for direct analysis without video
      const analysisData = await aiService.analyzeVehicle(vehicleInfo, environmentalData);
      setAiAnalysis(analysisData.data);
      toast.success('Quick AI analysis completed!');
      
      // Auto-navigate to results after 3 seconds
      setTimeout(() => {
        navigate('/results/demo', { state: { analysisData: analysisData.data } });
      }, 3000);

    } catch (error) {
      console.error('Quick AI analysis failed:', error);
      toast.error('AI analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFullAnalysis = async () => {
    if (!recordedVideo) {
      toast.error('Please record a video first');
      return;
    }

    if (!selectedVehicle) {
      toast.error('Please select a vehicle');
      return;
    }

    setIsAnalyzing(true);

    try {
      // Get full vehicle info
      const fullVehicleInfo = {
        id: selectedVehicle,
        ...vehicleInfo
      };

      // Perform full analysis with video
      const response = await emissionService.uploadAndAnalyze(
        recordedVideo,
        fullVehicleInfo,
        location,
        environmentalData
      );

      toast.success('AI analysis completed successfully!');
      
      // Navigate to results page with analysis data
      navigate('/results/' + response.data.testId, { 
        state: { analysisData: response.data } 
      });

    } catch (error) {
      console.error('Analysis failed:', error);
      toast.error('Analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate('/dashboard')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <h1 className="text-xl font-semibold text-gray-900">Enhanced AI Analysis</h1>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Brain className="w-4 h-4 text-blue-500" />
              <span>AI-Powered Analysis</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Camera Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Camera View */}
            <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
              <div className="aspect-video relative bg-gray-900">
                <Webcam
                  ref={webcamRef}
                  className="w-full h-full object-cover"
                  screenshotFormat="image/jpeg"
                  videoConstraints={{
                    width: 1280,
                    height: 720,
                    facingMode: "environment"
                  }}
                />
                
                {/* Recording Overlay */}
                {isRecording && (
                  <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                    <span>REC {formatTime(recordingTime)}</span>
                  </div>
                )}

                {/* AI Analysis Status */}
                {isAnalyzing && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="bg-white rounded-lg p-6 text-center">
                      <Brain className="w-8 h-8 text-blue-500 mx-auto mb-3 animate-pulse" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Analysis in Progress</h3>
                      <p className="text-gray-600">Processing your vehicle data...</p>
                      <div className="mt-4">
                        <div className="w-48 bg-gray-200 rounded-full h-2">
                          <div className="bg-blue-500 h-2 rounded-full animate-pulse" style={{width: '60%'}}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Camera Controls */}
              <div className="p-4 border-t">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    {!isRecording ? (
                      <button
                        onClick={startRecording}
                        className="flex items-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Start Recording</span>
                      </button>
                    ) : (
                      <button
                        onClick={stopRecording}
                        className="flex items-center space-x-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                      >
                        <StopCircle className="w-4 h-4" />
                        <span>Stop Recording</span>
                      </button>
                    )}
                    
                    {recordedVideo && (
                      <div className="text-sm text-gray-600">
                        <Play className="w-4 h-4 inline mr-1" />
                        Video recorded ({Math.round(recordedVideo.size / 1024)} KB)
                      </div>
                    )}
                  </div>
                  
                  <div className="text-sm text-gray-500">
                    Recommended: 30-60 seconds
                  </div>
                </div>
              </div>
            </div>

            {/* Quick AI Analysis Option */}
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-6">
              <div className="flex items-center space-x-3 mb-4">
                <Brain className="w-6 h-6 text-purple-500" />
                <h3 className="text-lg font-semibold text-gray-900">Quick AI Analysis</h3>
              </div>
              <p className="text-gray-600 mb-4">
                Get instant AI-powered emission analysis without recording a video. Perfect for quick assessments.
              </p>
              <button
                onClick={handleQuickAIAnalysis}
                disabled={isAnalyzing || !selectedVehicle}
                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Brain className="w-5 h-5" />
                <span>{isAnalyzing ? 'Analyzing...' : 'Quick AI Analysis'}</span>
              </button>
              
              {showQuickAnalysis && aiAnalysis && (
                <div className="mt-4 p-4 bg-white rounded-lg border">
                  <h4 className="font-semibold text-gray-900 mb-2">Quick Analysis Preview</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">PM2.5:</span>
                      <span className="ml-2 font-medium">{aiAnalysis.pm25_estimate} µg/m³</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Engine Health:</span>
                      <span className="ml-2 font-medium">{aiAnalysis.engine_health_score}/100</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Pollution Risk:</span>
                      <span className="ml-2 font-medium">{aiAnalysis.pollution_risk}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">DPCC Status:</span>
                      <span className={`ml-2 font-medium ${aiAnalysis.dpcc_compliant ? 'text-green-600' : 'text-red-600'}`}>
                        {aiAnalysis.dpcc_compliant ? 'Compliant' : 'Violation'}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Redirecting to detailed results in 3 seconds...
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Configuration Panel */}
          <div className="space-y-6">
            {/* Vehicle Selection */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Vehicle Information</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vehicle Type
                  </label>
                  <select
                    value={vehicleInfo.type}
                    onChange={(e) => setVehicleInfo(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="Car">Car</option>
                    <option value="Motorcycle">Motorcycle</option>
                    <option value="Bus">Bus</option>
                    <option value="Truck">Truck</option>
                    <option value="Auto">Auto Rickshaw</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Make
                  </label>
                  <input
                    type="text"
                    value={vehicleInfo.make}
                    onChange={(e) => setVehicleInfo(prev => ({ ...prev, make: e.target.value }))}
                    placeholder="e.g., Maruti Suzuki"
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Model
                  </label>
                  <input
                    type="text"
                    value={vehicleInfo.model}
                    onChange={(e) => setVehicleInfo(prev => ({ ...prev, model: e.target.value }))}
                    placeholder="e.g., Swift"
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Year
                    </label>
                    <input
                      type="number"
                      value={vehicleInfo.year}
                      onChange={(e) => setVehicleInfo(prev => ({ ...prev, year: parseInt(e.target.value) }))}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Engine Type
                    </label>
                    <select
                      value={vehicleInfo.engineType}
                      onChange={(e) => setVehicleInfo(prev => ({ ...prev, engineType: e.target.value }))}
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="petrol">Petrol</option>
                      <option value="diesel">Diesel</option>
                      <option value="cng">CNG</option>
                      <option value="electric">Electric</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    BS Version
                  </label>
                  <select
                    value={vehicleInfo.bsVersion}
                    onChange={(e) => setVehicleInfo(prev => ({ ...prev, bsVersion: e.target.value }))}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="BS4">BS4</option>
                    <option value="BS6">BS6</option>
                    <option value="BS-IV">BS-IV</option>
                    <option value="BS-VI">BS-VI</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Environmental Conditions */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex items-center space-x-2 mb-4">
                <Wind className="w-5 h-5 text-blue-500" />
                <h3 className="text-lg font-semibold text-gray-900">Environmental Conditions</h3>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Thermometer className="w-4 h-4 inline mr-1" />
                    Temperature (°C)
                  </label>
                  <input
                    type="number"
                    value={environmentalData.temperature}
                    onChange={(e) => setEnvironmentalData(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Droplets className="w-4 h-4 inline mr-1" />
                    Humidity (%)
                  </label>
                  <input
                    type="number"
                    value={environmentalData.humidity}
                    onChange={(e) => setEnvironmentalData(prev => ({ ...prev, humidity: parseFloat(e.target.value) }))}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Wind className="w-4 h-4 inline mr-1" />
                    Wind Speed (m/s)
                  </label>
                  <input
                    type="number"
                    value={environmentalData.windSpeed}
                    onChange={(e) => setEnvironmentalData(prev => ({ ...prev, windSpeed: parseFloat(e.target.value) }))}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Gauge className="w-4 h-4 inline mr-1" />
                    Air Pressure (hPa)
                  </label>
                  <input
                    type="number"
                    value={environmentalData.airPressure}
                    onChange={(e) => setEnvironmentalData(prev => ({ ...prev, airPressure: parseFloat(e.target.value) }))}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Location */}
            {location && (
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center space-x-2 mb-4">
                  <MapPin className="w-5 h-5 text-green-500" />
                  <h3 className="text-lg font-semibold text-gray-900">Location</h3>
                </div>
                <div className="text-sm text-gray-600">
                  <div>Latitude: {location.latitude.toFixed(6)}</div>
                  <div>Longitude: {location.longitude.toFixed(6)}</div>
                </div>
              </div>
            )}

            {/* Analyze Button */}
            {recordedVideo && (
              <button
                onClick={handleFullAnalysis}
                disabled={isAnalyzing || !selectedVehicle}
                className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Brain className="w-5 h-5" />
                <span>{isAnalyzing ? 'Analyzing Video...' : 'Full AI Analysis'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedCameraPage;