import { useQuery } from '@tanstack/react-query'
import { violationAPI, videoAPI } from '../../services/api'
import { Link } from 'react-router-dom'
import {
  AlertTriangle as AlertTriangleIcon,
  Video,
  AlertTriangle,
  FileText,
  Upload,
  Clock,
  CheckCircle,
  ArrowRight,
  RefreshCw,
  Loader,
  Bot,
} from 'lucide-react'

function PoliceDashboard() {
  // Fetch dashboard stats with auto-refresh every 30 seconds
  const { data: stats, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['police-dashboard'],
    queryFn: async () => {
      const response = await videoAPI.getDashboard()
      return response.data.data
    },
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  })

  // Fetch recent violations
  const { data: recentViolations } = useQuery({
    queryKey: ['recent-violations'],
    queryFn: async () => {
      const response = await violationAPI.getAllViolations({ limit: 5 })
      return response.data.data?.data || []
    },
    refetchInterval: 30000,
  })

  // Fetch processing videos
  const { data: processingVideos } = useQuery({
    queryKey: ['processing-videos'],
    queryFn: async () => {
      const response = await videoAPI.getVideos({ status: 'processing', limit: 5 })
      return response.data.data?.data || []
    },
    refetchInterval: 10000, // More frequent for processing status
  })

  const statCards = [
    {
      label: 'Violations Today',
      value: stats?.violations?.today || 0,
      icon: AlertTriangle,
      color: 'bg-danger-100 text-danger-600',
    },
    {
      label: 'Pending Review',
      value: stats?.violations?.pending || 0,
      icon: Clock,
      color: 'bg-warning-100 text-warning-600',
    },
    {
      label: 'Videos Processing',
      value: stats?.videos?.processing || 0,
      icon: Video,
      color: 'bg-primary-100 text-primary-600',
    },
    {
      label: 'Disputes Pending',
      value: stats?.disputes?.pending || 0,
      icon: FileText,
      color: 'bg-purple-100 text-purple-600',
    },
  ]

  const getStatusBadge = (status) => {
    const styles = {
      pending_review: 'bg-yellow-100 text-yellow-700',
      approved: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
      paid: 'bg-blue-100 text-blue-700',
    }
    return styles[status] || 'bg-gray-100 text-gray-700'
  }

  const formatViolationType = (type) => {
    return type?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Unknown'
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangleIcon className="w-12 h-12 mx-auto text-danger-400 mb-4" />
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
        <Loader className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Police Dashboard</h1>
          <p className="text-gray-500">Traffic violation monitoring and management</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="btn-secondary"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link to="/police/upload" className="btn-primary">
            <Upload className="w-4 h-4 mr-2" />
            Upload Video
          </Link>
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
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mt-4">{stat.value}</h3>
            <p className="text-sm text-gray-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Processing Status Banner */}
      {processingVideos && processingVideos.length > 0 && (
        <div className="card p-4 bg-blue-50 border-blue-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Bot className="w-5 h-5 text-blue-600 animate-pulse" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-blue-800">AI Processing in Progress</h3>
              <p className="text-sm text-blue-700">
                {processingVideos.length} video(s) being analyzed for traffic violations
              </p>
            </div>
            <Link to="/police/upload" className="text-sm font-medium text-blue-800 hover:text-blue-900">
              View Status →
            </Link>
          </div>
          <div className="mt-3 space-y-2">
            {processingVideos.slice(0, 3).map((video) => (
              <div key={video.id} className="flex items-center gap-3 text-sm">
                <Loader className="w-4 h-4 text-blue-600 animate-spin" />
                <span className="text-blue-700">{video.originalName || 'Video'}</span>
                <span className="text-blue-500">• {video.processingStatus}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Violations */}
        <div className="lg:col-span-2 card">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Recent Violations</h2>
            <Link to="/police/violations" className="text-sm text-primary-600 hover:text-primary-700">
              View All <ArrowRight className="w-4 h-4 inline ml-1" />
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {recentViolations?.length > 0 ? (
              recentViolations.map((violation) => (
                <Link
                  key={violation.id}
                  to={`/police/violations/${violation.id}`}
                  className="block p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                        <AlertTriangle className="w-6 h-6 text-danger-500" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {formatViolationType(violation.violationType)}
                        </h4>
                        <p className="text-sm text-gray-500">
                          {violation.detectedVehicleNumber || 'N/A'} • {violation.location || 'Unknown'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(violation.status)}`}>
                        {violation.status?.replace(/_/g, ' ')}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(violation.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="p-12 text-center">
                <CheckCircle className="w-12 h-12 mx-auto text-success-500 mb-3" />
                <p className="font-medium text-gray-900">No recent violations</p>
                <p className="text-sm text-gray-500 mt-1">Upload a video to detect violations</p>
                <Link to="/police/upload" className="btn-primary mt-4 inline-flex">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Video
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link
              to="/police/upload"
              className="flex items-center gap-4 p-4 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors"
            >
              <div className="p-2 bg-primary-100 rounded-lg">
                <Upload className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Upload Video</h4>
                <p className="text-sm text-gray-500">Process new traffic footage</p>
              </div>
            </Link>

            <Link
              to="/police/violations?status=pending_review"
              className="flex items-center gap-4 p-4 bg-warning-50 rounded-lg hover:bg-warning-100 transition-colors"
            >
              <div className="p-2 bg-warning-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-warning-600" />
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Review Violations</h4>
                <p className="text-sm text-gray-500">{stats?.violations?.pending || 0} pending review</p>
              </div>
            </Link>

            <Link
              to="/police/disputes"
              className="flex items-center gap-4 p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <div className="p-2 bg-purple-100 rounded-lg">
                <FileText className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Handle Disputes</h4>
                <p className="text-sm text-gray-500">{stats?.disputes?.pending || 0} awaiting decision</p>
              </div>
            </Link>
          </div>

          {/* Today's Summary */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-3">System Overview</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-danger-500" />
                  Total Violations
                </span>
                <span className="font-medium">{stats?.violations?.total || 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500 flex items-center gap-2">
                  <Video className="w-4 h-4 text-primary-500" />
                  Videos Uploaded
                </span>
                <span className="font-medium">{stats?.videos?.total || 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-success-500" />
                  Total Collected
                </span>
                <span className="font-medium">₹{(stats?.payments?.collection || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PoliceDashboard
