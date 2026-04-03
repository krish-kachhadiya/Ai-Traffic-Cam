import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { violationAPI } from '../../services/api'
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  MapPin,
  Car,
  Clock,
  FileText,
  CheckCircle,
  XCircle,
  Loader,
  IndianRupee,
  Camera,
  Shield,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ErrorBoundary from '../../components/ErrorBoundary'
import EvidenceViewer from '../../components/EvidenceViewer'
import { normalizeViolation } from '../../utils/normalizeViolation'
import { safeFormatDate } from '../../utils/safeDateFormat'

function PoliceViolationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [reviewNotes, setReviewNotes] = useState('')
  const [showReviewForm, setShowReviewForm] = useState(false)

  // Fetch violation details
  const { data, isLoading, error } = useQuery({
    queryKey: ['violation', id],
    queryFn: async () => {
      const response = await violationAPI.getViolation(id)
      const rawViolation = response?.data?.data?.violation || response?.data?.data
      return normalizeViolation(rawViolation)
    },
    enabled: !!id,
    retry: 1,
  })

  const violation = data

  // Review mutation
  const reviewMutation = useMutation({
    mutationFn: async ({ status, reviewNotes }) => {
      const response = await violationAPI.reviewViolation(id, { status, reviewNotes })
      return response.data
    },
    onSuccess: (data, variables) => {
      const action = variables.status === 'issued' ? 'approved' : 'rejected'
      toast.success(`Violation ${action} successfully`)
      queryClient.invalidateQueries(['violation', id])
      queryClient.invalidateQueries(['violations'])
      queryClient.invalidateQueries(['police-dashboard'])
      setShowReviewForm(false)
      setReviewNotes('')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to review violation')
    },
  })

  const handleReview = (status) => {
    if (status === 'dismissed' && !reviewNotes.trim()) {
      toast.error('Please provide review notes for rejection')
      return
    }
    reviewMutation.mutate({ status, reviewNotes })
  }

  const getStatusBadge = (status) => {
    const styles = {
      pending_review: 'badge-warning',
      issued: 'badge-success',
      paid: 'badge-success',
      disputed: 'badge-primary',
      dismissed: 'badge-gray',
    }
    return styles[status] || 'badge-gray'
  }

  const formatViolationType = (type) => {
    if (!type || typeof type !== 'string') return 'Unknown';
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatStatus = (status) => {
    if (!status || typeof status !== 'string') return 'UNKNOWN';
    return status.replace(/_/g, ' ').toUpperCase();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="card p-6 text-center">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Violation</h2>
          <p className="text-gray-600 mb-4">{error.response?.data?.message || 'Failed to load violation details'}</p>
          <button onClick={() => navigate('/police/violations')} className="btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            Back to Violations
          </button>
        </div>
      </div>
    )
  }

  if (!violation) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="card p-6 text-center">
          <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Violation Not Found</h2>
          <button onClick={() => navigate('/police/violations')} className="btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            Back to Violations
          </button>
        </div>
      </div>
    )
  }

  const isPendingReview = violation.status === 'pending_review'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate('/police/violations')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Violations
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Violation Details</h1>
          <p className="text-gray-500">Review and manage violation</p>
        </div>
        <span className={`badge ${getStatusBadge(violation?.status)}`}>
          {formatStatus(violation?.status)}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Violation Info */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-red-100 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {formatViolationType(violation.violationType)}
              </h2>
              <p className="text-sm text-gray-500">Reference: {violation.referenceNumber}</p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <IndianRupee className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-gray-500">Fine Amount</p>
                <p className="font-semibold text-gray-900">₹{violation.fineAmount}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Car className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-gray-500">Vehicle</p>
                <p className="font-semibold text-gray-900">
                  {violation.vehicleNumber || violation.detectedPlate || 'Unknown'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-gray-500">Location</p>
                <p className="font-semibold text-gray-900">
                  {violation.location || 'Not specified'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-gray-500">Detected At</p>
                <p className="font-semibold text-gray-900">
                    {safeFormatDate(violation.detectedAt)}
                </p>
              </div>
            </div>

            {violation.speed && (
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-500">Speed Detected</p>
                  <p className="font-semibold text-gray-900">{violation.speed} km/h</p>
                </div>
              </div>
            )}

            {violation.confidence && (
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-500">Detection Confidence</p>
                  <p className="font-semibold text-gray-900">
                    {(violation.confidence * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            )}

            {violation.reviewedBy && (
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-500">Reviewed By</p>
                  <p className="font-semibold text-gray-900">{violation.reviewedBy}</p>
                  {violation.reviewedAt && (
                    <p className="text-xs text-gray-500">
                      {safeFormatDate(violation.reviewedAt)}
                    </p>
                  )}
                </div>
              </div>
            )}

            {violation.reviewNotes && (
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-500">Review Notes</p>
                  <p className="font-semibold text-gray-900">{violation.reviewNotes}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Evidence Section */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Camera className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Evidence</h2>
              <p className="text-sm text-gray-500">Captured violation evidence</p>
            </div>
          </div>

          <EvidenceViewer 
            imageUrl={violation.evidenceImageUrl}
            videoUrl={violation.evidenceVideoUrl}
            className="aspect-video"
          />
        </div>
      </div>

      {/* Review Section - Only for Pending Review */}
      {isPendingReview && (
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <FileText className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Review Violation</h2>
              <p className="text-sm text-gray-500">Approve or dismiss this violation</p>
            </div>
          </div>

          {!showReviewForm ? (
            <div className="flex gap-3">
              <button
                onClick={() => setShowReviewForm(true)}
                className="btn-primary"
                disabled={reviewMutation.isPending}
              >
                <CheckCircle className="w-4 h-4" />
                Start Review
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Review Notes (Required for rejection)
                </label>
                <textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  rows={4}
                  className="input"
                  placeholder="Add notes about your decision..."
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleReview('issued')}
                  disabled={reviewMutation.isPending}
                  className="btn-success"
                >
                  {reviewMutation.isPending ? (
                    <Loader className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4" />
                  )}
                  Approve & Issue
                </button>

                <button
                  onClick={() => handleReview('dismissed')}
                  disabled={reviewMutation.isPending || !reviewNotes.trim()}
                  className="btn-danger"
                >
                  {reviewMutation.isPending ? (
                    <Loader className="w-4 h-4 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  Dismiss
                </button>

                <button
                  onClick={() => {
                    setShowReviewForm(false)
                    setReviewNotes('')
                  }}
                  disabled={reviewMutation.isPending}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Vehicle Owner Info (if available) */}
      {violation.Vehicle && (
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-gray-100 rounded-lg">
              <Car className="w-6 h-6 text-gray-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Vehicle Information</h2>
              <p className="text-sm text-gray-500">Owner details</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Registration Number</p>
              <p className="font-semibold text-gray-900">{violation.Vehicle.registrationNumber}</p>
            </div>
            {violation.Vehicle.model && (
              <div>
                <p className="text-gray-500">Model</p>
                <p className="font-semibold text-gray-900">{violation.Vehicle.model}</p>
              </div>
            )}
            {violation.Vehicle.color && (
              <div>
                <p className="text-gray-500">Color</p>
                <p className="font-semibold text-gray-900">{violation.Vehicle.color}</p>
              </div>
            )}
            {violation?.Vehicle?.User && (
              <div>
                <p className="text-gray-500">Owner</p>
                <p className="font-semibold text-gray-900">{violation?.Vehicle?.User?.name || 'N/A'}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// Wrap with ErrorBoundary
const PoliceViolationDetailWithErrorBoundary = () => (
  <ErrorBoundary errorMessage="Failed to load violation details. Please refresh the page.">
    <PoliceViolationDetail />
  </ErrorBoundary>
)

export default PoliceViolationDetailWithErrorBoundary
