import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminAPI } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import {
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  DollarSign,
  Car,
  Bike,
  Truck,
  Loader,
  ChevronDown,
  ChevronUp,
  Info,
  FileText,
} from 'lucide-react'
import toast from 'react-hot-toast'

const VIOLATION_ICONS = {
  signal_jumping: '🚦',
  no_helmet: '⛑️',
  overspeeding: '💨',
  wrong_way: '↩️',
  triple_riding: '👥',
  no_seatbelt: '🪢',
  using_phone: '📱',
  illegal_parking: '🅿️',
  no_license: '📄',
  drunk_driving: '🍺',
  lane_violation: '↔️',
}

function ViolationRules() {
  const { user, isLoading: authLoading } = useAuth()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingRule, setEditingRule] = useState(null)
  const [expandedRule, setExpandedRule] = useState(null)
  const [formData, setFormData] = useState({
    violationType: '',
    displayName: '',
    description: '',
    baseFine: 500,
    twoWheelerFine: 500,
    fourWheelerFine: 1000,
    commercialFine: 2000,
    repeatOffenderMultiplier: 1.5,
    maxFine: 10000,
    points: 2,
    isActive: true,
    aiDetectable: true,
    requiresEvidence: true,
    minConfidenceThreshold: 75.0,
  })

  // Fetch violation rules - only if user is admin
  const { data: rules, isLoading, error, refetch } = useQuery({
    queryKey: ['violation-rules'],
    queryFn: async () => {
      const response = await adminAPI.getViolationRules()
      return response.data.data.rules // Extract rules array from {rules: [...]}
    },
    enabled: !authLoading && user && user.role === 'admin', // Only run query if user is authenticated admin
  })

  // Save rule mutation
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (editingRule) {
        const response = await adminAPI.updateViolationRule(editingRule.id, data)
        return response.data.data
      } else {
        const response = await adminAPI.createViolationRule(data)
        return response.data.data
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['violation-rules'])
      setShowModal(false)
      resetForm()
      toast.success(editingRule ? 'Rule updated successfully!' : 'Rule created successfully!')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to save rule')
    },
  })

  // Delete rule mutation
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const response = await adminAPI.deleteViolationRule(id)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['violation-rules'])
      toast.success('Rule deleted successfully!')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to delete rule')
    },
  })

  // Toggle rule status mutation
  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }) => {
      const response = await adminAPI.updateViolationRule(id, { isActive })
      return response.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['violation-rules'])
      toast.success('Rule status updated!')
    },
  })

  const resetForm = () => {
    setFormData({
      violationType: '',
      displayName: '',
      description: '',
      baseFine: 500,
      twoWheelerFine: 500,
      fourWheelerFine: 1000,
      commercialFine: 2000,
      repeatOffenderMultiplier: 1.5,
      maxFine: 10000,
      points: 2,
      isActive: true,
      aiDetectable: true,
      requiresEvidence: true,
      minConfidenceThreshold: 75.0,
    })
    setEditingRule(null)
  }

  const openEditModal = (rule) => {
    setEditingRule(rule)
    setFormData({
      violationType: rule.violationType,
      displayName: rule.displayName,
      description: rule.description || '',
      baseFine: rule.baseFine,
      twoWheelerFine: rule.twoWheelerFine || rule.baseFine,
      fourWheelerFine: rule.fourWheelerFine || rule.baseFine * 2,
      commercialFine: rule.commercialFine || rule.baseFine * 4,
      repeatOffenderMultiplier: rule.repeatOffenderMultiplier || 1.5,
      maxFine: rule.maxFine || 10000,
      points: rule.points || 2,
      isActive: rule.isActive,
      aiDetectable: rule.aiDetectable !== false,
      requiresEvidence: rule.requiresEvidence !== false,
      minConfidenceThreshold: rule.minConfidenceThreshold || 75.0,
    })
    setShowModal(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    saveMutation.mutate(formData)
  }

  const handleDelete = (rule) => {
    if (confirm(`Are you sure you want to delete the "${rule.displayName}" rule?`)) {
      deleteMutation.mutate(rule.id)
    }
  }

  // Ensure displayRules is always a safe array
  const displayRules = Array.isArray(rules) ? rules : (rules?.data && Array.isArray(rules.data) ? rules.data : [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Violation Rules</h1>
          <p className="text-gray-500">Configure violation types, fines, and penalties</p>
        </div>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Add Rule
        </button>
      </div>

      {/* Info Banner */}
      <div className="bg-primary-50 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-primary-800">
            <strong>Fine Calculation:</strong> Fines are calculated based on vehicle type. 
            Repeat offenders are charged with a multiplier. Maximum fine caps the total amount.
          </p>
        </div>
      </div>

      {/* Rules List */}
      <div className="space-y-4">
        {error ? (
          <div className="card p-12 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto text-danger-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">Failed to load violation rules</h3>
            <p className="text-gray-500 mt-1">
              {error.response?.data?.message || 'Unable to fetch rules. Please try again.'}
            </p>
            <button onClick={() => refetch()} className="btn-primary mt-4">
              Try Again
            </button>
          </div>
        ) : isLoading ? (
          <div className="card p-12 text-center">
            <div className="spinner-lg mx-auto"></div>
          </div>
        ) : displayRules.length === 0 ? (
          <div className="card p-12 text-center">
            <FileText className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No violation rules found</h3>
            <p className="text-gray-500 mt-1">Create your first violation rule to get started.</p>
            <button onClick={() => setShowModal(true)} className="btn-primary mt-4">
              <Plus className="w-4 h-4 mr-2" />
              Add Rule
            </button>
          </div>
        ) : (
          displayRules.map((rule) => (
            <div key={rule.id} className="card overflow-hidden">
              {/* Rule Header */}
              <div
                className={`p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 ${
                  !rule.isActive ? 'opacity-50' : ''
                }`}
                onClick={() => setExpandedRule(expandedRule === rule.id ? null : rule.id)}
              >
                <div className="flex items-center gap-4">
                  <div className="text-3xl">
                    {VIOLATION_ICONS[rule.violationType] || '⚠️'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900">{rule.displayName}</h3>
                      {!rule.isActive && (
                        <span className="badge badge-gray">Inactive</span>
                      )}
                      {rule.aiDetectable && (
                        <span className="badge bg-purple-100 text-purple-700">AI Detectable</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">{rule.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">₹{rule.baseFine?.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">Base Fine</p>
                  </div>
                  {expandedRule === rule.id ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </div>
              </div>

              {/* Expanded Details */}
              {expandedRule === rule.id && (
                <div className="px-4 pb-4 pt-0 border-t border-gray-100">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
                    {/* Vehicle-wise Fines */}
                    <div className="space-y-3">
                      <h4 className="font-medium text-gray-900 flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-success-600" />
                        Vehicle-wise Fines
                      </h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="flex items-center gap-2 text-sm">
                            <Bike className="w-4 h-4 text-gray-500" />
                            Two-Wheeler
                          </span>
                          <span className="font-medium">₹{rule.twoWheelerFine?.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="flex items-center gap-2 text-sm">
                            <Car className="w-4 h-4 text-gray-500" />
                            Four-Wheeler
                          </span>
                          <span className="font-medium">₹{rule.fourWheelerFine?.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="flex items-center gap-2 text-sm">
                            <Truck className="w-4 h-4 text-gray-500" />
                            Commercial
                          </span>
                          <span className="font-medium">₹{rule.commercialFine?.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Penalty Details */}
                    <div className="space-y-3">
                      <h4 className="font-medium text-gray-900 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-warning-600" />
                        Penalty Details
                      </h4>
                      <div className="space-y-2">
                        <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm">Repeat Offender Multiplier</span>
                          <span className="font-medium">{rule.repeatOffenderMultiplier}x</span>
                        </div>
                        <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm">Maximum Fine</span>
                          <span className="font-medium">₹{rule.maxFine?.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm">Penalty Points</span>
                          <span className="font-medium">{rule.points} points</span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="space-y-3">
                      <h4 className="font-medium text-gray-900">Actions</h4>
                      <div className="space-y-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); openEditModal(rule); }}
                          className="btn-secondary w-full justify-center"
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Rule
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleMutation.mutate({ id: rule.id, isActive: !rule.isActive })
                          }}
                          className={`w-full justify-center ${rule.isActive ? 'btn-secondary' : 'btn-primary'}`}
                        >
                          {rule.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(rule); }}
                          className="btn-secondary w-full justify-center text-danger-600 hover:bg-danger-50"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Rule
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingRule ? 'Edit Violation Rule' : 'Add New Violation Rule'}
              </h2>
              <button onClick={() => { setShowModal(false); resetForm(); }} className="btn-icon">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Basic Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Violation Type *</label>
                    <input
                      type="text"
                      value={formData.violationType}
                      onChange={(e) => setFormData({ ...formData, violationType: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                      className="input"
                      placeholder="e.g., signal_jumping"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Display Name *</label>
                    <input
                      type="text"
                      value={formData.displayName}
                      onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                      className="input"
                      placeholder="e.g., Signal Jumping"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="label">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="input"
                    rows={2}
                    placeholder="Brief description of the violation..."
                  />
                </div>
              </div>

              {/* Fine Configuration */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Fine Configuration</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Base Fine (₹) *</label>
                    <input
                      type="number"
                      value={formData.baseFine}
                      onChange={(e) => setFormData({ ...formData, baseFine: parseInt(e.target.value) })}
                      className="input"
                      min={0}
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Two-Wheeler Fine (₹)</label>
                    <input
                      type="number"
                      value={formData.twoWheelerFine}
                      onChange={(e) => setFormData({ ...formData, twoWheelerFine: parseInt(e.target.value) })}
                      className="input"
                      min={0}
                    />
                  </div>
                  <div>
                    <label className="label">Four-Wheeler Fine (₹)</label>
                    <input
                      type="number"
                      value={formData.fourWheelerFine}
                      onChange={(e) => setFormData({ ...formData, fourWheelerFine: parseInt(e.target.value) })}
                      className="input"
                      min={0}
                    />
                  </div>
                  <div>
                    <label className="label">Commercial Vehicle Fine (₹)</label>
                    <input
                      type="number"
                      value={formData.commercialFine}
                      onChange={(e) => setFormData({ ...formData, commercialFine: parseInt(e.target.value) })}
                      className="input"
                      min={0}
                    />
                  </div>
                </div>
              </div>

              {/* Penalty Configuration */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Penalty Configuration</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="label">Repeat Multiplier</label>
                    <input
                      type="number"
                      value={formData.repeatOffenderMultiplier}
                      onChange={(e) => setFormData({ ...formData, repeatOffenderMultiplier: parseFloat(e.target.value) })}
                      className="input"
                      min={1}
                      step={0.1}
                    />
                  </div>
                  <div>
                    <label className="label">Maximum Fine (₹)</label>
                    <input
                      type="number"
                      value={formData.maxFine}
                      onChange={(e) => setFormData({ ...formData, maxFine: parseInt(e.target.value) })}
                      className="input"
                      min={0}
                    />
                  </div>
                  <div>
                    <label className="label">Penalty Points</label>
                    <input
                      type="number"
                      value={formData.points}
                      onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) })}
                      className="input"
                      min={0}
                      max={10}
                    />
                  </div>
                </div>
              </div>

              {/* Options & AI Configuration */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Options & AI Configuration</h3>
                <div className="grid grid-cols-3 gap-4">
                  <label className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-4 h-4 text-primary-600 rounded"
                    />
                    <span className="text-sm">Active</span>
                  </label>
                  <label className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.aiDetectable}
                      onChange={(e) => setFormData({ ...formData, aiDetectable: e.target.checked })}
                      className="w-4 h-4 text-primary-600 rounded"
                    />
                    <span className="text-sm">AI Detectable</span>
                  </label>
                  <label className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.requiresEvidence}
                      onChange={(e) => setFormData({ ...formData, requiresEvidence: e.target.checked })}
                      className="w-4 h-4 text-primary-600 rounded"
                    />
                    <span className="text-sm">Requires Evidence</span>
                  </label>
                </div>
                
                {/* AI Confidence Threshold */}
                {formData.aiDetectable && (
                  <div>
                    <label className="label">
                      AI Confidence Threshold (%) *
                      <span className="text-xs text-gray-500 ml-1">
                        Minimum confidence required for AI to flag this violation
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={formData.minConfidenceThreshold || 75}
                        onChange={(e) => setFormData({ ...formData, minConfidenceThreshold: parseFloat(e.target.value) })}
                        className="input"
                        min={50}
                        max={100}
                        step={0.1}
                        placeholder="75.0"
                        required={formData.aiDetectable}
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">%</div>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">
                      Higher values = more strict detection. Range: 50-100%
                    </p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm(); }}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="btn-primary flex-1"
                >
                  {saveMutation.isPending ? (
                    <Loader className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      {editingRule ? 'Update Rule' : 'Create Rule'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default ViolationRules
