import { Outlet, Link } from 'react-router-dom'
import { Car } from 'lucide-react'

function AuthLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900 flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl transform -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent-500 rounded-full blur-3xl transform translate-x-1/2 translate-y-1/2" />
        </div>

        <div className="relative z-10 flex flex-col justify-center px-12 text-white">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center">
              <Car className="w-7 h-7 text-white" />
            </div>
            <span className="text-2xl font-bold">AI TrafficCam</span>
          </div>

          <h1 className="text-4xl font-bold mb-4 text-balance">
            Intelligent Traffic Violation Detection Platform
          </h1>
          
          <p className="text-lg text-primary-200 mb-8">
            AI-powered traffic monitoring and e-Challan management system. 
            Making roads safer with computer vision technology.
          </p>

          {/* Features */}
          <div className="space-y-4">
            <FeatureItem
              title="AI-Powered Detection"
              description="Advanced computer vision for accurate violation detection"
            />
            <FeatureItem
              title="Instant e-Challans"
              description="Automated challan generation with evidence"
            />
            <FeatureItem
              title="Easy Dispute Resolution"
              description="AI-assisted dispute analysis for fair outcomes"
            />
            <FeatureItem
              title="Secure Payments"
              description="Multiple payment options with instant receipts"
            />
          </div>
        </div>
      </div>

      {/* Right Panel - Auth Forms */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur flex items-center justify-center">
              <Car className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-white">AI TrafficCam</span>
          </div>

          {/* Auth Card */}
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <Outlet />
          </div>

          {/* Footer */}
          <div className="mt-6 text-center text-sm text-primary-200">
            <p>© 2026 AI TrafficCam. All rights reserved.</p>
            <div className="mt-2 space-x-4">
              <Link to="/privacy-policy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms-of-service" className="hover:text-white transition-colors">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function FeatureItem({ title, description }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-6 h-6 rounded-full bg-accent-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
        <div className="w-2 h-2 rounded-full bg-accent-400" />
      </div>
      <div>
        <h3 className="font-medium text-white">{title}</h3>
        <p className="text-sm text-primary-300">{description}</p>
      </div>
    </div>
  )
}

export default AuthLayout
