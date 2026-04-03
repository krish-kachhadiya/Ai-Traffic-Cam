import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { violationAPI } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import ViolationMemo from '../../components/ViolationMemo/ViolationMemo'
import { normalizeViolation } from '../../utils/normalizeViolation'
import EvidenceViewer from '../../components/EvidenceViewer'
import {
  Search,
  Filter,
  Eye,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  X,
  Loader,
  Bot,
  FileText,
  Image as ImageIcon // Renamed to avoid conflict with HTML Image
} from 'lucide-react'
import toast from 'react-hot-toast'

function AllViolations() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState({
    search: '',
    status: searchParams.get('status') || '',
    violationType: '',
    page: 1,
    limit: 10,
  })
  const [showFilters, setShowFilters] = useState(false)
  
  // Modals state
  const [reviewModal, setReviewModal] = useState(null) // For manual approval logic
  const [memoViolation, setMemoViolation] = useState(null) // For View Challan
  const [photoViolation, setPhotoViolation] = useState(null) // For View Photo
  
  const [reviewNotes, setReviewNotes] = useState('')
  const [overrideReason, setOverrideReason] = useState('')
  const [isManualOverride, setIsManualOverride] = useState(false)

  // Fetch violations
  const { data, isLoading, error } = useQuery({
    queryKey: ['all-violations', filters],
    queryFn: async () => {
      const params = { ...filters }
      Object.keys(params).forEach(key => {
        if (!params[key]) delete params[key]
      })
      const response = await violationAPI.getAllViolations(params)
      return response.data.data
    },
  })

  // Review mutation
  const reviewMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const data = {
        status,
        reviewNotes,
        isManualOverride,
        overrideReason: isManualOverride ? overrideReason : undefined,
      }
      const response = await violationAPI.reviewViolation(id, data)
      return response.data.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['all-violations'])
      toast.success(`Violation ${data.status === 'approved' ? 'approved' : 'rejected'} successfully!`)
      closeReviewModal()
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to review violation')
    },
  })

  const closeReviewModal = () => {
    setReviewModal(null)
    setReviewNotes('')
    setOverrideReason('')
    setIsManualOverride(false)
  }

  const handleReview = (status) => {
    if (!reviewNotes.trim()) {
      toast.error('Review notes are required')
      return
    }
    if (isManualOverride && !overrideReason.trim()) {
      toast.error('Override reason is required for manual override')
      return
    }
    reviewMutation.mutate({ id: reviewModal.id, status })
  }

  const violations = data?.data || []
  const pagination = data?.pagination || { totalItems: 0, totalPages: 1 }

  const getStatusBadge = (status) => {
    const styles = {
      pending_review: 'bg-yellow-100 text-yellow-700',
      approved: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
      paid: 'bg-blue-100 text-blue-700',
      disputed: 'bg-purple-100 text-purple-700',
    }
    return styles[status] || 'bg-gray-100 text-gray-700'
  }

  const formatViolationType = (type) => {
    return type?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Unknown'
  }

  const violationTypes = [
    'red_light', 'speed_violation', 'no_helmet', 'no_seatbelt',
    'wrong_way', 'triple_riding', 'lane_violation', 'illegal_parking', 'signal_jump'
  ]

  if (error) {
    return (
      <div className="card p-12 text-center">
        <AlertTriangle className="w-12 h-12 mx-auto text-red-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load violations</h3>
        <p className="text-gray-500">{error.message}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">All Violations</h1>
          <p className="text-gray-500">Review and manage AI-detected traffic violations</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="input pl-10 w-full"
              placeholder="Search by challan number, vehicle number..."
            />
          </div>
          <div className="flex gap-2">
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
              className="input w-auto"
            >
              <option value="">All Status</option>
              <option value="pending_review">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="paid">Paid</option>
              <option value="disputed">Disputed</option>
            </select>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`btn-secondary ${showFilters ? 'bg-primary-50 text-primary-600' : ''}`}
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </button>
          </div>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div>
              <label className="label">Violation Type</label>
              <select
                value={filters.violationType}
                onChange={(e) => setFilters({ ...filters, violationType: e.target.value, page: 1 })}
                className="input"
              >
                <option value="">All Types</option>
                {violationTypes.map(type => (
                  <option key={type} value={type}>{formatViolationType(type)}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => setFilters({
                  search: '',
                  status: '',
                  violationType: '',
                  page: 1,
                  limit: 10,
                })}
                className="btn-secondary w-full"
              >
                Clear Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Challan</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vehicle</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Violation</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">AI Confidence</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fine</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <Loader className="w-8 h-8 animate-spin mx-auto text-primary-500" />
                  </td>
                </tr>
              ) : violations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-500">
                    <AlertTriangle className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                    <p>No violations found</p>
                  </td>
                </tr>
              ) : (
                violations.map((violation) => (
                  <tr key={violation.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-900">{violation.challanNumber || '-'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm">{violation.detectedVehicleNumber || '-'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-500" />
                        <span className="text-sm">{formatViolationType(violation.violationType)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Bot className="w-4 h-4 text-blue-500" />
                        <span className={`text-sm font-medium ${
                          violation.aiConfidenceScore >= 0.8 ? 'text-green-600' :
                          violation.aiConfidenceScore >= 0.6 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {violation.aiConfidenceScore ? `${(violation.aiConfidenceScore * 100).toFixed(0)}%` : '-'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <MapPin className="w-4 h-4" />
                        <span className="truncate max-w-[150px]">{violation.location || '-'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      ₹{parseFloat(violation.fineAmount || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(violation.status)}`}>
                        {violation.status?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        
                        {/* View Video */}
                        <Link
                          to={violation.videoId ? `/police/videos/${violation.videoId}?violationId=${violation.id}` : `/police/violations/${violation.id}`}
                          className="p-2 text-gray-400 hover:text-blue-600"
                          title="View in Video Player"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>

                        {/* View Photo (New) */}
                        <button
                          onClick={() => setPhotoViolation(violation)}
                          className="p-2 text-gray-400 hover:text-purple-600"
                          title="View Evidence Photo"
                        >
                          <ImageIcon className="w-4 h-4" />
                        </button>

                        {/* View Memo/Challan (New) */}
                        <button
                          onClick={() => setMemoViolation(violation)}
                          className="p-2 text-gray-400 hover:text-orange-600"
                          title="View E-Challan"
                        >
                          <FileText className="w-4 h-4" />
                        </button>

                        {/* Action Buttons (Only if pending) */}
                        {violation.status === 'pending_review' && (
                          <>
                            <button
                              onClick={() => setReviewModal(violation)}
                              className="p-2 text-green-500 hover:text-green-600"
                              title="Approve"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setReviewModal(violation)}
                              className="p-2 text-red-500 hover:text-red-600"
                              title="Reject"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Showing {((filters.page - 1) * filters.limit) + 1} to {Math.min(filters.page * filters.limit, pagination.totalItems)} of {pagination.totalItems} results
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
              disabled={filters.page === 1}
              className="p-2 rounded-lg disabled:opacity-50 hover:bg-gray-100"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium">
              {filters.page} / {pagination.totalPages || 1}
            </span>
            <button
              onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
              disabled={filters.page >= pagination.totalPages}
              className="p-2 rounded-lg disabled:opacity-50 hover:bg-gray-100"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* --- MODALS --- */}

      {/* 1. Violation Memo Modal (The Challan Receipt) */}
      {memoViolation && (
        <ViolationMemo 
          violation={memoViolation}
          onClose={() => setMemoViolation(null)}
          onApprove={() => {
             // If needed, can hook up approval here too
             setMemoViolation(null);
             setReviewModal(memoViolation);
          }}
          onReject={() => {
             setMemoViolation(null);
             setReviewModal(memoViolation);
          }}
          userRole={user?.role}
        />
      )}

      {/* 2. Photo Modal (Simple Evidence View) */}
      {photoViolation && (() => {
        const normalized = normalizeViolation(photoViolation);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setPhotoViolation(null)}>
            <div className="relative max-w-4xl max-h-[90vh] w-full" onClick={e => e.stopPropagation()}>
              <button 
                onClick={() => setPhotoViolation(null)}
                className="absolute -top-10 right-0 text-white hover:text-gray-300"
              >
                <X className="w-8 h-8" />
              </button>
              <div className="rounded-lg overflow-hidden">
                <EvidenceViewer 
                  imageUrl={normalized.evidenceImageUrl}
                  videoUrl={normalized.evidenceVideoUrl}
                  className="min-h-[400px]"
                />
              </div>
              <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-1 rounded text-sm">
                {formatViolationType(normalized.violationType)} | Conf: {Math.round(normalized.aiConfidenceScore * 100)}%
              </div>
            </div>
          </div>
        );
      })()}

      {/* 3. Review Modal (Approval/Rejection Actions) */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full mx-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Review Violation</h3>
              <button onClick={closeReviewModal} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Violation Summary */}
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-gray-500">Vehicle:</span> <span className="font-medium">{reviewModal.detectedVehicleNumber}</span></div>
                <div><span className="text-gray-500">Type:</span> <span className="font-medium">{formatViolationType(reviewModal.violationType)}</span></div>
                <div><span className="text-gray-500">Fine:</span> <span className="font-medium">₹{parseFloat(reviewModal.fineAmount || 0).toLocaleString()}</span></div>
                <div><span className="text-gray-500">AI Confidence:</span> <span className="font-medium">{reviewModal.aiConfidenceScore ? `${(reviewModal.aiConfidenceScore * 100).toFixed(0)}%` : '-'}</span></div>
              </div>
              {reviewModal.aiExplanation && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-500 mb-1">AI Explanation:</p>
                  <p className="text-sm text-gray-700">{reviewModal.aiExplanation}</p>
                </div>
              )}
            </div>

            {/* Review Notes */}
            <div className="mb-4">
              <label className="label">Review Notes *</label>
              <textarea
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                className="input min-h-[100px]"
                placeholder="Enter your review notes..."
              />
            </div>

            {/* Manual Override */}
            <div className="mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isManualOverride}
                  onChange={(e) => setIsManualOverride(e.target.checked)}
                  className="w-4 h-4 text-primary-600 border-gray-300 rounded"
                />
                <span className="text-sm text-gray-700">Manual Override (overriding AI decision)</span>
              </label>
              {isManualOverride && (
                <input
                  type="text"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className="input mt-2"
                  placeholder="Enter reason for override..."
                />
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={() => handleReview('rejected')}
                disabled={reviewMutation.isPending}
                className="flex-1 py-2 px-4 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {reviewMutation.isPending ? <Loader className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                Reject
              </button>
              <button
                onClick={() => handleReview('approved')}
                disabled={reviewMutation.isPending}
                className="flex-1 py-2 px-4 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {reviewMutation.isPending ? <Loader className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AllViolations