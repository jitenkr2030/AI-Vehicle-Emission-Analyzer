import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import { Camera, StopCircle, Play, ArrowLeft, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { emissionService } from '../services/api';
import { useAuth } from '../hooks/useAuth';

const CameraPage = () => {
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
    if (!webcamRef.current?.stream) {
      toast.error('Camera not ready. Please wait and try again.');
      return;
    }

    const mediaRecorder = new MediaRecorder(webcamRef.current.stream, {
      mimeType: 'video/webm;codecs=vp8'
    });

    const chunks = [];
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      setRecordedVideo(blob);
    };

    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();
    setIsRecording(true);
    setRecordingTime(0);
    toast.success('Recording started');
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      toast.success('Recording stopped');
    }
  }, [isRecording]);

  const analyzeVideo = async () => {
    if (!recordedVideo) {
      toast.error('No video recorded');
      return;
    }

    if (!selectedVehicle) {
      toast.error('Please select a vehicle');
      return;
    }

    setIsAnalyzing(true);
    const loadingToast = toast.loading('Analyzing emissions with AI...');

    try {
      // Create a file from the blob
      const videoFile = new File([recordedVideo], `emission_test_${Date.now()}.webm`, {
        type: 'video/webm'
      });

      const response = await emissionService.uploadAndAnalyze(
        videoFile, 
        selectedVehicle, 
        location
      );

      if (response.success) {
        toast.dismiss(loadingToast);
        toast.success('Analysis complete!');
        navigate(`/results/${response.data.testId}`);
      } else {
        throw new Error(response.message);
      }
    } catch (error) {
      console.error('Analysis error:', error);
      toast.dismiss(loadingToast);
      toast.error(`Analysis failed: ${error.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetRecording = () => {
    setRecordedVideo(null);
    setRecordingTime(0);
    setIsRecording(false);
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current = null;
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const videoConstraints = {
    width: 1280,
    height: 720,
    facingMode: 'environment' // Use back camera on mobile
  };

  if (!user?.vehicles?.length) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="dashboard-card text-center space-y-6">
          <Camera className="mx-auto text-neutral-400" size={64} />
          <div>
            <h2 className="text-2xl font-semibold mb-2">No Vehicles Registered</h2>
            <p className="text-neutral-600 mb-4">
              You need to register a vehicle before you can analyze emissions.
            </p>
            <button
              onClick={() => navigate('/profile')}
              className="primary-button"
            >
              Add Vehicle
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate('/')}
          className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <h1 className="text-3xl font-bold">Vehicle Emission Analysis</h1>
          <p className="text-neutral-600">Record 5-10 seconds of exhaust for best results</p>
        </div>
      </div>

      {/* Vehicle Selection */}
      <div className="dashboard-card">
        <h2 className="text-xl font-semibold mb-4">Select Vehicle</h2>
        <select
          value={selectedVehicle}
          onChange={(e) => setSelectedVehicle(e.target.value)}
          className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-secondary-500"
        >
          {user.vehicles.map((vehicle) => (
            <option key={vehicle.id} value={vehicle.id}>
              {vehicle.license_plate} - {vehicle.make} {vehicle.model} ({vehicle.year})
            </option>
          ))}
        </select>
      </div>

      {/* Camera View */}
      <div className="dashboard-card">
        <div className="space-y-4">
          <div className="camera-container">
            {!recordedVideo ? (
              <>
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  videoConstraints={videoConstraints}
                  className="w-full h-full object-cover"
                />
                
                {isRecording && (
                  <div className="recording-indicator">
                    <div className="recording-dot"></div>
                    <span>REC {formatTime(recordingTime)}</span>
                  </div>
                )}
                
                <div className="camera-overlay">
                  {!isRecording ? (
                    <button
                      onClick={startRecording}
                      className="bg-secondary-500 hover:bg-secondary-700 text-white p-4 rounded-full transition-colors"
                      disabled={!webcamRef.current?.stream}
                    >
                      <Play size={32} />
                    </button>
                  ) : (
                    <button
                      onClick={stopRecording}
                      className="bg-red-500 hover:bg-red-700 text-white p-4 rounded-full transition-colors"
                    >
                      <StopCircle size={32} />
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-neutral-800">
                <video
                  src={URL.createObjectURL(recordedVideo)}
                  controls
                  className="max-w-full max-h-full"
                />
              </div>
            )}
          </div>

          <div className="flex justify-center space-x-4">
            {!recordedVideo ? (
              <>
                {!isRecording ? (
                  <button
                    onClick={startRecording}
                    className="primary-button flex items-center space-x-2"
                    disabled={!webcamRef.current?.stream}
                  >
                    <Camera size={20} />
                    <span>Start Recording</span>
                  </button>
                ) : (
                  <button
                    onClick={stopRecording}
                    className="bg-red-500 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center space-x-2"
                  >
                    <StopCircle size={20} />
                    <span>Stop Recording</span>
                  </button>
                )}
              </>
            ) : (
              <div className="flex space-x-4">
                <button
                  onClick={resetRecording}
                  className="secondary-button"
                  disabled={isAnalyzing}
                >
                  Retake Video
                </button>
                <button
                  onClick={analyzeVideo}
                  className="primary-button"
                  disabled={isAnalyzing}
                >
                  {isAnalyzing ? 'Analyzing...' : 'Analyze Emissions'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="dashboard-card">
        <h3 className="text-lg font-semibold mb-3">Recording Tips</h3>
        <div className="space-y-2 text-neutral-600">
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-secondary-500 rounded-full mt-2 flex-shrink-0"></div>
            <p>Position the camera 2-3 meters behind the exhaust pipe</p>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-secondary-500 rounded-full mt-2 flex-shrink-0"></div>
            <p>Record for 5-10 seconds while the engine is running</p>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-secondary-500 rounded-full mt-2 flex-shrink-0"></div>
            <p>Ensure good lighting and avoid shaky camera movement</p>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-2 h-2 bg-secondary-500 rounded-full mt-2 flex-shrink-0"></div>
            <p>Capture the exhaust clearly without obstructions</p>
          </div>
        </div>
      </div>

      {/* Location Status */}
      {location && (
        <div className="dashboard-card">
          <div className="flex items-center space-x-2 text-green-600">
            <MapPin size={20} />
            <span className="text-sm">Location enabled for hotspot tracking</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CameraPage;