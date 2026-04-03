import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminAPI } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import { Save, Loader, Zap, DollarSign, Shield, Mail, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'

function SystemConfig() {
  const { user, isLoading: authLoading } = useAuth()
  const queryClient = useQueryClient()
  const [config, setConfig] = useState({
    'ai.enable_detection': true,
    'ai.confidence_threshold': 0.75,
    'payment.late_fee_percentage': 10,
    'security.max_login_attempts': 5,
    'email.smtp_host': 'smtp.gmail.com',
    'email.smtp_port': 587,
    'email.smtp_user': '',
    'email.smtp_password': '',
    'email.from_email': 'noreply@ai-trafficcam.com'
  })
  const [hasChanges, setHasChanges] = useState(false)
  const [initialConfig, setInitialConfig] = useState({})

  const { data: configData, isLoading } = useQuery({
    queryKey: ['systemConfig'],
    queryFn: async () => {
      const response = await adminAPI.getSystemConfig()
      return response.data.data.settings
    },
    enabled: !authLoading && user && user.role === 'admin',
  })

  useEffect(() => {
    if (configData) {
      const filteredConfig = {
        'ai.enable_detection': configData['ai.enable_detection'] ?? true,
        'ai.confidence_threshold': configData['ai.confidence_threshold'] ?? 0.75,
        'payment.late_fee_percentage': configData['payment.late_fee_percentage'] ?? 10,
        'security.max_login_attempts': configData['security.max_login_attempts'] ?? 5,
        'email.smtp_host': configData['email.smtp_host'] ?? 'smtp.gmail.com',
        'email.smtp_port': configData['email.smtp_port'] ?? 587,
        'email.smtp_user': configData['email.smtp_user'] ?? '',
        'email.smtp_password': configData['email.smtp_password'] ?? '',
        'email.from_email': configData['email.from_email'] ?? 'noreply@ai-trafficcam.com'
      }
      setConfig(filteredConfig)
      setInitialConfig(filteredConfig)
      setHasChanges(false)
    }
  }, [configData])

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      const response = await adminAPI.updateSystemConfig(data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['systemConfig'])
      setHasChanges(false)
      setInitialConfig(config)
      toast.success('Settings applied successfully')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to save configuration')
    },
  })

  const handleSave = () => {
    saveMutation.mutate(config)
  }

  const handleChange = (key, value) => {
    setConfig((prev) => {
      const updated = { ...prev, [key]: value }
      setHasChanges(JSON.stringify(updated) !== JSON.stringify(initialConfig))
      return updated
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3 text-gray-600">
          <Loader className="w-6 h-6 animate-spin" />
          <span>Loading system configuration...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">System Configuration</h1>
          <p className="text-sm text-gray-600 mt-1">Production-enforced settings only • Changes apply immediately</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saveMutation.isPending || !hasChanges}
          className={`px-5 py-2.5 rounded-lg font-medium transition-all flex items-center gap-2 ${
            hasChanges && !saveMutation.isPending
              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          {saveMutation.isPending ? (
            <>
              <Loader className="w-4 h-4 animate-spin" />
              Applying...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Changes
            </>
          )}
        </button>
      </div>

      {/* Configuration Sections */}
      <div className="space-y-5">
        {/* AI Detection */}
        <section className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
          <div className="flex items-start gap-4 mb-5">
            <div className="w-11 h-11 rounded-lg bg-purple-50 flex items-center justify-center flex-shrink-0">
              <Zap className="w-5 h-5 text-purple-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-semibold text-gray-900">AI Detection</h2>
                <span className="px-2 py-0.5 bg-green-50 text-green-700 text-xs font-medium rounded border border-green-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Enforced
                </span>
              </div>
              <p className="text-sm text-gray-600 mt-0.5">Controls violation detection pipeline behavior</p>
            </div>
          </div>

          <div className="space-y-4 pl-15">
            <div className="flex items-center justify-between py-3 border-b border-gray-100">
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-900">Enable AI Detection</label>
                <p className="text-xs text-gray-500 mt-0.5">Master switch for automated violation detection</p>
              </div>
              <button
                type="button"
                onClick={() => handleChange('ai.enable_detection', !config['ai.enable_detection'])}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                  config['ai.enable_detection'] ? 'bg-blue-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    config['ai.enable_detection'] ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="py-3">
              <label className="text-sm font-medium text-gray-900 block mb-2">
                Detection Confidence Threshold
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="0.5"
                  max="0.95"
                  step="0.05"
                  value={config['ai.confidence_threshold']}
                  onChange={(e) => handleChange('ai.confidence_threshold', parseFloat(e.target.value))}
                  className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-sm font-mono font-medium text-gray-900 bg-gray-100 px-3 py-1.5 rounded-md min-w-[60px] text-center">
                  {config['ai.confidence_threshold'].toFixed(2)}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-2">Minimum confidence score (0.50 - 0.95) for violation acceptance</p>
            </div>
          </div>
        </section>

        {/* Payment Configuration */}
        <section className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
          <div className="flex items-start gap-4 mb-5">
            <div className="w-11 h-11 rounded-lg bg-green-50 flex items-center justify-center flex-shrink-0">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-semibold text-gray-900">Payment</h2>
                <span className="px-2 py-0.5 bg-green-50 text-green-700 text-xs font-medium rounded border border-green-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Enforced
                </span>
              </div>
              <p className="text-sm text-gray-600 mt-0.5">Fine calculation parameters</p>
            </div>
          </div>

          <div className="pl-15">
            <div className="py-3">
              <label className="text-sm font-medium text-gray-900 block mb-2">
                Late Fee Percentage (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={config['payment.late_fee_percentage']}
                onChange={(e) => handleChange('payment.late_fee_percentage', parseFloat(e.target.value) || 0)}
                className="w-full max-w-xs px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-2">Additional charge applied to overdue violation fines</p>
            </div>
          </div>
        </section>

        {/* Security */}
        <section className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
          <div className="flex items-start gap-4 mb-5">
            <div className="w-11 h-11 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-red-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-semibold text-gray-900">Security</h2>
                <span className="px-2 py-0.5 bg-green-50 text-green-700 text-xs font-medium rounded border border-green-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Enforced
                </span>
              </div>
              <p className="text-sm text-gray-600 mt-0.5">Authentication & access control</p>
            </div>
          </div>

          <div className="pl-15">
            <div className="py-3">
              <label className="text-sm font-medium text-gray-900 block mb-2">
                Maximum Login Attempts
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={config['security.max_login_attempts']}
                onChange={(e) => handleChange('security.max_login_attempts', parseInt(e.target.value) || 1)}
                className="w-full max-w-xs px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-2">Failed attempts before account lockout (1-10)</p>
            </div>
          </div>
        </section>

        {/* Email / SMTP */}
        <section className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
          <div className="flex items-start gap-4 mb-5">
            <div className="w-11 h-11 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-semibold text-gray-900">Email Service</h2>
                <span className="px-2 py-0.5 bg-green-50 text-green-700 text-xs font-medium rounded border border-green-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Enforced
                </span>
              </div>
              <p className="text-sm text-gray-600 mt-0.5">SMTP configuration for system notifications</p>
            </div>
          </div>

          <div className="pl-15 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-900 block mb-2">SMTP Host</label>
              <input
                type="text"
                value={config['email.smtp_host']}
                onChange={(e) => handleChange('email.smtp_host', e.target.value)}
                placeholder="smtp.gmail.com"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-900 block mb-2">SMTP Port</label>
              <input
                type="number"
                value={config['email.smtp_port']}
                onChange={(e) => handleChange('email.smtp_port', parseInt(e.target.value) || 587)}
                placeholder="587"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-900 block mb-2">SMTP Username</label>
              <input
                type="text"
                value={config['email.smtp_user']}
                onChange={(e) => handleChange('email.smtp_user', e.target.value)}
                placeholder="your-email@gmail.com"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-900 block mb-2">SMTP Password</label>
              <input
                type="password"
                value={config['email.smtp_password']}
                onChange={(e) => handleChange('email.smtp_password', e.target.value)}
                placeholder="App password or token"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-sm font-medium text-gray-900 block mb-2">From Email Address</label>
              <input
                type="email"
                value={config['email.from_email']}
                onChange={(e) => handleChange('email.from_email', e.target.value)}
                placeholder="noreply@ai-trafficcam.com"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Footer Note */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-xs text-gray-600 leading-relaxed">
          <strong>Production Notice:</strong> All settings displayed are actively enforced by backend services. 
          Changes to AI thresholds affect violation detection immediately. Payment calculations update in real-time. 
          Security rules apply to all authentication attempts. Email configuration changes take effect on next send.
        </p>
      </div>
    </div>
  )
}

export default SystemConfig
