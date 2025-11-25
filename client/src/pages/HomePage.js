import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Shield, Wind, Award, ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const HomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const features = [
    {
      icon: Camera,
      title: 'AI Camera Analysis',
      description: 'Simply record 5-10 seconds of exhaust smoke for instant analysis',
      color: 'text-secondary-500'
    },
    {
      icon: Wind,
      title: 'PM2.5 & PM10 Detection',
      description: 'Accurate particulate matter estimation using advanced AI models',
      color: 'text-primary-500'
    },
    {
      icon: Shield,
      title: 'Engine Health Score',
      description: 'Comprehensive engine diagnostic with 0-100 health rating',
      color: 'text-green-600'
    },
    {
      icon: Award,
      title: 'Environmental Impact',
      description: 'Track your contribution to cleaner air and earn eco-badges',
      color: 'text-blue-600'
    }
  ];

  const stats = [
    { label: 'Tests Completed', value: '12,547', color: 'text-secondary-500' },
    { label: 'High-Risk Vehicles', value: '1,234', color: 'text-red-500' },
    { label: 'Avg PM2.5 Reduction', value: '23%', color: 'text-primary-500' },
    { label: 'Cities Covered', value: '15', color: 'text-blue-500' }
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-5xl font-bold text-neutral-900">
          AI Vehicle Emission
          <span className="text-primary-500 block">Analyzer</span>
        </h1>
        <p className="text-xl text-neutral-600 max-w-2xl mx-auto">
          Monitor your vehicle's pollution levels instantly using advanced AI and camera technology. 
          Help create cleaner air for everyone.
        </p>
      </div>

      {/* Quick Start Card */}
      <div className="dashboard-card text-center space-y-6">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold">Ready to Analyze?</h2>
          <p className="text-neutral-600">
            {user?.vehicles?.length > 0 
              ? `Analyze your ${user.vehicles[0].make} ${user.vehicles[0].model}`
              : 'Add your vehicle and start monitoring emissions'
            }
          </p>
        </div>
        
        <button
          onClick={() => navigate('/camera')}
          className="primary-button flex items-center mx-auto space-x-2 text-lg"
        >
          <Camera size={24} />
          <span>Start New Scan</span>
          <ArrowRight size={20} />
        </button>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {features.map((feature, index) => {
          const Icon = feature.icon;
          return (
            <div key={index} className="dashboard-card space-y-4">
              <div className="flex items-center space-x-3">
                <Icon className={`${feature.color}`} size={32} />
                <h3 className="text-xl font-semibold">{feature.title}</h3>
              </div>
              <p className="text-neutral-600">{feature.description}</p>
            </div>
          );
        })}
      </div>

      {/* Statistics */}
      <div className="dashboard-card">
        <h2 className="text-2xl font-semibold mb-6 text-center">Platform Statistics</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className={`text-3xl font-bold ${stat.color} mb-2`}>
                {stat.value}
              </div>
              <div className="text-neutral-600 text-sm">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity Preview */}
      <div className="dashboard-card">
        <h2 className="text-2xl font-semibold mb-6">How It Works</h2>
        <div className="space-y-4">
          <div className="flex items-center space-x-4">
            <div className="w-8 h-8 bg-secondary-500 text-white rounded-full flex items-center justify-center font-semibold">
              1
            </div>
            <div>
              <h3 className="font-semibold">Record Vehicle Exhaust</h3>
              <p className="text-neutral-600">Use your camera to record 5-10 seconds of exhaust smoke</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="w-8 h-8 bg-secondary-500 text-white rounded-full flex items-center justify-center font-semibold">
              2
            </div>
            <div>
              <h3 className="font-semibold">AI Analysis</h3>
              <p className="text-neutral-600">Our AI analyzes smoke density, color, and composition</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="w-8 h-8 bg-secondary-500 text-white rounded-full flex items-center justify-center font-semibold">
              3
            </div>
            <div>
              <h3 className="font-semibold">Get Results</h3>
              <p className="text-neutral-600">Receive detailed emission scores and recommendations</p>
            </div>
          </div>
        </div>
      </div>

      {/* Call to Action for Non-Users */}
      {!user && (
        <div className="dashboard-card text-center space-y-6 bg-gradient-to-r from-primary-50 to-secondary-50">
          <h2 className="text-2xl font-semibold">Join the Clean Air Movement</h2>
          <p className="text-neutral-600">
            Thousands of vehicle owners are already using our platform to reduce emissions 
            and contribute to cleaner air in their communities.
          </p>
          <button
            onClick={() => navigate('/profile')}
            className="primary-button"
          >
            Get Started Today
          </button>
        </div>
      )}
    </div>
  );
};

export default HomePage;