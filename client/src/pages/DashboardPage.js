import React, { useState, useEffect } from 'react';
import { 
  MapPin, 
  TrendingUp, 
  AlertTriangle, 
  BarChart3, 
  Filter,
  Download,
  Search,
  Calendar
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
import { governmentService } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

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

const DashboardPage = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7'); // days
  const [riskFilter, setRiskFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await governmentService.getDashboard();
      if (response.success) {
        setDashboardData(response.data);
      } else {
        throw new Error(response.message);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard:', err);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  // Prepare trend chart data
  const trendChartData = {
    labels: dashboardData?.trends?.slice(-30).map(trend => 
      format(new Date(trend.date), 'MMM dd')
    ) || [],
    datasets: [
      {
        label: 'Average PM2.5',
        data: dashboardData?.trends?.slice(-30).map(trend => trend.pm25_estimate) || [],
        borderColor: '#EF4444',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Average PM10',
        data: dashboardData?.trends?.slice(-30).map(trend => trend.pm10_estimate) || [],
        borderColor: '#F97316',
        backgroundColor: 'rgba(249, 115, 22, 0.1)',
        fill: true,
        tension: 0.4,
      }
    ]
  };

  // Risk distribution chart
  const riskDistributionData = {
    labels: ['Low Risk', 'Medium Risk', 'High Risk'],
    datasets: [
      {
        data: [
          dashboardData?.high_risk_vehicles ? 
            dashboardData.total_tests.count - dashboardData.high_risk_vehicles.count - 
            (dashboardData.total_tests.count * 0.3) : 0,
          dashboardData?.high_risk_vehicles ? 
            dashboardData.total_tests.count * 0.3 : 0,
          dashboardData?.high_risk_vehicles?.count || 0
        ],
        backgroundColor: ['#10B981', '#F59E0B', '#EF4444'],
        borderWidth: 0,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Concentration (μg/m³)'
        }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
      }
    }
  };

  const getRiskBadgeClass = (level) => {
    switch (level?.toLowerCase()) {
      case 'high':
      case 'critical':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-700 border-green-200';
      default:
        return 'bg-neutral-100 text-neutral-700 border-neutral-200';
    }
  };

  const filteredHotspots = dashboardData?.hotspots?.filter(hotspot => {
    const matchesSearch = hotspot.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRisk = riskFilter === 'all' || hotspot.emission_level?.toLowerCase() === riskFilter.toLowerCase();
    return matchesSearch && matchesRisk;
  }) || [];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="dashboard-card text-center">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p>Loading government dashboard...</p>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="dashboard-card text-center">
          <AlertTriangle className="mx-auto text-yellow-500 mb-4" size={64} />
          <h2 className="text-2xl font-semibold mb-2">Dashboard Unavailable</h2>
          <p className="text-neutral-600">Unable to load dashboard data. Please try again later.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Government Emission Dashboard</h1>
          <p className="text-neutral-600">
            Real-time monitoring of vehicle emissions across Delhi NCR
          </p>
        </div>
        <button
          onClick={fetchDashboardData}
          className="primary-button flex items-center space-x-2"
        >
          <BarChart3 size={20} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Key Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="dashboard-card text-center">
          <div className="text-3xl font-bold text-secondary-500 mb-2">
            {dashboardData.total_tests?.count?.toLocaleString() || '0'}
          </div>
          <div className="text-neutral-600">Total Tests Conducted</div>
        </div>
        
        <div className="dashboard-card text-center">
          <div className="text-3xl font-bold text-red-500 mb-2">
            {dashboardData.high_risk_vehicles?.count?.toLocaleString() || '0'}
          </div>
          <div className="text-neutral-600">High-Risk Vehicles</div>
        </div>
        
        <div className="dashboard-card text-center">
          <div className="text-3xl font-bold text-blue-500 mb-2">
            {Math.round(dashboardData.avg_pm25?.avg || 0)}
          </div>
          <div className="text-neutral-600">Avg PM2.5 (μg/m³)</div>
        </div>
        
        <div className="dashboard-card text-center">
          <div className="text-3xl font-bold text-orange-500 mb-2">
            {Math.round(dashboardData.avg_pm10?.avg || 0)}
          </div>
          <div className="text-neutral-600">Avg PM10 (μg/m³)</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Emission Trends */}
        <div className="lg:col-span-2 dashboard-card">
          <h2 className="text-xl font-semibold mb-4">30-Day Emission Trends</h2>
          <div className="chart-container">
            <Line data={trendChartData} options={chartOptions} />
          </div>
        </div>
        
        {/* Risk Distribution */}
        <div className="dashboard-card">
          <h2 className="text-xl font-semibold mb-4">Risk Distribution</h2>
          <div className="chart-container">
            <Doughnut data={riskDistributionData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      {/* Hotspots Analysis */}
      <div className="dashboard-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 space-y-4 sm:space-y-0">
          <h2 className="text-xl font-semibold">Emission Hotspots</h2>
          
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" size={18} />
              <input
                type="text"
                placeholder="Search location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-secondary-500"
              />
            </div>
            
            {/* Risk Filter */}
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-secondary-500"
            >
              <option value="all">All Risk Levels</option>
              <option value="high">High Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="low">Low Risk</option>
            </select>
            
            {/* Export Button */}
            <button className="flex items-center space-x-2 px-4 py-2 border border-neutral-300 rounded-lg hover:bg-neutral-50">
              <Download size={18} />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Hotspots Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="text-left py-3 px-4 font-semibold">Location</th>
                <th className="text-center py-3 px-4 font-semibold">Risk Level</th>
                <th className="text-center py-3 px-4 font-semibold">Vehicles Tested</th>
                <th className="text-center py-3 px-4 font-semibold">Avg PM2.5</th>
                <th className="text-center py-3 px-4 font-semibold">Avg PM10</th>
                <th className="text-center py-3 px-4 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredHotspots.map((hotspot, index) => (
                <tr key={hotspot.id || index} className="border-b border-neutral-100 hover:bg-neutral-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <MapPin className="text-neutral-400" size={18} />
                      <div>
                        <div className="font-medium">{hotspot.name}</div>
                        <div className="text-sm text-neutral-500">
                          {hotspot.latitude?.toFixed(4)}, {hotspot.longitude?.toFixed(4)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getRiskBadgeClass(hotspot.emission_level)}`}>
                      {hotspot.emission_level || 'Unknown'}
                    </span>
                  </td>
                  <td className="text-center py-3 px-4 font-semibold">
                    {hotspot.vehicle_count || 0}
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className={`font-semibold ${(hotspot.avg_pm25 || 0) > 75 ? 'text-red-600' : (hotspot.avg_pm25 || 0) > 35 ? 'text-yellow-600' : 'text-green-600'}`}>
                      {Math.round(hotspot.avg_pm25 || 0)} μg/m³
                    </span>
                  </td>
                  <td className="text-center py-3 px-4">
                    <span className={`font-semibold ${(hotspot.avg_pm10 || 0) > 100 ? 'text-red-600' : (hotspot.avg_pm10 || 0) > 50 ? 'text-yellow-600' : 'text-green-600'}`}>
                      {Math.round(hotspot.avg_pm10 || 0)} μg/m³
                    </span>
                  </td>
                  <td className="text-center py-3 px-4">
                    <button className="text-secondary-500 hover:text-secondary-700 font-medium">
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredHotspots.length === 0 && (
            <div className="text-center py-8">
              <MapPin className="mx-auto text-neutral-400 mb-4" size={48} />
              <h3 className="text-lg font-semibold text-neutral-600 mb-2">No hotspots found</h3>
              <p className="text-neutral-500">
                {searchTerm || riskFilter !== 'all' 
                  ? 'No locations match your current filters.' 
                  : 'No emission hotspots have been identified yet.'
                }
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="dashboard-card">
        <h2 className="text-xl font-semibold mb-4">Recent High-Risk Detections</h2>
        <div className="space-y-3">
          {dashboardData.recent_tests?.slice(0, 5).map((test, index) => (
            <div key={test.id || index} className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="text-red-500" size={20} />
                <div>
                  <div className="font-medium">High emission detected</div>
                  <div className="text-sm text-neutral-600">
                    {format(new Date(test.tested_at), 'PPP')} - PM2.5: {Math.round(test.pm25_estimate)} μg/m³
                  </div>
                </div>
              </div>
              <div className="text-red-600 font-semibold">
                {Math.round(test.smoke_density)}% density
              </div>
            </div>
          ))}
          
          {(!dashboardData.recent_tests || dashboardData.recent_tests.length === 0) && (
            <div className="text-center py-6 text-neutral-500">
              No recent high-risk detections
            </div>
          )}
        </div>
      </div>

      {/* Action Items */}
      <div className="dashboard-card">
        <h2 className="text-xl font-semibold mb-4">Recommended Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 border border-red-200 bg-red-50 rounded-lg">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="text-red-500 flex-shrink-0 mt-1" size={20} />
              <div>
                <h3 className="font-semibold text-red-800">Immediate Inspection Required</h3>
                <p className="text-red-700 text-sm mt-1">
                  {dashboardData.high_risk_vehicles?.count || 0} vehicles require immediate emission inspection and possible PUC certification review.
                </p>
              </div>
            </div>
          </div>
          
          <div className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
            <div className="flex items-start space-x-3">
              <TrendingUp className="text-yellow-500 flex-shrink-0 mt-1" size={20} />
              <div>
                <h3 className="font-semibold text-yellow-800">Monitor Trends</h3>
                <p className="text-yellow-700 text-sm mt-1">
                  Emission levels show upward trend in {filteredHotspots.length} hotspots. Consider targeted awareness campaigns.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;