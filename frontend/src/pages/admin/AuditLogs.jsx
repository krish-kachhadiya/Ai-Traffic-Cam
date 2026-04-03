import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminAPI } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import {
  Search,
  Filter,
  Download,
  User,
  AlertTriangle,
  DollarSign,
  Settings,
  LogIn,
  LogOut,
  Edit,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  MapPin,
  Monitor,
} from 'lucide-react'

function AuditLogs() {
  const { user, isLoading: authLoading } = useAuth()
  const [filters, setFilters] = useState({
    search: '',
    action: '',
    entityType: '',
    dateFrom: '',
    dateTo: '',
    page: 1,
    limit: 20,
  })

  // Fetch audit logs - only if user is admin
  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', filters],
    queryFn: async () => {
      const params = { ...filters }
      Object.keys(params).forEach(key => {
        if (!params[key]) delete params[key]
      })
      const response = await adminAPI.getAuditLogs(params)
      return response.data.data
    },
    enabled: !authLoading && user && user.role === 'admin', // Only run query if user is authenticated admin
  })

  const logs = data?.data || []
  const pagination = data?.pagination || { totalItems: 0, totalPages: 1 }

  const getActionIcon = (action) => {
    const icons = {
      LOGIN: LogIn,
      LOGOUT: LogOut,
      CREATE: Edit,
      UPDATE: Edit,
      DELETE: Trash2,
      VIEW: Eye,
    }
    return icons[action] || Settings
  }

  const getActionColor = (action) => {
    const colors = {
      LOGIN: 'bg-success-100 text-success-600',
      LOGOUT: 'bg-gray-100 text-gray-600',
      CREATE: 'bg-primary-100 text-primary-600',
      UPDATE: 'bg-warning-100 text-warning-600',
      DELETE: 'bg-danger-100 text-danger-600',
      VIEW: 'bg-gray-100 text-gray-600',
    }
    return colors[action] || 'bg-gray-100 text-gray-600'
  }

  const getEntityIcon = (entityType) => {
    const icons = {
      user: User,
      violation: AlertTriangle,
      dispute: AlertTriangle,
      payment: DollarSign,
      settings: Settings,
    }
    return icons[entityType] || Settings
  }

  const formatTimeAgo = (date) => {
    const now = new Date()
    const diff = now - new Date(date)
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  const actionTypes = ['LOGIN', 'LOGOUT', 'CREATE', 'UPDATE', 'DELETE', 'VIEW']
  const entityTypes = ['user', 'violation', 'dispute', 'payment', 'vehicle', 'settings']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
          <p className="text-gray-500">Track all system activities and changes</p>
        </div>
        <button className="btn-secondary">
          <Download className="w-4 h-4 mr-2" />
          Export Logs
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="md:col-span-2 relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="input pl-10 w-full"
              placeholder="Search by description, user, IP..."
            />
          </div>
          <select
            value={filters.action}
            onChange={(e) => setFilters({ ...filters, action: e.target.value, page: 1 })}
            className="input"
          >
            <option value="">All Actions</option>
            {actionTypes.map(action => (
              <option key={action} value={action}>{action}</option>
            ))}
          </select>
          <select
            value={filters.entityType}
            onChange={(e) => setFilters({ ...filters, entityType: e.target.value, page: 1 })}
            className="input"
          >
            <option value="">All Entities</option>
            {entityTypes.map(type => (
              <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
            ))}
          </select>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value, page: 1 })}
            className="input"
          />
        </div>
      </div>

      {/* Logs List */}
      <div className="card">
        <div className="divide-y divide-gray-100">
          {isLoading ? (
            <div className="p-12 text-center">
              <div className="spinner-lg mx-auto"></div>
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              No audit logs found
            </div>
          ) : (
            logs.map((log) => {
              const ActionIcon = getActionIcon(log.action)
              const EntityIcon = getEntityIcon(log.entityType)
              
              return (
                <div key={log.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start gap-4">
                    {/* Action Icon */}
                    <div className={`p-2 rounded-lg ${getActionColor(log.action)}`}>
                      <ActionIcon className="w-5 h-5" />
                    </div>

                    {/* Main Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900">
                              {log.action}
                            </span>
                            <span className="text-gray-400">•</span>
                            <span className="flex items-center gap-1 text-sm text-gray-600">
                              <EntityIcon className="w-4 h-4" />
                              {log.entityType}
                            </span>
                            <span className="text-xs text-gray-400 font-mono">
                              {log.entityId}
                            </span>
                          </div>
                          <p className="text-gray-600 mt-1">{log.description}</p>
                        </div>
                        <span className="text-sm text-gray-400 whitespace-nowrap">
                          {formatTimeAgo(log.createdAt)}
                        </span>
                      </div>

                      {/* Meta Info */}
                      <div className="flex items-center gap-4 mt-3 text-sm text-gray-400">
                        <span className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          {log.user?.firstName} {log.user?.lastName}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {log.ipAddress}
                        </span>
                        <span className="flex items-center gap-1">
                          <Monitor className="w-4 h-4" />
                          {log.userAgent?.split('/')[0]}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing {((filters.page - 1) * filters.limit) + 1} to {Math.min(filters.page * filters.limit, pagination.totalItems)} of {pagination.totalItems} logs
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
              disabled={filters.page === 1}
              className="btn-icon disabled:opacity-50"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm text-gray-600">
              Page {filters.page} of {pagination.totalPages || 1}
            </span>
            <button
              onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
              disabled={filters.page >= (pagination.totalPages || 1)}
              className="btn-icon disabled:opacity-50"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuditLogs
