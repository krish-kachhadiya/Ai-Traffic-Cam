import { useQuery } from '@tanstack/react-query'
import { adminAPI } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import { Link } from 'react-router-dom'
import {
  Users,
  Car,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Video,
  FileText,
  Activity,
  Server,
  ArrowRight,
  Clock,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'

function AdminDashboard() {
  const { user, isLoading: authLoading } = useAuth()
  
  // Fetch dashboard stats
  const { data: stats, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const response = await adminAPI.getDashboard()
      return response.data.data
    },
    enabled: !authLoading && user && user.role === 'admin',
  })

  // Fetch analytics data for charts
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['admin-analytics', '30days'],
    queryFn: async () => {
      const response = await adminAPI.getAnalytics({ period: '30days' })
      return response.data.data
    },
    enabled: !authLoading && user && user.role === 'admin',
  })

  // Chart data from API
  const revenueData = analytics?.revenueOverTime?.map(item => ({
    month: new Date(item.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
    revenue: item.revenue,
    count: item.count
  })) || []

  const violationTrend = analytics?.violationsTrend?.map(item => ({
    date: new Date(item.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
    violations: item.count
  })) || []

  const violationByType = analytics?.violationsByType?.map((item, index) => {
    const colors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#F97316'];
    return {
      name: item.type,
      value: item.count,
      color: colors[index % colors.length]
    };
  }) || []

  const recentActivity = []
  const systemHealth = []

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.users ? Object.values(stats.users).reduce((sum, count) => sum + count, 0).toLocaleString() : '0',
      icon: Users,
      color: 'bg-primary-100 text-primary-600',
      change: null,
      trend: null,
    },
    {
      label: 'Total Violations',
      value: stats?.violations?.total != null ? stats.violations.total.toLocaleString() : '0',
      icon: AlertTriangle,
      color: 'bg-danger-100 text-danger-600',
      change: null,
      trend: null,
    },
    {
      label: 'Revenue Collected',
      value: stats?.payments?.collection != null ? `₹${stats.payments.collection.toLocaleString()}` : '₹0',
      icon: DollarSign,
      color: 'bg-success-100 text-success-600',
      change: null,
      trend: null,
    },
    {
      label: 'Videos Processed',
      value: stats?.videos?.total != null ? stats.videos.total.toLocaleString() : '0',
      icon: Video,
      color: 'bg-purple-100 text-purple-600',
      change: null,
      trend: null,
    },
  ]

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 mx-auto text-danger-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Failed to load dashboard</h3>
          <p className="text-gray-500 mt-1">
            {error.response?.data?.message || 'Unable to fetch dashboard data. Please try again.'}
          </p>
          <button onClick={() => refetch()} className="btn-primary mt-4">
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner-lg"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500">System overview and analytics</p>
        </div>
        <div className="flex gap-3">
          <select className="input w-auto text-sm">
            <option>Last 7 days</option>
            <option>Last 30 days</option>
            <option>Last 90 days</option>
            <option>This Year</option>
          </select>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <div key={index} className="card p-5">
            <div className="flex items-start justify-between">
              <div className={`p-3 rounded-lg ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              {stat.change && stat.trend && (
              <div className={`flex items-center gap-1 text-sm font-medium ${
                stat.trend === 'up' ? 'text-success-600' : 'text-danger-600'
              }`}>
                {stat.trend === 'up' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {stat.change}
              </div>
            )}
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mt-4">{stat.value}</h3>
            <p className="text-sm text-gray-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">Revenue Overview</h2>
            <Link to="/admin/analytics" className="text-sm text-primary-600 hover:text-primary-700">
              View Details
            </Link>
          </div>
          <div className="h-64">
            {revenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="month" stroke="#6B7280" fontSize={12} />
                  <YAxis stroke="#6B7280" fontSize={12} tickFormatter={(v) => `₹${v / 1000}k`} />
                  <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    fill="url(#colorRevenue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <p>No revenue data available</p>
              </div>
            )}
          </div>
        </div>

        {/* Violation Trend */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">Violation Trend (This Month)</h2>
          </div>
          <div className="h-64">
            {violationTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={violationTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" stroke="#6B7280" fontSize={12} />
                  <YAxis stroke="#6B7280" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="violations" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <p>No violation data available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Violation by Type */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Violations by Type</h2>
          {violationByType.length > 0 ? (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={violationByType}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {violationByType.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-4">
                {violationByType.map((type, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: type.color }} />
                    <span className="text-xs text-gray-600">{type.name}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400">
              <p>No violation type data available</p>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card">
          <div className="p-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
          </div>
          <div className="divide-y divide-gray-100 max-h-[350px] overflow-y-auto">
            {recentActivity.length > 0 ? (
              recentActivity.map((activity, index) => (
                <div key={index} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${
                      activity.type === 'violation' ? 'bg-danger-100' :
                      activity.type === 'payment' ? 'bg-success-100' :
                      activity.type === 'dispute' ? 'bg-warning-100' : 'bg-primary-100'
                    }`}>
                      {activity.type === 'violation' && <AlertTriangle className="w-4 h-4 text-danger-600" />}
                      {activity.type === 'payment' && <DollarSign className="w-4 h-4 text-success-600" />}
                      {activity.type === 'dispute' && <FileText className="w-4 h-4 text-warning-600" />}
                      {activity.type === 'user' && <Users className="w-4 h-4 text-primary-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900">{activity.message}</p>
                      <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-gray-400">
                <p>No recent activity</p>
              </div>
            )}
          </div>
          <div className="p-4 border-t border-gray-100">
            <Link to="/admin/audit-logs" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
              View all activity <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* System Health */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Server className="w-5 h-5 text-primary-600" />
            System Health
          </h2>
          {systemHealth.length > 0 ? (
            <div className="space-y-4">
              {systemHealth.map((service, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${
                      service.status === 'healthy' ? 'bg-success-500' :
                      service.status === 'warning' ? 'bg-warning-500' : 'bg-danger-500'
                    }`} />
                    <span className="font-medium text-gray-900">{service.name}</span>
                  </div>
                  <span className={`text-sm ${
                    service.status === 'healthy' ? 'text-success-600' :
                    service.status === 'warning' ? 'text-warning-600' : 'text-danger-600'
                  }`}>
                    {service.uptime}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-gray-400">
              <p>No system health data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link to="/admin/users" className="card p-4 hover:shadow-md transition-shadow">
          <Users className="w-8 h-8 text-primary-600 mb-3" />
          <h3 className="font-medium text-gray-900">Manage Users</h3>
          <p className="text-sm text-gray-500">User accounts & roles</p>
        </Link>
        <Link to="/admin/violation-rules" className="card p-4 hover:shadow-md transition-shadow">
          <AlertTriangle className="w-8 h-8 text-danger-600 mb-3" />
          <h3 className="font-medium text-gray-900">Violation Rules</h3>
          <p className="text-sm text-gray-500">Configure fines & rules</p>
        </Link>
        <Link to="/admin/analytics" className="card p-4 hover:shadow-md transition-shadow">
          <Activity className="w-8 h-8 text-success-600 mb-3" />
          <h3 className="font-medium text-gray-900">Analytics</h3>
          <p className="text-sm text-gray-500">Reports & insights</p>
        </Link>
        <Link to="/admin/settings" className="card p-4 hover:shadow-md transition-shadow">
          <Server className="w-8 h-8 text-purple-600 mb-3" />
          <h3 className="font-medium text-gray-900">System Config</h3>
          <p className="text-sm text-gray-500">System settings</p>
        </Link>
      </div>
    </div>
  )
}

export default AdminDashboard
