import { Link } from 'react-router-dom'
import { ShieldX, ArrowLeft, Home, LogIn } from 'lucide-react'

function Unauthorized() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        {/* 403 Illustration */}
        <div className="relative mb-8">
          <div className="text-[180px] font-bold text-gray-100 leading-none select-none">
            403
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-32 h-32 bg-danger-100 rounded-full flex items-center justify-center">
              <ShieldX className="w-16 h-16 text-danger-600" />
            </div>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Access Denied
        </h1>
        <p className="text-gray-500 mb-8">
          You don't have permission to access this page. Please contact your 
          administrator if you believe this is an error.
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

        {/* Login Option */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <p className="text-sm text-gray-500 mb-4">
            Need to log in with a different account?
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-primary-600 hover:text-primary-700 font-medium"
          >
            <LogIn className="w-4 h-4" />
            Switch Account
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Unauthorized
