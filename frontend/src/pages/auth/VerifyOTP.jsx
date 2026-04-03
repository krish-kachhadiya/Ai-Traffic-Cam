import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { Mail, RefreshCw, CheckCircle, AlertCircle, Loader2, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'

export default function VerifyOTP() {
  const navigate = useNavigate()
  const location = useLocation()
  const { email, name, expiryMinutes = 5 } = location.state || {}

  // Redirect if accessed without email
  useEffect(() => {
    if (!email) {
      toast.error('Please register first')
      navigate('/register')
    }
  }, [email, navigate])

  // Mask email for privacy (e.g., j***@example.com)
  const maskEmail = (email) => {
    if (!email) return ''
    const [localPart, domain] = email.split('@')
    if (localPart.length <= 2) return email
    const maskedLocal = localPart[0] + '*'.repeat(Math.min(localPart.length - 1, 3)) + localPart[localPart.length - 1]
    return `${maskedLocal}@${domain}`
  }

  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [timeLeft, setTimeLeft] = useState(expiryMinutes * 60) // 5 minutes in seconds
  const [resendCooldown, setResendCooldown] = useState(0)
  const [error, setError] = useState('')
  const inputRefs = useRef([])

  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0) return

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft])

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return

    const timer = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [resendCooldown])

  // Format time display (MM:SS)
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Handle OTP input change
  const handleOtpChange = (index, value) => {
    // Only allow digits
    if (value && !/^\d$/.test(value)) return

    const newOtp = [...otp]
    newOtp[index] = value

    setOtp(newOtp)
    setError('') // Clear error when user types

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  // Handle backspace
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        // If current box is empty, focus previous box
        inputRefs.current[index - 1]?.focus()
      } else {
        // Clear current box
        const newOtp = [...otp]
        newOtp[index] = ''
        setOtp(newOtp)
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  // Handle paste
  const handlePaste = (e) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData('text').trim()
    
    // Extract only digits
    const digits = pastedData.replace(/\D/g, '').slice(0, 6)
    
    if (digits.length === 6) {
      const newOtp = digits.split('')
      setOtp(newOtp)
      setError('')
      // Focus last input
      inputRefs.current[5]?.focus()
    }
  }

  // Verify OTP
  const handleVerify = async () => {
    const otpValue = otp.join('')

    if (otpValue.length !== 6) {
      setError('Please enter all 6 digits')
      return
    }

    setIsVerifying(true)
    setError('')

    try {
      const response = await api.post('/auth/verify-otp', {
        email,
        otp: otpValue
      })

      if (response.data.success) {
        toast.success('Email verified successfully! 🎉')
        
        // Small delay for celebration, then redirect to login
        setTimeout(() => {
          navigate('/login', {
            state: {
              message: 'Account verified! Please login to continue.',
              email
            }
          })
        }, 1500)
      }
    } catch (error) {
      console.error('OTP verification error:', error)
      
      const errorMessage = error.response?.data?.error?.message 
        || error.response?.data?.message 
        || 'Verification failed'
      
      const errorCode = error.response?.data?.error?.errorCode

      // Handle specific errors
      if (errorCode === 'INVALID_OTP') {
        setError('Invalid OTP. Please check and try again.')
        toast.error('Invalid OTP')
        // Clear OTP inputs
        setOtp(['', '', '', '', '', ''])
        inputRefs.current[0]?.focus()
      } else if (errorCode === 'OTP_EXPIRED') {
        setError('OTP has expired. Please request a new one.')
        toast.error('OTP expired')
        setTimeLeft(0)
      } else if (errorCode === 'MAX_ATTEMPTS_EXCEEDED') {
        setError('Too many failed attempts. Please request a new OTP.')
        toast.error('Too many attempts')
        setOtp(['', '', '', '', '', ''])
      } else if (errorCode === 'OTP_ALREADY_USED') {
        setError('This OTP has already been used. Please login.')
        toast.error('OTP already used')
        setTimeout(() => navigate('/login', { state: { email } }), 2000)
      } else {
        setError(errorMessage)
        toast.error(errorMessage)
      }
    } finally {
      setIsVerifying(false)
    }
  }

  // Resend OTP
  const handleResend = async () => {
    if (resendCooldown > 0) {
      toast.error(`Please wait ${resendCooldown} seconds before resending`)
      return
    }

    setIsResending(true)
    setError('')

    try {
      const response = await api.post('/auth/resend-otp', { email })

      if (response.data.success) {
        toast.success('New OTP sent to your email!')
        
        // Reset state
        setOtp(['', '', '', '', '', ''])
        setTimeLeft(expiryMinutes * 60)
        setResendCooldown(60) // 60 second cooldown
        inputRefs.current[0]?.focus()
      }
    } catch (error) {
      console.error('Resend OTP error:', error)
      
      const errorMessage = error.response?.data?.error?.message 
        || error.response?.data?.message 
        || 'Failed to resend OTP'
      
      const errorCode = error.response?.data?.error?.errorCode

      if (errorCode === 'RATE_LIMIT_EXCEEDED') {
        const waitTime = error.response?.data?.error?.details?.waitTime || 60
        setResendCooldown(waitTime)
        toast.error(`Too many requests. Please wait ${waitTime} seconds.`)
      } else {
        toast.error(errorMessage)
      }
    } finally {
      setIsResending(false)
    }
  }

  // Auto-submit when all 6 digits are entered
  useEffect(() => {
    if (otp.every(digit => digit !== '') && !isVerifying) {
      handleVerify()
    }
  }, [otp])

  if (!email) return null

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-600 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full mb-4 shadow-lg">
            <Mail className="text-blue-600" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Verify Your Email</h1>
          <p className="text-blue-200">
            We've sent a 6-digit code to
          </p>
          <p className="text-white font-semibold mt-1">{maskEmail(email)}</p>
          {name && (
            <p className="text-blue-200 text-sm mt-2">Welcome, {name}!</p>
          )}
        </div>

        {/* OTP Input Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Timer */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <Clock className={timeLeft <= 60 ? 'text-red-500' : 'text-gray-500'} size={20} />
            <span className={`font-mono text-lg font-semibold ${
              timeLeft <= 60 ? 'text-red-500' : 'text-gray-700'
            }`}>
              {formatTime(timeLeft)}
            </span>
            {timeLeft <= 60 && timeLeft > 0 && (
              <span className="text-xs text-red-500 ml-2">Expiring soon!</span>
            )}
            {timeLeft === 0 && (
              <span className="text-xs text-red-600 ml-2 font-semibold">Expired</span>
            )}
          </div>

          {/* OTP Input Boxes */}
          <div className="flex gap-2 justify-center mb-6">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={el => inputRefs.current[index] = el}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                disabled={timeLeft === 0}
                className={`w-12 h-14 text-center text-2xl font-bold border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                  error
                    ? 'border-red-500 bg-red-50'
                    : digit
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300'
                } disabled:bg-gray-100 disabled:cursor-not-allowed`}
                autoFocus={index === 0}
              />
            ))}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
              <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={18} />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Success Message (when verifying) */}
          {isVerifying && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2">
              <Loader2 className="text-blue-500 animate-spin" size={18} />
              <p className="text-sm text-blue-700">Verifying your code...</p>
            </div>
          )}

          {/* Verify Button */}
          <button
            onClick={handleVerify}
            disabled={isVerifying || otp.some(d => !d) || timeLeft === 0}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mb-4"
          >
            {isVerifying ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Verifying...
              </>
            ) : (
              <>
                <CheckCircle size={20} />
                Verify Email
              </>
            )}
          </button>

          {/* Resend OTP */}
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-2">Didn't receive the code?</p>
            <button
              onClick={handleResend}
              disabled={isResending || resendCooldown > 0 || timeLeft === 0}
              className="text-blue-600 hover:text-blue-700 font-semibold text-sm flex items-center justify-center gap-2 mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={isResending ? 'animate-spin' : ''} size={16} />
              {isResending
                ? 'Sending...'
                : resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : 'Resend OTP'}
            </button>
          </div>

          {/* Expired State */}
          {timeLeft === 0 && (
            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800 text-center">
                ⏰ Your OTP has expired. Please click "Resend OTP" to get a new code.
              </p>
            </div>
          )}
        </div>

        {/* Footer Links */}
        <div className="mt-6 text-center space-y-2">
          <Link
            to="/register"
            className="text-blue-200 hover:text-white text-sm block"
          >
            ← Back to Register
          </Link>
          <Link
            to="/login"
            className="text-blue-200 hover:text-white text-sm block"
          >
            Already verified? Login here
          </Link>
        </div>

        {/* Help Text */}
        <div className="mt-6 p-4 bg-blue-800 bg-opacity-50 rounded-lg">
          <p className="text-blue-100 text-xs text-center">
            💡 <strong>Tip:</strong> The code will arrive within 1 minute. 
            Check your spam folder if you don't see it in your inbox.
          </p>
        </div>
      </div>
    </div>
  )
}
