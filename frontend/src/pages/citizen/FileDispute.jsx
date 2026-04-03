import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { violationAPI, disputeAPI } from '../../services/api'
import { useDropzone } from 'react-dropzone'
import {
  ArrowLeft,
  FileText,
  Upload,
  X,
  Loader,
  AlertTriangle,
  CheckCircle,
  Image,
  File,
} from 'lucide-react'
import toast from 'react-hot-toast'

const DISPUTE_CATEGORIES = [
  { value: 'wrong_vehicle', label: 'Wrong Vehicle / Not My Car', description: 'The vehicle in the violation is not mine' },
  { value: 'no_violation', label: 'No Violation Occurred', description: 'I did not commit the alleged violation' },
  { value: 'emergency', label: 'Emergency Situation', description: 'Had to break rules due to emergency' },
  { value: 'technical_error', label: 'Technical/Camera Error', description: 'System error in detection' },
  { value: 'wrong_location', label: 'Wrong Location', description: 'I was not at this location' },
  { value: 'vehicle_not_owned', label: 'Vehicle Not Owned', description: 'Vehicle was stolen/sold/not in my possession' },
  { value: 'other', label: 'Other', description: 'Other reason not listed above' },
]

function FileDispute() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    category: '',
    statement: '',
    evidenceFiles: [],
  })

  // Fetch violation details
  const { data: violationData, isLoading: violationLoading } = useQuery({
    queryKey: ['violation', id],
    queryFn: async () => {
      const response = await violationAPI.getViolation(id)
      return response.data.data.violation || response.data.data
    },
    enabled: !!id,
  })

  const violation = violationData

  // Check if violation is eligible for dispute
  const canFileDispute = violation && 
    (violation.status === 'issued' || violation.status === 'approved') && 
    !violation.disputes?.length &&
    violation.status !== 'paid'

  // Submit dispute mutation
  const submitMutation = useMutation({
    mutationFn: async (data) => {
      const formDataToSend = new FormData()
      formDataToSend.append('violationId', id)
      // FIXED: Map frontend fields to backend expected fields
      formDataToSend.append('disputeReason', data.category) // Backend expects 'disputeReason'
      formDataToSend.append('detailedExplanation', data.statement) // Backend expects 'detailedExplanation'
      
      data.evidenceFiles.forEach((file) => {
        formDataToSend.append('supportingDocuments', file)
      })

      const response = await disputeAPI.fileDispute(formDataToSend)
      return response.data.data
    },
    onSuccess: () => {
      toast.success('Dispute submitted successfully!')
      navigate(`/citizen/violations/${id}`)
    },
    onError: (error) => {
      const errorMsg = error.response?.data?.message || 'Failed to submit dispute'
      const validationErrors = error.response?.data?.details
      if (validationErrors && Array.isArray(validationErrors)) {
        validationErrors.forEach(err => toast.error(`${err.field}: ${err.message}`))
      } else {
        toast.error(errorMsg)
      }
    },
  })

  // Dropzone for file uploads
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png'],
      'application/pdf': ['.pdf'],
      'video/*': ['.mp4', '.mov'],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 5,
    onDrop: (acceptedFiles) => {
      setFormData(prev => ({
        ...prev,
        evidenceFiles: [...prev.evidenceFiles, ...acceptedFiles].slice(0, 5),
      }))
    },
    onDropRejected: (rejectedFiles) => {
      rejectedFiles.forEach(({ errors }) => {
        errors.forEach(error => toast.error(error.message))
      })
    },
  })

  const removeFile = (index) => {
    setFormData(prev => ({
      ...prev,
      evidenceFiles: prev.evidenceFiles.filter((_, i) => i !== index),
    }))
  }

  const handleNext = () => {
    if (step === 1 && !formData.category) {
      toast.error('Please select a dispute category')
      return
    }
    if (step === 2 && formData.statement.length < 20) {
      toast.error('Please provide a detailed statement (minimum 20 characters)')
      return
    }
    setStep(step + 1)
  }

  const handleSubmit = () => {
    submitMutation.mutate(formData)
  }

  if (violationLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner-lg"></div>
      </div>
    )
  }

  if (!violation) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-12 h-12 mx-auto text-danger-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900">Violation not found</h3>
        <Link to="/citizen/violations" className="btn-primary mt-4">
          Go Back
        </Link>
      </div>
    )
  }

  // Check if violation can be disputed
  if (!canFileDispute) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-12 h-12 mx-auto text-warning-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900">Cannot File Dispute</h3>
        <p className="text-gray-500 mt-2">
          {violation.status === 'paid' && 'This violation has already been paid.'}
          {violation.status === 'disputed' && 'A dispute for this violation is already under review.'}
          {violation.disputes?.length > 0 && 'A dispute already exists for this violation.'}
          {!['issued', 'approved'].includes(violation.status) && violation.status !== 'paid' && violation.status !== 'disputed' &&
            `This violation cannot be disputed. Current status: ${violation.status}.`}
        </p>
        <p className="text-sm text-gray-400 mt-2">
          Only violations with status 'issued' or 'approved' can be disputed.
        </p>
        <Link to={`/citizen/violations/${id}`} className="btn-primary mt-4">
          View Violation Details
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="btn-icon">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">File a Dispute</h1>
          <p className="text-gray-500 text-sm">Challan #{violation.challanNumber}</p>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center mb-8">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
              step >= s ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'
            }`}>
              {step > s ? <CheckCircle className="w-5 h-5" /> : s}
            </div>
            {s < 3 && (
              <div className={`w-16 h-1 ${step > s ? 'bg-primary-600' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step Labels */}
      <div className="flex justify-between mb-8 text-sm">
        <span className={step >= 1 ? 'text-primary-600 font-medium' : 'text-gray-500'}>
          Category
        </span>
        <span className={step >= 2 ? 'text-primary-600 font-medium' : 'text-gray-500'}>
          Statement
        </span>
        <span className={step >= 3 ? 'text-primary-600 font-medium' : 'text-gray-500'}>
          Evidence
        </span>
      </div>

      <div className="card p-6">
        {/* Step 1: Category Selection */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Why are you disputing this violation?
            </h2>
            <div className="grid gap-3">
              {DISPUTE_CATEGORIES.map((category) => (
                <button
                  key={category.value}
                  onClick={() => setFormData({ ...formData, category: category.value })}
                  className={`p-4 rounded-lg border-2 text-left transition-colors ${
                    formData.category === category.value
                      ? 'border-primary-600 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className="font-medium text-gray-900">{category.label}</p>
                  <p className="text-sm text-gray-500 mt-1">{category.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Statement */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Describe your dispute in detail
            </h2>
            <div>
              <label className="label">Your Statement *</label>
              <textarea
                value={formData.statement}
                onChange={(e) => setFormData({ ...formData, statement: e.target.value })}
                className="input min-h-[200px]"
                placeholder="Please provide a detailed explanation of why you are disputing this violation. Include relevant facts, dates, and any other information that supports your case..."
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.statement.length}/20 characters minimum (backend requires 20-2000 chars)
              </p>
            </div>
            <div className="bg-warning-50 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-warning-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-warning-800">Important</p>
                  <p className="text-sm text-warning-700 mt-1">
                    Provide accurate information only. False statements may result in additional penalties.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Evidence Upload */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Upload supporting evidence (optional)
            </h2>
            
            {/* Dropzone */}
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="w-12 h-12 mx-auto text-gray-400 mb-3" />
              <p className="text-gray-600">
                {isDragActive
                  ? 'Drop files here...'
                  : 'Drag & drop files here, or click to select'}
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Supports: Images, PDFs, Videos (max 10MB each, up to 5 files)
              </p>
            </div>

            {/* Uploaded Files */}
            {formData.evidenceFiles.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">Uploaded Files:</p>
                {formData.evidenceFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {file.type.startsWith('image/') ? (
                        <Image className="w-5 h-5 text-gray-500" />
                      ) : (
                        <File className="w-5 h-5 text-gray-500" />
                      )}
                      <div>
                        <p className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
                          {file.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFile(index)}
                      className="btn-icon text-danger-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Summary */}
            <div className="bg-gray-50 rounded-lg p-4 mt-6">
              <h3 className="font-medium text-gray-900 mb-3">Dispute Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Category:</span>
                  <span className="font-medium">
                    {DISPUTE_CATEGORIES.find(c => c.value === formData.category)?.label}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Statement:</span>
                  <span className="font-medium">{formData.statement.length} characters</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Evidence Files:</span>
                  <span className="font-medium">{formData.evidenceFiles.length} file(s)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 mt-6 pt-6 border-t border-gray-100">
          {step > 1 && (
            <button
              onClick={() => setStep(step - 1)}
              className="btn-secondary flex-1"
            >
              Back
            </button>
          )}
          {step < 3 ? (
            <button onClick={handleNext} className="btn-primary flex-1">
              Continue
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitMutation.isPending}
              className="btn-primary flex-1"
            >
              {submitMutation.isPending ? (
                <>
                  <Loader className="w-4 h-4 animate-spin mr-2" />
                  Submitting...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Submit Dispute
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default FileDispute
