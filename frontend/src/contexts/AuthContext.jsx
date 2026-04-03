import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../services/api'

const AuthContext = createContext(null)

// Helper to format user object with computed name
function formatUser(userData) {
  if (!userData) return null
  
  // Critical: Validate that essential fields exist
  if (!userData.id || !userData.role) {
    console.error('❌ CRITICAL: User data missing required fields!', userData)
    console.error('   userData.id:', userData.id)
    console.error('   userData.role:', userData.role)
    throw new Error('User data must include id and role')
  }
  
  // Safety: Ensure firstName and lastName are strings
  const firstName = (userData.firstName || '').toString().trim()
  const lastName = (userData.lastName || '').toString().trim()
  const email = userData.email || ''
  
  const formatted = {
    ...userData,
    // Compute full name from firstName and lastName
    name: `${firstName} ${lastName}`.trim() || email || 'User'
  }
  
  console.log('✅ formatUser output:', {
    id: formatted.id,
    role: formatted.role,
    name: formatted.name,
    email: formatted.email
  })
  
  return formatted
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  // Check for existing session on mount
  useEffect(() => {
    const initAuth = async () => {
      const accessToken = localStorage.getItem('accessToken')
      
      if (accessToken) {
        try {
          // Verify token and get user data
          const response = await api.get('/auth/me')
          const userData = formatUser(response.data.data.user)
          setUser(userData)
          localStorage.setItem('user', JSON.stringify(userData))
        } catch (error) {
          // Token expired or invalid
          localStorage.removeItem('accessToken')
          localStorage.removeItem('refreshToken')
          localStorage.removeItem('user')
        }
      }
      
      setIsLoading(false)
    }

    initAuth()
  }, [])

  const login = useCallback(async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password })
      const { user: userData, accessToken, refreshToken } = response.data.data

      // Store tokens
      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)

      // Format and store user
      const formattedUser = formatUser(userData)
      localStorage.setItem('user', JSON.stringify(formattedUser))
      setUser(formattedUser)

      toast.success(`Welcome back, ${formattedUser.name}!`)

      // Navigate based on role
      switch (formattedUser.role) {
        case 'admin':
          navigate('/admin/dashboard')
          break
        case 'police':
          navigate('/police/dashboard')
          break
        default:
          navigate('/citizen/dashboard')
      }

      return formattedUser
    } catch (error) {
      console.error('Login error:', error)
      console.error('Error response:', error.response)
      
      // Parse error response - backend can send errors in different formats
      // Format 1: { success: false, errorCode: "...", message: "..." }
      // Format 2: { status: "fail", errorCode: "...", message: "..." }
      const errorData = error.response?.data || {}
      const errorCode = errorData.errorCode
      const errorMessage = errorData.message
      
      let message = 'Login failed. Please try again.'
      
      // Handle specific error codes
      if (errorCode === 'INVALID_CREDENTIALS') {
        message = 'Invalid email or password'
      } else if (errorCode === 'ACCOUNT_LOCKED') {
        message = errorMessage || 'Your account has been locked due to multiple failed login attempts'
      } else if (errorCode === 'ACCOUNT_DEACTIVATED') {
        message = errorMessage || 'Your account has been deactivated. Please contact support.'
      } else if (errorCode === 'USER_NOT_FOUND') {
        message = 'User not found'
      } else if (errorMessage) {
        message = errorMessage
      } else if (error.message === 'Network Error') {
        message = 'Network error. Please check your connection and try again.'
      } else if (!error.response) {
        message = 'Unable to connect to server. Please try again later.'
      }
      
      console.log('Showing error message:', message)
      toast.error(message)
      throw error
    }
  }, [navigate])

  const register = useCallback(async (userData) => {
    try {
      const response = await api.post('/auth/register', userData)
      const { user: newUser, accessToken, refreshToken } = response.data.data

      // Store tokens
      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', refreshToken)

      // Format and store user
      const formattedUser = formatUser(newUser)
      localStorage.setItem('user', JSON.stringify(formattedUser))
      setUser(formattedUser)

      toast.success('Registration successful! Welcome to AI TrafficCam.')
      navigate('/citizen/dashboard')

      return formattedUser
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed'
      toast.error(message)
      throw error
    }
  }, [navigate])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch (error) {
      // Ignore logout errors
    } finally {
      // Clear local state
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('user')
      setUser(null)
      
      toast.success('Logged out successfully')
      navigate('/login')
    }
  }, [navigate])

  const refreshAccessToken = useCallback(async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken')
      
      if (!refreshToken) {
        throw new Error('No refresh token')
      }

      // Backend uses /auth/refresh-token endpoint
      const response = await api.post('/auth/refresh-token', { refreshToken })
      const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data.data

      localStorage.setItem('accessToken', newAccessToken)
      localStorage.setItem('refreshToken', newRefreshToken)

      return newAccessToken
    } catch (error) {
      // Refresh failed, logout user
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('user')
      setUser(null)
      navigate('/login')
      throw error
    }
  }, [navigate])

  const updateProfile = useCallback(async (updates) => {
    try {
      const response = await api.put('/users/profile', updates)
      const formattedUser = formatUser(response.data.data)
      setUser(formattedUser)
      localStorage.setItem('user', JSON.stringify(formattedUser))
      toast.success('Profile updated successfully')
      return formattedUser
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update profile'
      toast.error(message)
      throw error
    }
  }, [])

  // Update local user state without making API call (for when API already called elsewhere)
  const setUserProfile = useCallback((userData) => {
    try {
      console.log('🔄 setUserProfile called with userData:', userData)
      console.log('🔄 userData.role:', userData?.role)
      console.log('🔄 userData.id:', userData?.id)
      
      if (!userData) {
        console.error('❌ setUserProfile called with null/undefined userData')
        throw new Error('Cannot update user profile with empty data')
      }
      
      const formattedUser = formatUser(userData)
      console.log('🔄 formattedUser after formatting:', formattedUser)
      console.log('🔄 formattedUser.role:', formattedUser?.role)
      
      setUser(formattedUser)
      localStorage.setItem('user', JSON.stringify(formattedUser))
      console.log('✅ User state and localStorage updated')
    } catch (error) {
      console.error('❌ Error in setUserProfile:', error)
      toast.error('Failed to update profile in app state')
      throw error
    }
  }, [])

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    try {
      await api.put('/users/change-password', { currentPassword, newPassword })
      toast.success('Password changed successfully')
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to change password'
      toast.error(message)
      throw error
    }
  }, [])

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    logout,
    refreshAccessToken,
    updateProfile,
    setUserProfile,
    changePassword,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  
  return context
}

export default AuthContext
