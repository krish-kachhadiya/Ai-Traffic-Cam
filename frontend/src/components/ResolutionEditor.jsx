import { useState, useEffect } from 'react'
import { Info, AlertCircle, CheckCircle2 } from 'lucide-react'

const RESOLUTION_TEMPLATES = {
  accept: [
    'Insufficient visual clarity. Benefit of doubt given to citizen.',
    'Vehicle number mismatch confirmed. Violation withdrawn.',
    'Camera angle obstruction caused incorrect detection.',
    'Evidence does not conclusively prove violation.',
  ],
  reject: [
    'Evidence clearly supports original violation.',
    'Speed threshold exceeded as per system logs.',
    'Dispute claim unsupported by submitted evidence.',
    'Violation verified manually by reviewing footage.',
  ],
}

const MIN_CHARACTERS = 15

function ResolutionEditor({ value, onChange, disputeId, pendingAction = null }) {
  const [charCount, setCharCount] = useState(value?.length || 0)
  const [validationError, setValidationError] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState('')

  // Load draft from localStorage
  useEffect(() => {
    if (disputeId && !value) {
      const draftKey = `dispute_draft_${disputeId}`
      const savedDraft = localStorage.getItem(draftKey)
      if (savedDraft) {
        onChange(savedDraft)
        setCharCount(savedDraft.length)
      }
    }
  }, [disputeId, value, onChange])

  // Auto-save draft
  useEffect(() => {
    if (value && disputeId) {
      const draftKey = `dispute_draft_${disputeId}`
      const timeoutId = setTimeout(() => {
        localStorage.setItem(draftKey, value)
      }, 1000) // Debounce 1 second

      return () => clearTimeout(timeoutId)
    }
  }, [value, disputeId])

  // Validate on change
  useEffect(() => {
    if (value.length > 0 && value.length < MIN_CHARACTERS) {
      setValidationError(`Minimum ${MIN_CHARACTERS} characters required`)
    } else {
      setValidationError('')
    }
    setCharCount(value.length)
  }, [value])

  const handleTemplateSelect = (e) => {
    const templateValue = e.target.value
    setSelectedTemplate(templateValue)
    if (templateValue) {
      onChange(templateValue)
    }
  }

  const handleChange = (e) => {
    onChange(e.target.value)
    setSelectedTemplate('') // Clear template selection when manually editing
  }

  const isValid = value.length >= MIN_CHARACTERS

  // Clear draft when component unmounts or dispute changes
  useEffect(() => {
    return () => {
      if (disputeId) {
        const draftKey = `dispute_draft_${disputeId}`
        // Only clear if there's a pending submission (handled by parent)
      }
    }
  }, [disputeId])

  return (
    <div className="space-y-4">
      {/* Template Selector */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Quick Resolution Templates
        </label>
        <select
          value={selectedTemplate}
          onChange={handleTemplateSelect}
          className="w-full px-4 py-3 text-base rounded-xl border-2 border-gray-200 bg-gray-50 focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all duration-200"
        >
          <option value="">-- Select a template to auto-fill --</option>
          <optgroup label="✅ Accept Templates">
            {RESOLUTION_TEMPLATES.accept.map((template, index) => (
              <option key={`accept-${index}`} value={template}>
                {template}
              </option>
            ))}
          </optgroup>
          <optgroup label="❌ Reject Templates">
            {RESOLUTION_TEMPLATES.reject.map((template, index) => (
              <option key={`reject-${index}`} value={template}>
                {template}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {/* Resolution Notes Textarea */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-gray-700">
            Resolution Notes *
          </label>
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-medium ${
                charCount < MIN_CHARACTERS
                  ? 'text-danger-600'
                  : 'text-success-600'
              }`}
            >
              {charCount} / {MIN_CHARACTERS} min
            </span>
            <div className="relative group">
              <Info className="w-4 h-4 text-gray-400 cursor-help" />
              <div className="absolute right-0 bottom-full mb-2 w-64 p-3 bg-gray-900 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                <div className="font-semibold mb-1">⚠️ Permanent Record</div>
                Resolution notes are permanently recorded in audit logs and visible to citizens.
              </div>
            </div>
          </div>
        </div>

        <textarea
          value={value}
          onChange={handleChange}
          placeholder="Provide a clear justification for your decision. This note will be recorded in audit logs and visible to the citizen."
          className={`w-full px-4 py-3 text-base leading-relaxed rounded-xl border-2 bg-gray-50 focus:bg-white transition-all duration-200 min-h-[200px] resize-y placeholder:text-gray-400 ${
            validationError 
              ? 'border-danger-300 focus:border-danger-500 focus:ring-2 focus:ring-danger-200' 
              : isValid 
              ? 'border-success-300 focus:border-success-500 focus:ring-2 focus:ring-success-200' 
              : 'border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200'
          }`}
          required
        />

        {/* Validation Error */}
        {validationError && (
          <div className="flex items-center gap-2 mt-3 px-3 py-2 bg-danger-50 border border-danger-200 rounded-lg text-sm text-danger-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">{validationError}</span>
          </div>
        )}

        {/* Success Indicator */}
        {isValid && !validationError && (
          <div className="flex items-center gap-2 mt-3 px-3 py-2 bg-success-50 border border-success-200 rounded-lg text-sm text-success-700">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">Resolution note is valid</span>
          </div>
        )}
      </div>

      {/* Tone Indicator */}
      {pendingAction && isValid && (
        <div
          className={`p-5 rounded-xl border-2 shadow-sm ${
            pendingAction === 'accept'
              ? 'bg-gradient-to-br from-success-50 to-emerald-50 border-success-300'
              : 'bg-gradient-to-br from-danger-50 to-red-50 border-danger-300'
          }`}
        >
          <div className="flex items-start gap-3">
            {pendingAction === 'accept' ? (
              <CheckCircle2 className="w-6 h-6 text-success-600 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-6 h-6 text-danger-600 flex-shrink-0 mt-0.5" />
            )}
            <div>
              <p
                className={`font-semibold text-base ${
                  pendingAction === 'accept' ? 'text-success-900' : 'text-danger-900'
                }`}
              >
                {pendingAction === 'accept' ? '✓ Accept Action' : '✗ Reject Action'}
              </p>
              <p
                className={`text-sm mt-1.5 leading-relaxed ${
                  pendingAction === 'accept' ? 'text-success-700' : 'text-danger-700'
                }`}
              >
                {pendingAction === 'accept'
                  ? 'This action will waive the fine and close the violation with approved status.'
                  : 'This action will uphold the fine and approve the violation for enforcement.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ResolutionEditor
