import { useQuery } from '@tanstack/react-query'
import { adminAPI, violationAPI } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Users,
  IndianRupee,
  Video,
  Loader,
  RefreshCw,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'

const COLORS = ['#EF4444', '#F59E0B', '#3B82F6', '#8B5CF6', '#10B981', '#6B7280']

function Analytics() {
  const { user, isLoading: authLoading } = useAuth()
  
  // Fetch dashboard data for overview metrics - only if user is admin
  const { data: dashboard, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const response = await adminAPI.getDashboard()
      return response.data.data
    },
    refetchInterval: 60000,
    enabled: !authLoading && user && user.role === 'admin', // Only run query if user is authenticated admin
  })

  // Fetch violation stats for charts - only if user is admin
  const { data: violationStats } = useQuery({
    queryKey: ['violation-stats'],
    queryFn: async () => {
      const response = await violationAPI.getViolationStats()
      return response.data.data
    },
    enabled: !authLoading && user && user.role === 'admin', // Only run query if user is authenticated admin
  })

  // Build metrics from real data
  const metrics = [
    {
      label: 'Total Violations',
      value: dashboard?.violations?.total || 0,
      subtext: `${dashboard?.violations?.thisMonth || 0} this month`,
      trend: 'up',
      icon: AlertTriangle,
      color: 'text-danger-600',
      bg: 'bg-danger-100',
    },
    {
      label: 'Revenue Collected',
      value: `₹${((dashboard?.payments?.collection || 0) / 100000).toFixed(1)}L`,
      subtext: `${dashboard?.payments?.total || 0} payments`,
      trend: 'up',
      icon: IndianRupee,
      color: 'text-success-600',
      bg: 'bg-success-100',
    },
    {
      label: 'Pending Review',
      value: dashboard?.violations?.pending || 0,
      subtext: 'Awaiting officer review',
      trend: dashboard?.violations?.pending > 10 ? 'up' : 'down',
      icon: TrendingUp,
      color: 'text-warning-600',
      bg: 'bg-warning-100',
    },
    {
      label: 'Dispute Rate',
      value: dashboard?.violations?.total > 0 
        ? `${((dashboard?.disputes?.total || 0) / dashboard?.violations?.total * 100).toFixed(1)}%`
        : '0%',
      subtext: `${dashboard?.disputes?.pending || 0} pending disputes`,
      trend: 'down',
      icon: TrendingDown,
      color: 'text-primary-600',
      bg: 'bg-primary-100',
    },
  ]

  // Build violation type distribution from stats
  const violationTypeData = violationStats?.byType?.map((item, index) => ({
    name: item.violationType?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Unknown',
    value: parseInt(item.count) || 0,
    color: COLORS[index % COLORS.length],
  })) || []

  // Build status distribution
  const statusData = violationStats?.byStatus?.map((item, index) => ({
    name: item.status?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Unknown',
    value: parseInt(item.count) || 0,
    color: COLORS[index % COLORS.length],
  })) || []

  // User role distribution
  const userRoleData = dashboard?.users ? Object.entries(dashboard.users).map(([role, count], index) => ({
    name: role.charAt(0).toUpperCase() + role.slice(1),
    value: count,
    color: COLORS[index % COLORS.length],
  })) : []

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-500">System overview and real-time statistics</p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="btn-secondary"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric, index) => (
          <div key={index} className="card p-5">
            <div className="flex items-start justify-between">
              <div className={`p-3 rounded-lg ${metric.bg}`}>
                <metric.icon className={`w-6 h-6 ${metric.color}`} />
              </div>
              <span className={`flex items-center gap-1 text-sm font-medium ${
                metric.trend === 'up' ? 'text-success-600' : 'text-danger-600'
              }`}>
                {metric.trend === 'up' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              </span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mt-4">{metric.value}</h3>
            <p className="text-sm text-gray-500">{metric.label}</p>
            <p className="text-xs text-gray-400 mt-1">{metric.subtext}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Violation Types Chart */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Violations by Type</h2>
          {violationTypeData.length > 0 ? (
            <>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={violationTypeData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis type="number" stroke="#6B7280" fontSize={12} />
                    <YAxis type="category" dataKey="name" stroke="#6B7280" fontSize={11} width={100} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3B82F6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {violationTypeData.slice(0, 4).map((type, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 truncate">{type.name}</span>
                    <span className="font-medium">{type.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <AlertTriangle className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p>No violation data yet</p>
              </div>
            </div>
          )}
        </div>

        {/* Status Distribution */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Violation Status</h2>
          {statusData.length > 0 ? (
            <>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {statusData.map((status, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: status.color }} />
                    <span className="text-gray-600">{status.name}</span>
                    <span className="font-medium ml-auto">{status.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <AlertTriangle className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p>No status data yet</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Distribution */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-semibold text-gray-900">Users by Role</h2>
          </div>
          {userRoleData.length > 0 ? (
            <div className="space-y-3">
              {userRoleData.map((role, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: role.color }} />
                    <span className="text-gray-600">{role.name}</span>
                  </div>
                  <span className="font-medium">{role.value}</span>
                </div>
              ))}
              <div className="pt-3 border-t border-gray-100">
                <div className="flex items-center justify-between font-medium">
                  <span className="text-gray-900">Total Users</span>
                  <span>{userRoleData.reduce((sum, r) => sum + r.value, 0)}</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No user data available</p>
          )}
        </div>

        {/* Video Processing Stats */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Video className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-semibold text-gray-900">Video Processing</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Total Videos</span>
              <span className="text-2xl font-bold text-gray-900">{dashboard?.videos?.total || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Currently Processing</span>
              <span className="text-lg font-medium text-warning-600">{dashboard?.videos?.processing || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Pending Queue</span>
              <span className="text-lg font-medium text-gray-600">{dashboard?.videos?.pending || 0}</span>
            </div>
            <div className="pt-3 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Success Rate</span>
                <span className="font-medium text-success-600">
                  {dashboard?.videos?.total > 0 
                    ? `${(((dashboard?.videos?.total - (dashboard?.videos?.processing || 0) - (dashboard?.videos?.pending || 0)) / dashboard?.videos?.total) * 100).toFixed(0)}%`
                    : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-semibold text-gray-900">Quick Stats</h2>
          </div>
          <div className="space-y-4">
            <div className="p-3 bg-success-50 rounded-lg">
              <p className="text-xs text-success-600 font-medium">Total Collection</p>
              <p className="text-xl font-bold text-success-700">
                ₹{(dashboard?.payments?.collection || 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-warning-50 rounded-lg">
              <p className="text-xs text-warning-600 font-medium">Pending Disputes</p>
              <p className="text-xl font-bold text-warning-700">
                {dashboard?.disputes?.pending || 0}
              </p>
            </div>
            <div className="p-3 bg-primary-50 rounded-lg">
              <p className="text-xs text-primary-600 font-medium">Violations Today</p>
              <p className="text-xl font-bold text-primary-700">
                {dashboard?.violations?.today || 0}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Analytics
