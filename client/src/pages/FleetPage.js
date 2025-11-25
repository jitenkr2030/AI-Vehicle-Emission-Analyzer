import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Truck, 
  Plus, 
  Search, 
  Filter, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  Calendar,
  BarChart3,
  Download
} from 'lucide-react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { fleetService } from '../services/api';
import toast from 'react-hot-toast';
import { format, subDays } from 'date-fns';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const FleetPage = () => {
  const navigate = useNavigate();
  const [fleetData, setFleetData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [newVehicle, setNewVehicle] = useState({
    licensePlate: '',
    make: '',
    model: '',
    year: new Date().getFullYear()
  });

  // Mock fleet ID - in real app, this would come from auth context
  const fleetId = 'fleet-demo-123';

  useEffect(() => {
    fetchFleetData();
  }, []);

  const fetchFleetData = async () => {
    try {
      setLoading(true);
      const response = await fleetService.getFleet(fleetId);
      if (response.success) {
        setFleetData(response.data);
      } else {
        throw new Error(response.message);
      }
    } catch (err) {
      console.error('Failed to fetch fleet data:', err);
      toast.error('Failed to load fleet data');
      // Create mock data for demo
      setFleetData(createMockFleetData());
    } finally {
      setLoading(false);
    }
  };

  const createMockFleetData = () => ({
    total_vehicles: 25,
    compliant_vehicles: 18,
    non_compliant_vehicles: 4,
    needs_service: 3,
    avg_emission_score: 78,
    vehicles: Array.from({ length: 25 }, (_, i) => ({
      id: `vehicle-${i + 1}`,
      fleet_id: fleetId,
      license_plate: `DL-1C-${String(1000 + i).substring(0, 3)}-${String(100 + i).substring(0, 2)}`,
      make: ['Maruti Suzuki', 'Hyundai', 'Tata', 'Mahindra'][i % 4],
      model: ['Swift', 'i20', 'Tiago', 'Bolero'][Math.floor(i / 6) % 4],
      year: 2015 + (i % 8),
      last_test_date: format(subDays(new Date(), Math.floor(Math.random() * 30)), 'yyyy-MM-dd'),
      emission_status: ['COMPLIANT', 'NON_COMPLIANT', 'NEEDS_SERVICE'][i % 3],
      total_tests: Math.floor(Math.random() * 20) + 1,
      avg_emission_score: Math.floor(Math.random() * 40) + 60
    }))
  });

  const addVehicle = async () => {
    if (!newVehicle.licensePlate || !newVehicle.make || !newVehicle.model) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const response = await fleetService.addVehicle({
        fleetId,
        ...newVehicle
      });

      if (response.success) {
        toast.success('Vehicle added to fleet');
        setShowAddVehicle(false);
        setNewVehicle({
          licensePlate: '',
          make: '',
          model: '',
          year: new Date().getFullYear()
        });
        fetchFleetData();
      } else {
        throw new Error(response.message);
      }
    } catch (err) {
      console.error('Failed to add vehicle:', err);
      toast.error('Failed to add vehicle');
      // For demo, add to local state
      const addedVehicle = {
        id: `vehicle-${Date.now()}`,
        fleet_id: fleetId,
        license_plate: newVehicle.licensePlate,
        make: newVehicle.make,
        model: newVehicle.model,
        year: newVehicle.year,
        last_test_date: format(new Date(), 'yyyy-MM-dd'),
        emission_status: 'NEEDS_SERVICE',
        total_tests: 0,
        avg_emission_score: 0
      };
      
      setFleetData(prev => ({
        ...prev,
        total_vehicles: prev.total_vehicles + 1,
        vehicles: [addedVehicle, ...prev.vehicles]
      }));
      
      toast.success('Vehicle added to fleet');
      setShowAddVehicle(false);
      setNewVehicle({
        licensePlate: '',
        make: '',
        model: '',
        year: new Date().getFullYear()
      });
    }
  };

  // Filter vehicles
  const filteredVehicles = fleetData?.vehicles?.filter(vehicle => {
    const matchesSearch = vehicle.license_plate.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vehicle.make.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vehicle.model.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || vehicle.emission_status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  // Status distribution chart
  const statusDistributionData = {
    labels: ['Compliant', 'Non-Compliant', 'Needs Service'],
    datasets: [
      {
        data: [
          fleetData?.compliant_vehicles || 0,
          fleetData?.non_compliant_vehicles || 0,
          fleetData?.needs_service || 0
        ],
        backgroundColor: ['#10B981', '#EF4444', '#F59E0B'],
        borderWidth: 0,
      }
    ]
  };

  // Fleet performance trend (mock data)
  const performanceTrendData = {
    labels: Array.from({ length: 30 }, (_, i) => {
      const date = subDays(new Date(), 29 - i);
      return format(date, 'MMM dd');
    }),
    datasets: [
      {
        label: 'Fleet Average Score',
        data: Array.from({ length: 30 }, () => Math.floor(Math.random() * 20) + 70),
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
      }
    ]
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'COMPLIANT':
        return <CheckCircle className="text-green-500" size={20} />;
      case 'NON_COMPLIANT':
        return <XCircle className="text-red-500" size={20} />;
      case 'NEEDS_SERVICE':
        return <AlertTriangle className="text-yellow-500" size={20} />;
      default:
        return <AlertTriangle className="text-neutral-400" size={20} />;
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'COMPLIANT':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'NON_COMPLIANT':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'NEEDS_SERVICE':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      default:
        return 'bg-neutral-100 text-neutral-700 border-neutral-200';
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="dashboard-card text-center">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p>Loading fleet data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center">
            <Truck className="mr-3" size={32} />
            Fleet Management
          </h1>
          <p className="text-neutral-600">
            Monitor and manage vehicle emissions across your fleet
          </p>
        </div>
        <div className="flex space-x-3">
          <button className="secondary-button flex items-center space-x-2">
            <Download size={20} />
            <span>Export Report</span>
          </button>
          <button
            onClick={() => setShowAddVehicle(true)}
            className="primary-button flex items-center space-x-2"
          >
            <Plus size={20} />
            <span>Add Vehicle</span>
          </button>
        </div>
      </div>

      {/* Fleet Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="dashboard-card text-center">
          <div className="text-3xl font-bold text-secondary-500 mb-2">
            {fleetData?.total_vehicles || 0}
          </div>
          <div className="text-neutral-600">Total Vehicles</div>
        </div>
        
        <div className="dashboard-card text-center">
          <div className="text-3xl font-bold text-green-500 mb-2">
            {fleetData?.compliant_vehicles || 0}
          </div>
          <div className="text-neutral-600">Compliant</div>
        </div>
        
        <div className="dashboard-card text-center">
          <div className="text-3xl font-bold text-red-500 mb-2">
            {fleetData?.non_compliant_vehicles || 0}
          </div>
          <div className="text-neutral-600">Non-Compliant</div>
        </div>
        
        <div className="dashboard-card text-center">
          <div className="text-3xl font-bold text-blue-500 mb-2">
            {Math.round(fleetData?.avg_emission_score || 0)}
          </div>
          <div className="text-neutral-600">Avg Score</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="dashboard-card">
          <h2 className="text-xl font-semibold mb-4">Fleet Performance Trend</h2>
          <div className="chart-container">
            <Line data={performanceTrendData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
        
        <div className="dashboard-card">
          <h2 className="text-xl font-semibold mb-4">Compliance Status</h2>
          <div className="chart-container">
            <Doughnut data={statusDistributionData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="dashboard-card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" size={18} />
            <input
              type="text"
              placeholder="Search by license plate, make, or model..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
          >
            <option value="all">All Statuses</option>
            <option value="COMPLIANT">Compliant</option>
            <option value="NON_COMPLIANT">Non-Compliant</option>
            <option value="NEEDS_SERVICE">Needs Service</option>
          </select>
        </div>
      </div>

      {/* Vehicle List */}
      <div className="dashboard-card">
        <h2 className="text-xl font-semibold mb-4">
          Fleet Vehicles ({filteredVehicles.length})
        </h2>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="text-left py-3 px-4 font-semibold">Vehicle</th>
                <th className="text-center py-3 px-4 font-semibold">Status</th>
                <th className="text-center py-3 px-4 font-semibold">Last Test</th>
                <th className="text-center py-3 px-4 font-semibold">Total Tests</th>
                <th className="text-center py-3 px-4 font-semibold">Avg Score</th>
                <th className="text-center py-3 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVehicles.map((vehicle) => (
                <tr key={vehicle.id} className="border-b border-neutral-100 hover:bg-neutral-50">
                  <td className="py-3 px-4">
                    <div>
                      <div className="font-medium">{vehicle.license_plate}</div>
                      <div className="text-sm text-neutral-500">
                        {vehicle.make} {vehicle.model} ({vehicle.year})
                      </div>
                    </div>
                  </td>
                  <td className="text-center py-3 px-4">
                    <div className="flex items-center justify-center space-x-2">
                      {getStatusIcon(vehicle.emission_status)}
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClass(vehicle.emission_status)}`}>
                        {vehicle.emission_status?.replace('_', ' ')}
                      </span>
                    </div>
                  </td>
                  <td className="text-center py-3 px-4 text-sm">
                    {vehicle.last_test_date ? format(new Date(vehicle.last_test_date), 'MMM dd, yyyy') : 'Never'}
                  </td>
                  <td className="text-center py-3 px-4 font-semibold">
                    {vehicle.total_tests || 0}
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className={`font-semibold ${
                      (vehicle.avg_emission_score || 0) >= 80 ? 'text-green-600' :
                      (vehicle.avg_emission_score || 0) >= 60 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {Math.round(vehicle.avg_emission_score || 0)}
                    </span>
                  </td>
                  <td className="text-center py-3 px-4">
                    <div className="flex justify-center space-x-2">
                      <button className="text-secondary-500 hover:text-secondary-700 text-sm font-medium">
                        Test
                      </button>
                      <button className="text-neutral-500 hover:text-neutral-700 text-sm font-medium">
                        Details
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredVehicles.length === 0 && (
            <div className="text-center py-8">
              <Truck className="mx-auto text-neutral-400 mb-4" size={64} />
              <h3 className="text-lg font-semibold text-neutral-600 mb-2">No vehicles found</h3>
              <p className="text-neutral-500">
                {searchTerm || statusFilter !== 'all' 
                  ? 'No vehicles match your current filters.' 
                  : 'Add your first vehicle to start fleet monitoring.'
                }
              </p>
              {!searchTerm && statusFilter === 'all' && (
                <button
                  onClick={() => setShowAddVehicle(true)}
                  className="primary-button mt-4"
                >
                  Add Vehicle
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Vehicle Modal */}
      {showAddVehicle && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-card p-6 max-w-md w-full">
            <h3 className="text-xl font-semibold mb-4">Add Vehicle to Fleet</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">License Plate *</label>
                <input
                  type="text"
                  value={newVehicle.licensePlate}
                  onChange={(e) => setNewVehicle(prev => ({ ...prev, licensePlate: e.target.value }))}
                  placeholder="e.g., DL-5C-AB-1234"
                  className="w-full p-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Make *</label>
                <input
                  type="text"
                  value={newVehicle.make}
                  onChange={(e) => setNewVehicle(prev => ({ ...prev, make: e.target.value }))}
                  placeholder="e.g., Maruti Suzuki"
                  className="w-full p-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Model *</label>
                <input
                  type="text"
                  value={newVehicle.model}
                  onChange={(e) => setNewVehicle(prev => ({ ...prev, model: e.target.value }))}
                  placeholder="e.g., Swift"
                  className="w-full p-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Year</label>
                <input
                  type="number"
                  value={newVehicle.year}
                  onChange={(e) => setNewVehicle(prev => ({ ...prev, year: parseInt(e.target.value) }))}
                  min="2000"
                  max={new Date().getFullYear()}
                  className="w-full p-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
                />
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
                onClick={addVehicle}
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

export default FleetPage;