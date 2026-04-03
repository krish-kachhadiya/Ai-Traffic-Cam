import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { violationAPI } from '../../services/api'
import {
  AlertTriangle,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Calendar,
  MapPin,
  Car,
  Eye,
  CreditCard,
  FileText,
} from 'lucide-react'
import { format } from 'date-fns'

function MyViolations() {
  const [filters, setFilters] = useState({
    status: 'all',
    search: '',
    page: 1,
    limit: 10,
  })

  // Fetch violations
  const { data, isLoading, error } = useQuery({
    queryKey: ['my-violations', filters],
    queryFn: async () => {
      const params = {
        page: filters.page,
        limit: filters.limit,
      }
      if (filters.status !== 'all') {
        params.status = filters.status
      }
      if (filters.search) {
        params.search = filters.search
      }
      const response = await violationAPI.getMyViolations(params)
      return response.data.data
    },
  })

  const violations = data?.data || []
  const pagination = data?.pagination || { currentPage: 1, totalPages: 1, totalItems: 0 }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key !== 'page' ? 1 : value, // Reset page when filter changes
    }))
  }

  const getStatusBadge = (status) => {
    const badges = {
      pending_review: { className: 'badge-warning', label: 'Pending Review' },
      issued: { className: 'badge-danger', label: 'Issued' },
      approved: { className: 'badge-warning', label: 'Approved' },
      paid: { className: 'badge-success', label: 'Paid' },
      disputed: { className: 'badge-primary', label: 'Under Dispute' },
      rejected: { className: 'badge-gray', label: 'Rejected' },
      resolved: { className: 'badge-success', label: 'Resolved' },
    }
    return badges[status] || badges.pending_review
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Violations</h1>
        <p className="text-gray-600 mt-1">View and manage your traffic violations</p>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by challan number or plate..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="input pl-10"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-400" />
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="select min-w-[150px]"
            >
              <option value="all">All Status</option>
              <option value="pending_review">Pending Review</option>
              <option value="issued">Issued (Unpaid)</option>
              <option value="paid">Paid</option>
              <option value="disputed">Under Dispute</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Violations List */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="spinner-lg"></div>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-danger-600">
            Failed to load violations. Please try again.
          </div>
        ) : violations.length === 0 ? (
          <div className="p-12 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No violations found</h3>
            <p className="text-gray-500 mt-1">
              {filters.status !== 'all' || filters.search
                ? 'Try adjusting your filters'
                : 'You have no traffic violations on record'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Violation</th>
                    <th>Vehicle</th>
                    <th>Date & Location</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {violations.map((violation) => {
                    const status = getStatusBadge(violation.status)
                    return (
                      <tr key={violation.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-danger-100">
                              <AlertTriangle className="w-4 h-4 text-danger-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {violation.violationType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                              </p>
                              <p className="text-xs text-gray-500">#{violation.challanNumber}</p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <Car className="w-4 h-4 text-gray-400" />
                            <span className="font-mono text-sm">{violation.detectedVehicleNumber || violation.vehicle?.registrationNumber}</span>
                          </div>
                        </td>
                        <td>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-sm">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              {violation.violationTime || violation.createdAt 
                                ? format(new Date(violation.violationTime || violation.createdAt), 'MMM d, yyyy h:mm a')
                                : 'Date not available'}
                            </div>
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <MapPin className="w-3 h-3" />
                              {violation.location || 'Location not specified'}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="font-semibold">₹{violation.fineAmount?.toLocaleString()}</span>
                        </td>
                        <td>
                          <span className={status.className}>{status.label}</span>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/citizen/violations/${violation.id}`}
                              className="btn-icon"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                            {(violation.status === 'issued' || violation.status === 'approved') && !violation.disputes?.length && (
                              <>
                                <Link
                                  to={`/citizen/violations/${violation.id}?action=pay`}
                                  className="btn-icon text-success-600"
                                  title="Pay Now"
                                >
                                  <CreditCard className="w-4 h-4" />
                                </Link>
                                <Link
                                  to={`/citizen/violations/${violation.id}/dispute`}
                                  className="btn-icon text-primary-600"
                                  title="File Dispute"
                                >
                                  <FileText className="w-4 h-4" />
                                </Link>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-gray-100">
              {violations.map((violation) => {
                const status = getStatusBadge(violation.status)
                return (
                  <Link
                    key={violation.id}
                    to={`/citizen/violations/${violation.id}`}
                    className="block p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-gray-900">
                          {violation.violationType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                        <p className="text-xs text-gray-500">#{violation.challanNumber}</p>
                      </div>
                      <span className={status.className}>{status.label}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Car className="w-4 h-4" />
                        <span className="font-mono">{violation.detectedVehicleNumber || violation.vehicle?.registrationNumber}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {violation.violationTime || violation.createdAt
                          ? format(new Date(violation.violationTime || violation.createdAt), 'MMM d, yyyy')
                          : 'Date not available'}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="font-semibold text-lg">₹{violation.fineAmount?.toLocaleString()}</span>
                      <span className="text-primary-600 text-sm font-medium">View Details →</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Showing {(pagination.currentPage - 1) * filters.limit + 1} to{' '}
              {Math.min(pagination.currentPage * filters.limit, pagination.totalItems)} of{' '}
              {pagination.totalItems} violations
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleFilterChange('page', pagination.currentPage - 1)}
                disabled={pagination.currentPage === 1}
                className="btn-icon disabled:opacity-50"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-medium">
                {pagination.currentPage} / {pagination.totalPages}
              </span>
              <button
                onClick={() => handleFilterChange('page', pagination.currentPage + 1)}
                disabled={pagination.currentPage === pagination.totalPages}
                className="btn-icon disabled:opacity-50"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default MyViolations
