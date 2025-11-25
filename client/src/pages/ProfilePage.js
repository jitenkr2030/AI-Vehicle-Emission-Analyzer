import React, { useState } from 'react';
import { 
  User, 
  Car, 
  Settings, 
  Shield, 
  Bell, 
  MapPin,
  Save,
  Plus,
  Edit,
  Trash2,
  Camera
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    licensePlate: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    engineType: 'petrol',
    bsVersion: 'BS4'
  });

  const [profileData, setProfileData] = useState({
    username: user?.username || '',
    email: user?.email || '',
    userType: user?.user_type || 'individual',
    notifications: true,
    location: true,
    emailNotifications: true
  });

  const handleSaveProfile = () => {
    // In a real app, this would update the user profile via API
    toast.success('Profile updated successfully');
  };

  const handleAddVehicle = () => {
    if (!newVehicle.licensePlate || !newVehicle.make || !newVehicle.model) {
      toast.error('Please fill in all required fields');
      return;
    }

    // For demo purposes, add to local state
    const addedVehicle = {
      id: `vehicle-${Date.now()}`,
      ...newVehicle
    };

    // Update user vehicles (in real app, this would be done via API)
    toast.success('Vehicle added successfully');
    setShowAddVehicle(false);
    setNewVehicle({
      licensePlate: '',
      make: '',
      model: '',
      year: new Date().getFullYear(),
      engineType: 'petrol',
      bsVersion: 'BS4'
    });
  };

  const handleDeleteVehicle = (vehicleId) => {
    if (window.confirm('Are you sure you want to delete this vehicle?')) {
      toast.success('Vehicle deleted successfully');
    }
  };

  const tabs = [
    { id: 'profile', name: 'Profile', icon: User },
    { id: 'vehicles', name: 'Vehicles', icon: Car },
    { id: 'settings', name: 'Settings', icon: Settings },
    { id: 'privacy', name: 'Privacy', icon: Shield }
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="w-24 h-24 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <User className="text-secondary-500" size={48} />
        </div>
        <h1 className="text-3xl font-bold">{user?.username}</h1>
        <p className="text-neutral-600">{user?.email}</p>
        <div className="mt-2">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            user?.user_type === 'government' ? 'bg-blue-100 text-blue-700' :
            user?.user_type === 'fleet' ? 'bg-purple-100 text-purple-700' :
            user?.user_type === 'garage' ? 'bg-green-100 text-green-700' :
            'bg-neutral-100 text-neutral-700'
          }`}>
            {user?.user_type?.charAt(0).toUpperCase() + user?.user_type?.slice(1)} Account
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="dashboard-card">
        <div className="flex flex-wrap border-b border-neutral-200">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-4 border-b-2 font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'border-secondary-500 text-secondary-500'
                    : 'border-transparent text-neutral-500 hover:text-neutral-700'
                }`}
              >
                <Icon size={20} />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Profile Information</h2>
                <button
                  onClick={handleSaveProfile}
                  className="primary-button flex items-center space-x-2"
                >
                  <Save size={20} />
                  <span>Save Changes</span>
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Username</label>
                  <input
                    type="text"
                    value={profileData.username}
                    onChange={(e) => setProfileData(prev => ({ ...prev, username: e.target.value }))}
                    className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Email</label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Account Type</label>
                  <select
                    value={profileData.userType}
                    onChange={(e) => setProfileData(prev => ({ ...prev, userType: e.target.value }))}
                    className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                  >
                    <option value="individual">Individual</option>
                    <option value="garage">Garage/Service Center</option>
                    <option value="fleet">Fleet Operator</option>
                    <option value="government">Government/Authority</option>
                  </select>
                </div>
              </div>
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-800 mb-2">Environmental Impact</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="text-2xl font-bold text-blue-600">23</div>
                    <div className="text-blue-700">Tests Completed</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-600">18%</div>
                    <div className="text-blue-700">PM2.5 Reduction</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-600">5</div>
                    <div className="text-blue-700">Eco Badges Earned</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Vehicles Tab */}
          {activeTab === 'vehicles' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">My Vehicles</h2>
                <button
                  onClick={() => setShowAddVehicle(true)}
                  className="primary-button flex items-center space-x-2"
                >
                  <Plus size={20} />
                  <span>Add Vehicle</span>
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {user?.vehicles?.map((vehicle) => (
                  <div key={vehicle.id} className="border border-neutral-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-lg">{vehicle.license_plate}</h3>
                        <p className="text-neutral-600">
                          {vehicle.make} {vehicle.model} ({vehicle.year})
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setEditingVehicle(vehicle)}
                          className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteVehicle(vehicle.id)}
                          className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-neutral-600">Engine:</span>
                        <span className="font-medium capitalize">{vehicle.engine_type}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-600">BS Version:</span>
                        <span className="font-medium">{vehicle.bs_version}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-600">Last Test:</span>
                        <span className="font-medium">2 days ago</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-600">Avg Score:</span>
                        <span className="font-medium text-green-600">85/100</span>
                      </div>
                    </div>
                    
                    <button className="w-full mt-4 secondary-button flex items-center justify-center space-x-2">
                      <Camera size={18} />
                      <span>Run Emission Test</span>
                    </button>
                  </div>
                ))}
                
                {(!user?.vehicles || user.vehicles.length === 0) && (
                  <div className="col-span-2 text-center py-8">
                    <Car className="mx-auto text-neutral-400 mb-4" size={64} />
                    <h3 className="text-lg font-semibold text-neutral-600 mb-2">No vehicles added</h3>
                    <p className="text-neutral-500 mb-4">
                      Add your first vehicle to start monitoring emissions
                    </p>
                    <button
                      onClick={() => setShowAddVehicle(true)}
                      className="primary-button"
                    >
                      Add Vehicle
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">App Settings</h2>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Bell size={20} className="text-neutral-600" />
                    <div>
                      <h3 className="font-medium">Push Notifications</h3>
                      <p className="text-sm text-neutral-600">Receive alerts about test results and recommendations</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profileData.notifications}
                      onChange={(e) => setProfileData(prev => ({ ...prev, notifications: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-secondary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-secondary-500"></div>
                  </label>
                </div>
                
                <div className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <MapPin size={20} className="text-neutral-600" />
                    <div>
                      <h3 className="font-medium">Location Services</h3>
                      <p className="text-sm text-neutral-600">Enable for hotspot tracking and area-based insights</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profileData.location}
                      onChange={(e) => setProfileData(prev => ({ ...prev, location: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-secondary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-secondary-500"></div>
                  </label>
                </div>
                
                <div className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Mail size={20} className="text-neutral-600" />
                    <div>
                      <h3 className="font-medium">Email Notifications</h3>
                      <p className="text-sm text-neutral-600">Get weekly reports and maintenance reminders</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profileData.emailNotifications}
                      onChange={(e) => setProfileData(prev => ({ ...prev, emailNotifications: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-secondary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-secondary-500"></div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Privacy Tab */}
          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">Privacy & Data</h2>
              
              <div className="space-y-4">
                <div className="p-4 border border-neutral-200 rounded-lg">
                  <h3 className="font-medium mb-2">Data Sharing</h3>
                  <p className="text-sm text-neutral-600 mb-4">
                    Your anonymized emission data helps improve environmental monitoring and research.
                  </p>
                  <label className="flex items-center space-x-3">
                    <input type="checkbox" defaultChecked className="rounded" />
                    <span className="text-sm">Allow anonymized data sharing for research purposes</span>
                  </label>
                </div>
                
                <div className="p-4 border border-neutral-200 rounded-lg">
                  <h3 className="font-medium mb-2">Government Reporting</h3>
                  <p className="text-sm text-neutral-600 mb-4">
                    Help authorities monitor air quality by sharing your test results.
                  </p>
                  <label className="flex items-center space-x-3">
                    <input type="checkbox" className="rounded" />
                    <span className="text-sm">Share high-emission detections with local authorities</span>
                  </label>
                </div>
                
                <div className="p-4 border border-red-200 bg-red-50 rounded-lg">
                  <h3 className="font-medium text-red-800 mb-2">Delete Account</h3>
                  <p className="text-sm text-red-700 mb-4">
                    Permanently delete your account and all associated data. This action cannot be undone.
                  </p>
                  <button className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
                    Delete Account
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Vehicle Modal */}
      {showAddVehicle && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-card p-6 max-w-md w-full">
            <h3 className="text-xl font-semibold mb-4">Add New Vehicle</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">License Plate *</label>
                <input
                  type="text"
                  value={newVehicle.licensePlate}
                  onChange={(e) => setNewVehicle(prev => ({ ...prev, licensePlate: e.target.value }))}
                  placeholder="e.g., DL-5C-AB-1234"
                  className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Make *</label>
                  <input
                    type="text"
                    value={newVehicle.make}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, make: e.target.value }))}
                    placeholder="e.g., Maruti"
                    className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Model *</label>
                  <input
                    type="text"
                    value={newVehicle.model}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, model: e.target.value }))}
                    placeholder="e.g., Swift"
                    className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Year</label>
                  <input
                    type="number"
                    value={newVehicle.year}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, year: parseInt(e.target.value) }))}
                    min="2000"
                    max={new Date().getFullYear()}
                    className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Engine Type</label>
                  <select
                    value={newVehicle.engineType}
                    onChange={(e) => setNewVehicle(prev => ({ ...prev, engineType: e.target.value }))}
                    className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                  >
                    <option value="petrol">Petrol</option>
                    <option value="diesel">Diesel</option>
                    <option value="cng">CNG</option>
                    <option value="electric">Electric</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">BS Version</label>
                <select
                  value={newVehicle.bsVersion}
                  onChange={(e) => setNewVehicle(prev => ({ ...prev, bsVersion: e.target.value }))}
                  className="w-full p-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                >
                  <option value="BS2">BS2</option>
                  <option value="BS3">BS3</option>
                  <option value="BS4">BS4</option>
                  <option value="BS6">BS6</option>
                </select>
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowAddVehicle(false)}
                className="secondary-button"
              >
                Cancel
              </button>
              <button
                onClick={handleAddVehicle}
                className="primary-button"
              >
                Add Vehicle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Add missing import
import { Mail } from 'lucide-react';

export default ProfilePage;