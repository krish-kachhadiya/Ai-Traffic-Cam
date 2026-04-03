import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { disputeAPI } from '../../services/api'
import {
  Search,
  Filter,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Eye,
  MessageSquare,
  FileText,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  User,
  Calendar,
  Image,
  Video,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ResolutionEditor from '../../components/ResolutionEditor'
import ConfirmationModal from '../../components/ConfirmationModal'
import ErrorBoundary from '../../components/ErrorBoundary'
import EvidenceViewer from '../../components/EvidenceViewer'
import { normalizeDispute, normalizeDisputes } from '../../utils/normalizeViolation'
import { safeFormatDate } from '../../utils/safeDateFormat'

function DisputeReview() {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState({
    status: '',
    page: 1,
    limit: 10,
  })
  const [selectedDispute, setSelectedDispute] = useState(null)
  const [decision, setDecision] = useState({
    status: '',
    remarks: '',
  })
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, action: null })
  const [pendingAction, setPendingAction] = useState(null)

  // Fetch disputes with STRICT normalization
  const { data, isLoading } = useQuery({
    queryKey: ['disputes', filters],
    queryFn: async () => {
      const response = await disputeAPI.getAllDisputes(filters)
      const rawDisputes = response?.data?.data?.disputes || []
      const normalizedData = {
        disputes: normalizeDisputes(rawDisputes),
        pagination: response?.data?.data?.pagination || { total: 0, pages: 1, current: 1 }
      }
      return normalizedData
    },
  })

  // Resolve dispute mutation
  const resolveMutation = useMutation({
    mutationFn: async ({ id, action, resolutionNote }) => {
      const response = await disputeAPI.resolveDispute(id, { action, resolutionNote })
      return response.data
    },
    onSuccess: () => {
      // Clear localStorage draft
      if (selectedDispute?.id) {
        localStorage.removeItem(`dispute_draft_${selectedDispute.id}`)
      }
      toast.success('Dispute resolved successfully')
      queryClient.invalidateQueries(['disputes'])
      setSelectedDispute(null)
      setDecision({ status: '', remarks: '' })
      setPendingAction(null)
      setConfirmModal({ isOpen: false, action: null })
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to resolve dispute')
      setConfirmModal({ isOpen: false, action: null })
    },
  })

  // Review dispute mutation (complex)
  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, remarks }) => {
      const response = await disputeAPI.resolveDispute(id, { status, remarks })
      return response.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['disputes'])
      setSelectedDispute(null)
      setDecision({ status: '', remarks: '' })
      toast.success('Dispute resolved successfully!')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to resolve dispute')
    },
  })

  const disputes = Array.isArray(data?.disputes) ? data.disputes : []
  const pagination = data?.pagination || { total: 0, pages: 1, current: 1 }

  const handleQuickResolve = (action) => {
    // Validation
    if (!decision.remarks || decision.remarks.length < 15) {
      toast.error('Please provide resolution notes (minimum 15 characters)')
      return
    }

    // Open confirmation modal
    setConfirmModal({ isOpen: true, action })
  }

  const handleConfirmResolve = () => {
    resolveMutation.mutate({
      id: selectedDispute.id,
      action: confirmModal.action,
      resolutionNote: decision.remarks
    })
  }

  const handleResolve = () => {
    if (!decision.status) {
      toast.error('Please select a decision')
      return
    }
    if (!decision.remarks) {
      toast.error('Please provide remarks')
      return
    }

    resolveMutation.mutate({
      id: selectedDispute.id,
      status: decision.status,
      remarks: decision.remarks,
    })
  }

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'badge-warning',
      approved: 'badge-success',
      rejected: 'badge-danger',
      under_review: 'badge-primary',
    }
    return styles[status] || 'badge-gray'
  }

  const getCategoryLabel = (category) => {
    const labels = {
      wrong_vehicle: 'Wrong Vehicle',
      vehicle_not_mine: 'Vehicle Not Mine',
      emergency_situation: 'Emergency Situation',
      signal_malfunction: 'Signal Malfunction',
      ai_error: 'AI Error',
      incorrect_location: 'Incorrect Location',
      incorrect_time: 'Incorrect Time',
      other: 'Other',
    }
    return labels[category] || category
  }

  const getAIConfidenceColor = (confidence) => {
    if (confidence >= 0.8) return 'text-success-600'
    if (confidence >= 0.5) return 'text-warning-600'
    return 'text-danger-600'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dispute Review</h1>
          <p className="text-gray-500">Review and resolve citizen disputes with AI assistance</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dispute List */}
        <div className="lg:col-span-1">
          <div className="card">
            {/* Filters */}
            <div className="p-4 border-b border-gray-100">
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
                className="input w-full"
              >
                <option value="">All Disputes</option>
                <option value="pending">Pending Review</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            {/* Dispute Items */}
            <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
              {isLoading ? (
                <div className="p-8 text-center">
                  <div className="spinner mx-auto"></div>
                </div>
              ) : disputes.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  No disputes found
                </div>
              ) : (
                disputes.map((dispute) => (
                  <button
                    key={dispute.id || Math.random()}
                    onClick={() => {
                      setSelectedDispute(dispute)
                      setDecision({ status: '', remarks: '' })
                    }}
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedDispute?.id === dispute.id ? 'bg-primary-50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {dispute.violation?.challanNumber || 'N/A'}
                        </h4>
                        <p className="text-sm text-gray-500 mt-1">
                          {getCategoryLabel(dispute.category)}
                        </p>
                        <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                          <Calendar className="w-3 h-3" />
                          {safeFormatDate(dispute.createdAt, 'dd MMM yyyy')}
                        </div>
                      </div>
                      <span className={`badge ${getStatusBadge(dispute.status)}`}>
                        {typeof dispute.status === 'string' ? dispute.status.replace(/_/g, ' ') : 'unknown'}
                      </span>
                    </div>

                    {/* AI Recommendation Preview */}
                    {dispute.aiDisputeAnalysis && (
                      <div className="mt-3 p-2 bg-purple-50 rounded-lg">
                        <div className="flex items-center gap-1 text-xs text-purple-600">
                          <Sparkles className="w-3 h-3" />
                          AI: {dispute.aiDisputeAnalysis.recommendation || 'No recommendation'}
                          <span className={`ml-auto ${getAIConfidenceColor(dispute.aiDisputeAnalysis.confidence || 0)}`}>
                            {Math.round((dispute.aiDisputeAnalysis.confidence || 0) * 100)}%
                          </span>
                        </div>
                      </div>
                    )}
                  </button>
                ))
              )}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="p-4 border-t border-gray-100 flex items-center justify-between">
                <button
                  onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                  disabled={filters.page === 1}
                  className="btn-icon disabled:opacity-50"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-sm text-gray-500">
                  Page {filters.page} of {pagination.pages}
                </span>
                <button
                  onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                  disabled={filters.page === pagination.pages}
                  className="btn-icon disabled:opacity-50"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Dispute Detail */}
        <div className="lg:col-span-2">
          {selectedDispute ? (
            <div className="space-y-6">
              {/* Dispute Header */}
              <div className="card p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      Dispute #{selectedDispute.id}
                    </h2>
                    <p className="text-gray-500">
                      {getCategoryLabel(selectedDispute.disputeReason)}
                    </p>
                  </div>
                  <span className={`badge ${getStatusBadge(selectedDispute.status)}`}>
                    {selectedDispute.status}
                  </span>
                </div>

                {/* Violation Info */}
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-gray-900">Violation Details</h3>
                    {selectedDispute.violation?.videoId && (
                      <Link
                        to={`/police/videos/${selectedDispute.violation.videoId}?violationId=${selectedDispute.violationId}`}
                        className="btn-primary text-sm flex items-center gap-2"
                      >
                        <Video className="w-4 h-4" />
                        View Video Evidence
                      </Link>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Challan Number:</span>
                      <p className="font-medium">{selectedDispute?.violation?.challanNumber || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Vehicle:</span>
                      <p className="font-medium font-mono">{selectedDispute?.violation?.vehicleNumber || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Violation Type:</span>
                      <p className="font-medium">
                        {typeof selectedDispute.violation.violationType === 'string'
                          ? selectedDispute.violation.violationType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                          : 'Unknown'}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Fine Amount:</span>
                      <p className="font-medium">₹{(Number(selectedDispute.violation.fineAmount) || 0).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Citizen Statement */}
              <div className="card p-6">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary-600" />
                  Citizen's Statement
                </h3>
                <p className="text-gray-700 whitespace-pre-wrap">
                  {selectedDispute.detailedExplanation}
                </p>

                {/* Citizen Info */}
                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-gray-500" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {selectedDispute.filer?.firstName} {selectedDispute.filer?.lastName}
                    </p>
                    <p className="text-sm text-gray-500">{selectedDispute.filer?.email}</p>
                  </div>
                </div>
              </div>

              {/* Evidence */}
              {selectedDispute.evidence && selectedDispute.evidence.length > 0 && (
                <div className="card p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Image className="w-5 h-5 text-primary-600" />
                    Supporting Evidence
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    {selectedDispute.evidence.map((file, index) => (
                      <div key={index} className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
                        <img
                          src={file?.url || ''}
                          alt={`Evidence ${index + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E'
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Analysis */}
              {selectedDispute.aiDisputeAnalysis && (
                <div className="card p-6 bg-gradient-to-br from-purple-50 to-indigo-50 border-purple-100">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-600" />
                    AI Analysis & Recommendation
                  </h3>

                  <div className="space-y-4">
                    {/* Recommendation */}
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${
                        selectedDispute.aiDisputeAnalysis.recommendation === 'approve'
                          ? 'bg-success-100'
                          : 'bg-danger-100'
                      }`}>
                        {selectedDispute.aiDisputeAnalysis.recommendation === 'approve' ? (
                          <ThumbsUp className="w-6 h-6 text-success-600" />
                        ) : (
                          <ThumbsDown className="w-6 h-6 text-danger-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          AI Recommends: {selectedDispute.aiDisputeAnalysis.recommendation === 'approve' ? 'Approve' : selectedDispute.aiDisputeAnalysis.recommendation === 'reject' ? 'Reject' : 'Manual Review'}
                        </p>
                        <p className={`text-sm ${getAIConfidenceColor(selectedDispute.aiDisputeAnalysis.confidence || 0)}`}>
                          {Math.round((selectedDispute.aiDisputeAnalysis.confidence || 0) * 100)}% confidence
                        </p>
                      </div>
                    </div>

                    {/* Factors */}
                    {selectedDispute.disputeFactors && selectedDispute.disputeFactors.length > 0 && (
                      <div className="grid grid-cols-2 gap-3">
                        {selectedDispute.disputeFactors.map((factor, index) => (
                          <div key={index} className="p-3 bg-white/60 rounded-lg">
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-600">{factor.name || 'Unknown'}</span>
                              <span className={`text-sm font-medium ${
                                (factor.score || 0) > 0.7 ? 'text-success-600' : 
                                (factor.score || 0) > 0.4 ? 'text-warning-600' : 'text-danger-600'
                              }`}>
                                {Math.round((factor.score || 0) * 100)}%
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-purple-500"
                                style={{ width: `${(factor.score || 0) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Decision Form */}
              {(selectedDispute.status === 'pending' || selectedDispute.status === 'under_review') && (
                <div className="card p-6">
                  <h3 className="font-semibold text-gray-900 mb-6">Resolve Dispute</h3>

                  {/* Resolution Editor */}
                  <ResolutionEditor
                    value={decision.remarks}
                    onChange={(value) => setDecision({ ...decision, remarks: value })}
                    disputeId={selectedDispute.id}
                    pendingAction={pendingAction}
                  />

                  {/* Quick Action Buttons */}
                  <div className="grid grid-cols-2 gap-4 mt-8">
                    <button
                      onClick={() => {
                        setPendingAction('accept')
                        handleQuickResolve('accept')
                      }}
                      disabled={resolveMutation.isPending || !decision.remarks || decision.remarks.length < 15}
                      className="btn-success py-4 text-base font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition-all"
                    >
                      <ThumbsUp className="w-5 h-5" />
                      Accept Dispute
                    </button>
                    <button
                      onClick={() => {
                        setPendingAction('reject')
                        handleQuickResolve('reject')
                      }}
                      disabled={resolveMutation.isPending || !decision.remarks || decision.remarks.length < 15}
                      className="btn-danger py-4 text-base font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition-all"
                    >
                      <ThumbsDown className="w-5 h-5" />
                      Reject Dispute
                    </button>
                  </div>
                </div>
              )}

              {/* Already Resolved */}
              {selectedDispute.status !== 'pending' && selectedDispute.status !== 'under_review' && (
                <div className="card p-6">
                  <div className="flex items-center gap-3 text-gray-600">
                    <CheckCircle className="w-5 h-5" />
                    <p>This dispute has been resolved.</p>
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="card p-12 text-center">
              <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900">Select a Dispute</h3>
              <p className="text-gray-500 mt-1">
                Choose a dispute from the list to view details and make a decision
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => {
          setConfirmModal({ isOpen: false, action: null })
          setPendingAction(null)
        }}
        onConfirm={handleConfirmResolve}
        action={confirmModal.action}
        disputeData={selectedDispute}
        isLoading={resolveMutation.isPending}
      />
    </div>
  )
}

// Wrap with ErrorBoundary
const DisputeReviewWithErrorBoundary = () => (
  <ErrorBoundary errorMessage="Failed to load dispute review. Please refresh the page.">
    <DisputeReview />
  </ErrorBoundary>
)

export default DisputeReviewWithErrorBoundary
