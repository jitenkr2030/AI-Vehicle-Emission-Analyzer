import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calendar, 
  Filter, 
  TrendingUp, 
  TrendingDown, 
  Eye, 
  Download,
  ArrowUp,
  ArrowDown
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
  Filler
} from 'chart.js';
import { emissionService, getRiskColor, formatEmissionScore } from '../services/api';
import { format, subDays } from 'date-fns';
import toast from 'react-hot-toast';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const HistoryPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [testHistory, setTestHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterPeriod, setFilterPeriod] = useState('30'); // days
  const [sortBy, setSortBy] = useState('date_desc');
  const [selectedTest, setSelectedTest] = useState(null);

  useEffect(() => {
    fetchTestHistory();
  }, [filterPeriod]);

  const fetchTestHistory = async () => {
    try {
      const response = await emissionService.getTestHistory(user.id);
      if (response.success) {
        let filteredTests = response.data;
        
        // Filter by period
        if (filterPeriod !== 'all') {
          const daysAgo = parseInt(filterPeriod);
          const cutoffDate = subDays(new Date(), daysAgo);
          filteredTests = filteredTests.filter(test => 
            new Date(test.tested_at) >= cutoffDate
          );
        }
        
        // Sort tests
        filteredTests.sort((a, b) => {
          switch (sortBy) {
            case 'date_desc':
              return new Date(b.tested_at) - new Date(a.tested_at);
            case 'date_asc':
              return new Date(a.tested_at) - new Date(b.tested_at);
            case 'score_desc':
              return b.engine_health_score - a.engine_health_score;
            case 'score_asc':
              return a.engine_health_score - b.engine_health_score;
            case 'pm25_desc':
              return b.pm25_estimate - a.pm25_estimate;
            case 'pm25_asc':
              return a.pm25_estimate - b.pm25_estimate;
            default:
              return 0;
          }
        });
        
        setTestHistory(filteredTests);
      } else {
        throw new Error(response.message);
      }
    } catch (err) {
      console.error('Failed to fetch history:', err);
      toast.error('Failed to load test history');
    } finally {
      setLoading(false);
    }
  };

  // Prepare chart data
  const chartData = {
    labels: testHistory.slice(-10).reverse().map(test => 
      format(new Date(test.tested_at), 'MMM dd')
    ),
    datasets: [
      {
        label: 'PM2.5 (μg/m³)',
        data: testHistory.slice(-10).reverse().map(test => test.pm25_estimate),
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Engine Health Score',
        data: testHistory.slice(-10).reverse().map(test => test.engine_health_score),
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.4,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      tooltip: {
        mode: 'index',
        intersect: false,
      }
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: 'Date'
        }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: 'Value'
        }
      }
    }
  };

  const getTrend = (current, previous) => {
    if (!previous) return 0;
    return Math.round(((current - previous) / previous) * 100);
  };

  const exportData = () => {
    const csvContent = [
      ['Date', 'Vehicle', 'PM2.5', 'PM10', 'Engine Health', 'Risk Level'],
      ...testHistory.map(test => [
        format(new Date(test.tested_at), 'yyyy-MM-dd'),
        `${test.make} ${test.model} (${test.license_plate})`,
        test.pm25_estimate,
        test.pm10_estimate,
        test.engine_health_score,
        test.pollution_risk
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emission_history_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('History exported successfully');
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="dashboard-card text-center">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p>Loading test history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Test History</h1>
          <p className="text-neutral-600">
            Track your vehicle emission tests over time
          </p>
        </div>
        <button
          onClick={exportData}
          className="primary-button flex items-center space-x-2"
          disabled={testHistory.length === 0}
        >
          <Download size={20} />
          <span>Export Data</span>
        </button>
      </div>

      {/* Filters */}
      <div className="dashboard-card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium mb-2">Time Period</label>
            <select
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value)}
              className="w-full p-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 3 months</option>
              <option value="365">Last year</option>
              <option value="all">All time</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium mb-2">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full p-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-secondary-500"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="score_desc">Highest Score</option>
              <option value="score_asc">Lowest Score</option>
              <option value="pm25_desc">Highest PM2.5</option>
              <option value="pm25_asc">Lowest PM2.5</option>
            </select>
          </div>
        </div>
      </div>

      {/* Statistics Overview */}
      {testHistory.length > 0 && (
        <div className="dashboard-grid">
          <div className="dashboard-card text-center">
            <div className="text-3xl font-bold text-secondary-500 mb-2">
              {testHistory.length}
            </div>
            <div className="text-neutral-600">Total Tests</div>
          </div>
          <div className="dashboard-card text-center">
            <div className="text-3xl font-bold text-primary-500 mb-2">
              {Math.round(testHistory.reduce((sum, test) => sum + test.engine_health_score, 0) / testHistory.length)}
            </div>
            <div className="text-neutral-600">Avg Engine Health</div>
          </div>
          <div className="dashboard-card text-center">
            <div className="text-3xl font-bold text-blue-500 mb-2">
              {Math.round(testHistory.reduce((sum, test) => sum + test.pm25_estimate, 0) / testHistory.length)}
            </div>
            <div className="text-neutral-600">Avg PM2.5</div>
          </div>
          <div className="dashboard-card text-center">
            <div className="text-3xl font-bold text-red-500 mb-2">
              {testHistory.filter(test => test.pollution_risk === 'HIGH').length}
            </div>
            <div className="text-neutral-600">High Risk Tests</div>
          </div>
        </div>
      )}

      {/* Trend Chart */}
      {testHistory.length >= 2 && (
        <div className="dashboard-card">
          <h2 className="text-xl font-semibold mb-4">Emission Trends</h2>
          <div className="chart-container">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>
      )}

      {/* Test History List */}
      <div className="dashboard-card">
        <h2 className="text-xl font-semibold mb-4">
          Recent Tests ({testHistory.length})
        </h2>
        
        {testHistory.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="mx-auto text-neutral-400 mb-4" size={64} />
            <h3 className="text-lg font-semibold text-neutral-600 mb-2">No tests found</h3>
            <p className="text-neutral-500">
              {filterPeriod !== 'all' 
                ? `No tests recorded in the last ${filterPeriod} days.`
                : "You haven't performed any emission tests yet."
              }
            </p>
            <button
              onClick={() => navigate('/camera')}
              className="primary-button mt-4"
            >
              Run Your First Test
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {testHistory.map((test, index) => {
              const previousTest = testHistory[index + 1];
              const pm25Trend = getTrend(test.pm25_estimate, previousTest?.pm25_estimate);
              const healthTrend = getTrend(test.engine_health_score, previousTest?.engine_health_score);
              
              return (
                <div
                  key={test.id}
                  className="border border-neutral-200 rounded-lg p-4 hover:bg-neutral-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="font-semibold">
                          {test.make} {test.model} ({test.license_plate})
                        </h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskColor(test.pollution_risk)}`}>
                          {test.pollution_risk} RISK
                        </span>
                      </div>
                      <p className="text-sm text-neutral-600">
                        {format(new Date(test.tested_at), 'PPP p')}
                      </p>
                    </div>
                    
                    <div className="flex items-center space-x-6">
                      {/* PM2.5 */}
                      <div className="text-center">
                        <div className="flex items-center space-x-1">
                          <span className="text-lg font-bold">{Math.round(test.pm25_estimate)}</span>
                          {pm25Trend !== 0 && (
                            <div className={`flex items-center ${pm25Trend > 0 ? 'text-red-500' : 'text-green-500'}`}>
                              {pm25Trend > 0 ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                              <span className="text-xs">{Math.abs(pm25Trend)}%</span>
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-neutral-600">PM2.5</div>
                      </div>
                      
                      {/* Engine Health */}
                      <div className="text-center">
                        <div className="flex items-center space-x-1">
                          <span className="text-lg font-bold">{formatEmissionScore(test.engine_health_score)}</span>
                          {healthTrend !== 0 && (
                            <div className={`flex items-center ${healthTrend < 0 ? 'text-red-500' : 'text-green-500'}`}>
                              {healthTrend < 0 ? <ArrowDown size={14} /> : <ArrowUp size={14} />}
                              <span className="text-xs">{Math.abs(healthTrend)}%</span>
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-neutral-600">Health</div>
                      </div>
                      
                      {/* Action Button */}
                      <button
                        onClick={() => navigate(`/results/${test.id}`)}
                        className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
                      >
                        <Eye size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// Add missing import
import { useAuth } from '../hooks/useAuth';

export default HistoryPage;