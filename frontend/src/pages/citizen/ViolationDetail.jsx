import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { violationAPI, paymentAPI } from '../../services/api'
import PaymentModal from '../../components/PaymentModal'
import { normalizeViolation } from '../../utils/normalizeViolation'
import EvidenceViewer from '../../components/EvidenceViewer'
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  MapPin,
  Car,
  Clock,
  CreditCard,
  FileText,
  Image,
  Download,
  CheckCircle,
  XCircle,
  Play,
  Loader,
  IndianRupee,
  Camera,
  Shield,
} from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

function ViolationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false)

  // Fetch violation details
  const { data, isLoading, error } = useQuery({
    queryKey: ['violation', id],
    queryFn: async () => {
      const response = await violationAPI.getViolation(id)
      const violationData = response.data.data.violation || response.data.data
      
      // Debug: Log evidence URLs (PRODUCTION DEBUG)
      console.log('📸 VIOLATION EVIDENCE DATA:', {
        id: violationData.id,
        evidenceImageUrl: violationData.evidenceImageUrl,  // <-- PRIMARY: Use this!
        evidenceClipUrl: violationData.evidenceClipUrl,
        hasEvidence: violationData.hasEvidence,
        // Legacy fields (for reference):
        cloudinaryFrameUrl: violationData.cloudinaryFrameUrl,
        evidenceFramePath: violationData.evidenceFramePath,
      })
      
      return violationData
    },
    enabled: !!id,
    retry: 1,
  })

  const violation = data

  // Payment mutation - handles backend communication
  const paymentMutation = useMutation({
    mutationFn: async ({ paymentMethod, paymentDetails }) => {
      // Step 1: Initiate payment
      const initiateResponse = await paymentAPI.initiatePayment(id)
      const payment = initiateResponse.data.data.payment

      // Step 2: Confirm payment with method details
      const confirmResponse = await paymentAPI.confirmPayment(payment.id, {
        gatewayTransactionId: `TXN${Date.now()}`,
        gatewayOrderId: `ORD${Date.now()}`,
        paymentMethod: paymentMethod,
        gatewayResponse: { 
          status: 'success', 
          method: paymentMethod,
          details: paymentDetails 
        }
      })

      return confirmResponse.data.data
    },
    onSuccess: (data) => {
      toast.success('Payment successful!')
      queryClient.invalidateQueries(['violation', id])
      queryClient.invalidateQueries(['my-violations'])
      queryClient.invalidateQueries(['citizen-dashboard'])
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Payment failed')
      throw error
    },
  })

  // Handle payment from modal
  const handlePaymentSuccess = async (paymentMethod, paymentDetails) => {
    try {
      await paymentMutation.mutateAsync({ paymentMethod, paymentDetails })
    } catch (error) {
      throw error
    }
  }

  // PDF Download Handler
  const handleDownloadPDF = async () => {
    try {
      setIsDownloadingPDF(true)
      const pdfUrl = violationAPI.downloadPDF(id)
      
      // Create hidden link and trigger download
      const link = document.createElement('a')
      link.href = pdfUrl
      link.download = `e-challan_${violation.challanNumber || id}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      toast.success('E-Challan PDF download started')
    } catch (error) {
      toast.error('Failed to download PDF. Please try again.')
    } finally {
      setIsDownloadingPDF(false)
    }
  }

  const getStatusInfo = (status) => {
    const statuses = {
      pending_review: {
        badge: 'badge-warning',
        label: 'Pending Review',
        icon: Clock,
        color: 'text-warning-600',
        bg: 'bg-warning-50',
      },
      issued: {
        badge: 'badge-danger',
        label: 'Issued (Unpaid)',
        icon: AlertTriangle,
        color: 'text-danger-600',
        bg: 'bg-danger-50',
      },
      approved: {
        badge: 'badge-warning',
        label: 'Awaiting Payment',
        icon: Clock,
        color: 'text-warning-600',
        bg: 'bg-warning-50',
      },
      paid: {
        badge: 'badge-success',
        label: 'Paid',
        icon: CheckCircle,
        color: 'text-success-600',
        bg: 'bg-success-50',
      },
      disputed: {
        badge: 'badge-primary',
        label: 'Under Dispute',
        icon: FileText,
        color: 'text-primary-600',
        bg: 'bg-primary-50',
      },
      dismissed: {
        badge: 'badge-gray',
        label: 'Dismissed',
        icon: XCircle,
        color: 'text-gray-600',
        bg: 'bg-gray-50',
      },
      rejected: {
        badge: 'badge-gray',
        label: 'Rejected',
        icon: XCircle,
        color: 'text-gray-600',
        bg: 'bg-gray-50',
      },
      resolved: {
        badge: 'badge-success',
        label: 'Resolved',
        icon: CheckCircle,
        color: 'text-success-600',
        bg: 'bg-success-50',
      },
    }
    return statuses[status] || statuses.pending_review
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-8 h-8 animate-spin text-primary-500" />
        <span className="ml-3 text-gray-600">Loading violation details...</span>
      </div>
    )
  }

  if (error) {
    const errorMessage = error.response?.data?.message || error.message || 'Failed to load violation details'
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-12 h-12 mx-auto text-danger-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900">Error Loading Violation</h3>
        <p className="text-gray-500 mt-1">{errorMessage}</p>
        <div className="flex gap-3 justify-center mt-4">
          <button onClick={() => navigate(-1)} className="btn-secondary">
            Go Back
          </button>
          <Link to="/citizen/violations" className="btn-primary">
            View All Violations
          </Link>
        </div>
      </div>
    )
  }

  if (!violation) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-12 h-12 mx-auto text-danger-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900">Violation Not Found</h3>
        <p className="text-gray-500 mt-1">The violation you're looking for doesn't exist or you don't have access to it.</p>
        <div className="flex gap-3 justify-center mt-4">
          <button onClick={() => navigate(-1)} className="btn-secondary">
            Go Back
          </button>
          <Link to="/citizen/violations" className="btn-primary">
            View All Violations
          </Link>
        </div>
      </div>
    )
  }

  const statusInfo = getStatusInfo(violation.status)
  const StatusIcon = statusInfo.icon

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="btn-icon"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Violation Details</h1>
            <p className="text-gray-500 text-sm">
              Challan #{violation.challanNumber || 'Processing'}
            </p>
          </div>
        </div>
        <span className={statusInfo.badge}>{statusInfo.label}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Violation Card */}
          <div className="card">
            <div className={`p-4 border-b border-gray-100 ${statusInfo.bg} rounded-t-xl`}>
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-xl ${statusInfo.color} bg-white`}>
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {violation.violationType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Traffic Violation'}
                  </h2>
                  <p className="text-sm text-gray-600">Traffic Violation</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-6">
                <InfoItem
                  icon={Car}
                  label="Vehicle"
                  value={violation.detectedVehicleNumber || violation.vehicle?.registrationNumber || 'N/A'}
                  className="font-mono"
                />
                <InfoItem
                  icon={Calendar}
                  label="Date & Time"
                  value={
                    violation.violationTime 
                      ? format(new Date(violation.violationTime), 'PPpp')
                      : violation.createdAt
                      ? format(new Date(violation.createdAt), 'PPpp')
                      : 'N/A'
                  }
                />
                <InfoItem
                  icon={MapPin}
                  label="Location"
                  value={violation.location || violation.video?.location || 'Not specified'}
                />
                <InfoItem
                  icon={Camera}
                  label="Camera ID"
                  value={violation.video?.cameraId || 'N/A'}
                />
              </div>

              {/* AI Analysis */}
              {violation.aiExplanation && (
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-5 h-5 text-primary-600" />
                    <h3 className="font-medium text-gray-900">AI Analysis</h3>
                  </div>
                  <p className="text-sm text-gray-600">{violation.aiExplanation}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs text-gray-500">Confidence:</span>
                    <div className="flex-1 max-w-[200px] progress-bar">
                      <div
                        className="progress-value"
                        style={{ width: `${(violation.aiConfidenceScore || 0) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-gray-700">
                      {((violation.aiConfidenceScore || 0) * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Evidence */}
          <div className="card">
            <div className="p-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">Evidence</h3>
            </div>
            <div className="p-4">
              {/* Evidence Viewer - FIXED: Use normalization + EvidenceViewer */}
              {(() => {
                const normalized = normalizeViolation(violation);
                return (
                  <EvidenceViewer 
                    imageUrl={normalized.evidenceImageUrl}
                    videoUrl={normalized.evidenceVideoUrl}
                    className="mb-4"
                  />
                );
              })()}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Payment Card */}
          <div className="card p-6">
            <div className="text-center mb-6">
              <p className="text-sm text-gray-500 mb-1">Fine Amount</p>
              <p className="text-4xl font-bold text-gray-900">
                ₹{(violation.fineAmount || 0).toLocaleString()}
              </p>
              {violation.dueDate && (
                <p className="text-sm text-gray-500 mt-2">
                  Due by {format(new Date(violation.dueDate), 'MMM d, yyyy')}
                </p>
              )}
            </div>

            {(violation.status === 'issued' || violation.status === 'approved') && !violation.disputes?.length && (
              <div className="space-y-3">
                <button
                  onClick={() => setShowPaymentModal(true)}
                  disabled={paymentMutation.isPending}
                  className="btn-success w-full py-3"
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Pay Now - ₹{violation.fineAmount?.toLocaleString()}
                </button>
                <Link
                  to={`/citizen/violations/${id}/dispute`}
                  className="btn-outline w-full py-3 inline-flex items-center justify-center"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  File Dispute
                </Link>
                <button
                  onClick={handleDownloadPDF}
                  disabled={isDownloadingPDF}
                  className="btn-secondary w-full py-3"
                >
                  {isDownloadingPDF ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Download E-Challan PDF
                    </>
                  )}
                </button>
              </div>
            )}

            {violation.status === 'paid' && violation.payments && violation.payments.length > 0 && (
              <div className="space-y-3">
                <div className="bg-success-50 text-success-700 rounded-lg p-4 text-center">
                  <CheckCircle className="w-8 h-8 mx-auto mb-2" />
                  <p className="font-medium">Payment Completed</p>
                  {violation.payments[0].paidAt && (
                    <p className="text-sm mt-1">
                      Paid on {format(new Date(violation.payments[0].paidAt), 'MMM d, yyyy')}
                    </p>
                  )}
                  {violation.payments[0].receiptNumber && (
                    <p className="text-xs mt-2 font-mono">
                      Receipt: {violation.payments[0].receiptNumber}
                    </p>
                  )}
                </div>
                <button
                  onClick={handleDownloadPDF}
                  disabled={isDownloadingPDF}
                  className="btn-secondary w-full py-3"
                >
                  {isDownloadingPDF ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Download E-Challan PDF
                    </>
                  )}
                </button>
              </div>
            )}

            {violation.status === 'paid' && (!violation.payments || violation.payments.length === 0) && (
              <div className="space-y-3">
                <div className="bg-success-50 text-success-700 rounded-lg p-4 text-center">
                  <CheckCircle className="w-8 h-8 mx-auto mb-2" />
                  <p className="font-medium">Payment Completed</p>
                </div>
                <button
                  onClick={handleDownloadPDF}
                  disabled={isDownloadingPDF}
                  className="btn-secondary w-full py-3"
                >
                  {isDownloadingPDF ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Download E-Challan PDF
                    </>
                  )}
                </button>
              </div>
            )}

            {violation.status === 'disputed' && (
              <div className="space-y-3">
                <div className="bg-primary-50 text-primary-700 rounded-lg p-4 text-center">
                  <FileText className="w-8 h-8 mx-auto mb-2" />
                  <p className="font-medium">Dispute Under Review</p>
                  <p className="text-sm mt-1">
                    Your dispute is being reviewed by our team
                  </p>
                </div>
                <button
                  onClick={handleDownloadPDF}
                  disabled={isDownloadingPDF}
                  className="btn-secondary w-full py-3"
                >
                  {isDownloadingPDF ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Download E-Challan PDF
                    </>
                  )}
                </button>
              </div>
            )}

            {violation.status === 'pending_review' && (
              <div className="space-y-3">
                <div className="bg-warning-50 text-warning-700 rounded-lg p-4 text-center">
                  <Clock className="w-8 h-8 mx-auto mb-2" />
                  <p className="font-medium">Under Review</p>
                  <p className="text-sm mt-1">
                    This violation is being reviewed by authorities
                  </p>
                </div>
                <button
                  onClick={handleDownloadPDF}
                  disabled={isDownloadingPDF}
                  className="btn-secondary w-full py-3"
                >
                  {isDownloadingPDF ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Download E-Challan PDF
                    </>
                  )}
                </button>
              </div>
            )}

            {violation.status === 'rejected' && (
              <div className="space-y-3">
                <div className="bg-gray-50 text-gray-700 rounded-lg p-4 text-center">
                  <XCircle className="w-8 h-8 mx-auto mb-2" />
                  <p className="font-medium">Violation Rejected</p>
                  <p className="text-sm mt-1">
                    This violation has been dismissed
                  </p>
                </div>
                <button
                  onClick={handleDownloadPDF}
                  disabled={isDownloadingPDF}
                  className="btn-secondary w-full py-3"
                >
                  {isDownloadingPDF ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Download E-Challan PDF
                    </>
                  )}
                </button>
              </div>
            )}

            {violation.status === 'pending_review' && (
              <div className="bg-warning-50 text-warning-700 rounded-lg p-4 text-center">
                <Clock className="w-8 h-8 mx-auto mb-2" />
                <p className="font-medium">Under Review</p>
                <p className="text-sm mt-1">
                  This violation is being reviewed by authorities
                </p>
              </div>
            )}

            {violation.status === 'rejected' && (
              <div className="bg-gray-50 text-gray-700 rounded-lg p-4 text-center">
                <XCircle className="w-8 h-8 mx-auto mb-2" />
                <p className="font-medium">Violation Rejected</p>
                <p className="text-sm mt-1">
                  This violation has been dismissed
                </p>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="card p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Timeline</h3>
            <div className="space-y-4">
              {violation.violationTime && (
                <TimelineItem
                  title="Violation Detected"
                  date={violation.violationTime}
                  icon={AlertTriangle}
                  iconColor="text-danger-600"
                />
              )}
              {violation.challanGeneratedAt && (
                <TimelineItem
                  title="Challan Generated"
                  date={violation.challanGeneratedAt}
                  icon={FileText}
                  iconColor="text-primary-600"
                />
              )}
              {!violation.challanGeneratedAt && violation.createdAt && (
                <TimelineItem
                  title="Violation Recorded"
                  date={violation.createdAt}
                  icon={FileText}
                  iconColor="text-primary-600"
                />
              )}
              {violation.payments && violation.payments.length > 0 && violation.payments[0].paidAt && (
                <TimelineItem
                  title="Payment Received"
                  date={violation.payments[0].paidAt}
                  icon={CheckCircle}
                  iconColor="text-success-600"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        violation={violation}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  )
}

function InfoItem({ icon: Icon, label, value, className = '' }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
        <Icon className="w-4 h-4" />
        {label}
      </div>
      <p className={`font-medium text-gray-900 ${className}`}>{value}</p>
    </div>
  )
}

function TimelineItem({ title, date, icon: Icon, iconColor }) {
  if (!date) return null
  
  try {
    const formattedDate = format(new Date(date), 'MMM d, yyyy h:mm a')
    return (
      <div className="flex items-start gap-3">
        <div className={`p-1.5 rounded-full bg-gray-100 ${iconColor}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
        <div>
          <p className="font-medium text-sm text-gray-900">{title}</p>
          <p className="text-xs text-gray-500">{formattedDate}</p>
        </div>
      </div>
    )
  } catch (error) {
    console.error('Error formatting date:', error)
    return null
  }
}

export default ViolationDetail