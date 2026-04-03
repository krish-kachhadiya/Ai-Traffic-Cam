import { AlertTriangle, CheckCircle2, X } from 'lucide-react'

function ConfirmationModal({ isOpen, onClose, onConfirm, action, disputeData, isLoading }) {
  if (!isOpen) return null

  const isAccept = action === 'accept'

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 transform transition-all">
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            disabled={isLoading}
          >
            <X className="w-5 h-5" />
          </button>

          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center ${
                isAccept
                  ? 'bg-success-100'
                  : 'bg-danger-100'
              }`}
            >
              {isAccept ? (
                <CheckCircle2 className="w-10 h-10 text-success-600" />
              ) : (
                <AlertTriangle className="w-10 h-10 text-danger-600" />
              )}
            </div>
          </div>

          {/* Title */}
          <h3 className="text-2xl font-bold text-center text-gray-900 mb-2">
            {isAccept ? 'Accept Dispute?' : 'Reject Dispute?'}
          </h3>

          {/* Description */}
          <p className="text-center text-gray-600 mb-6">
            {isAccept
              ? 'This will waive the fine, approve the dispute, and close the violation.'
              : 'This will reject the dispute, uphold the fine, and approve the violation for enforcement.'}
          </p>

          {/* Dispute Details Summary */}
          {disputeData && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Challan:</span>
                <span className="font-medium text-gray-900">
                  {disputeData.violation?.challanNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Vehicle:</span>
                <span className="font-medium font-mono text-gray-900">
                  {disputeData.violation?.vehicleNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Fine Amount:</span>
                <span className="font-medium text-gray-900">
                  ₹{disputeData.violation?.fineAmount?.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* Warning */}
          <div
            className={`p-4 rounded-lg border mb-6 ${
              isAccept
                ? 'bg-success-50 border-success-200'
                : 'bg-danger-50 border-danger-200'
            }`}
          >
            <p
              className={`text-sm font-medium ${
                isAccept ? 'text-success-900' : 'text-danger-900'
              }`}
            >
              ⚠️ This action is permanent and will be recorded in audit logs.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 btn-secondary"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={isLoading}
              className={`flex-1 ${
                isAccept ? 'btn-success' : 'btn-danger'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="spinner-sm"></div>
                  Processing...
                </span>
              ) : (
                `Confirm ${isAccept ? 'Accept' : 'Reject'}`
              )}
            </button>
          </div>

          {/* Footer Note */}
          <p className="text-xs text-gray-500 text-center mt-4">
            The citizen will be notified of your decision via email and SMS.
          </p>
        </div>
      </div>
    </div>
  )
}

export default ConfirmationModal
