import { Settings, Clock, ArrowLeft } from 'lucide-react'
import { useSystemConfig } from '../contexts/SystemConfigContext'

function MaintenanceMode() {
  const { config } = useSystemConfig()

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100 p-4">
      <div className="max-w-2xl w-full">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary-600 to-primary-700 p-8 text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-white/20 backdrop-blur-sm p-4 rounded-full">
                <Settings className="w-16 h-16 text-white animate-spin" style={{ animationDuration: '3s' }} />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">System Maintenance</h1>
            <p className="text-primary-100 text-lg">
              {config.systemName || 'AI TrafficCam'} is currently undergoing maintenance
            </p>
          </div>

          {/* Content */}
          <div className="p-8 space-y-6">
            <div className="flex items-start gap-4 p-4 bg-warning-50 border border-warning-200 rounded-lg">
              <Clock className="w-6 h-6 text-warning-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-warning-900 mb-1">Scheduled Maintenance</h3>
                <p className="text-warning-700 text-sm">
                  We're performing scheduled maintenance to improve our services. The system will be back online shortly.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900">What's happening?</h3>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-primary-600 font-bold">•</span>
                  <span>System upgrades and improvements</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary-600 font-bold">•</span>
                  <span>Performance optimizations</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary-600 font-bold">•</span>
                  <span>Security enhancements</span>
                </li>
              </ul>
            </div>

            <div className="border-t pt-6">
              <p className="text-gray-600 text-sm text-center mb-4">
                We apologize for any inconvenience. Please check back soon.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="w-full btn-primary"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Try Again
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-8 py-4 border-t">
            <p className="text-gray-500 text-sm text-center">
              For urgent matters, please contact your system administrator
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MaintenanceMode
