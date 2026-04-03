import { Link } from 'react-router-dom'
import { Home, ArrowLeft, Search } from 'lucide-react'

function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        {/* 404 Illustration */}
        <div className="relative mb-8">
          <div className="text-[180px] font-bold text-gray-100 leading-none select-none">
            404
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-32 h-32 bg-primary-100 rounded-full flex items-center justify-center">
              <Search className="w-16 h-16 text-primary-600" />
            </div>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Page Not Found
        </h1>
        <p className="text-gray-500 mb-8">
          Oops! The page you're looking for doesn't exist or has been moved.
          Let's get you back on track.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => window.history.back()}
            className="btn-secondary inline-flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </button>
          <Link to="/" className="btn-primary inline-flex items-center justify-center">
            <Home className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </div>

        {/* Helpful Links */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <p className="text-sm text-gray-500 mb-4">Or try these helpful links:</p>
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            <Link to="/citizen/dashboard" className="text-primary-600 hover:text-primary-700">
              Dashboard
            </Link>
            <Link to="/citizen/violations" className="text-primary-600 hover:text-primary-700">
              My Violations
            </Link>
            <Link to="/citizen/vehicles" className="text-primary-600 hover:text-primary-700">
              My Vehicles
            </Link>
            <Link to="/citizen/profile" className="text-primary-600 hover:text-primary-700">
              Profile
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NotFound
