import axios from 'axios'
import toast from 'react-hot-toast'

// Define Base URL centrally to ensure consistency
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1'

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor with token refresh and global error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    
    // Network error - backend unreachable
    if (!error.response) {
      toast.error('Server is temporarily unavailable. Please try again later.', {
        id: 'network-error',
        duration: 5000,
      })
      return Promise.reject(error)
    }
    
    // Don't attempt token refresh for login/register requests (they should fail immediately)
    const isAuthRequest = originalRequest.url?.includes('/auth/login') || 
                          originalRequest.url?.includes('/auth/register') ||
                          originalRequest.url?.includes('/auth/refresh-token')
    
    // Handle 401 Unauthorized - Token refresh logic
    if (error.response.status === 401 && !originalRequest._retry && !isAuthRequest) {
      originalRequest._retry = true
      try {
        const refreshToken = localStorage.getItem('refreshToken')
        if (!refreshToken) throw new Error('No refresh token')
        
        // Backend uses /auth/refresh-token endpoint
        const response = await axios.post(
          `${API_URL}/auth/refresh-token`,
          { refreshToken }
        )
        
        const { accessToken, refreshToken: newRefreshToken } = response.data.data
        
        // Update tokens
        localStorage.setItem('accessToken', accessToken)
        localStorage.setItem('refreshToken', newRefreshToken)
        
        // Update header and retry original request
        originalRequest.headers.Authorization = `Bearer ${accessToken}`
        return api(originalRequest)
      } catch (refreshError) {
        // Clear auth data and redirect to login on failure
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        localStorage.removeItem('user')
        toast.error('Session expired. Please login again.', { id: 'session-expired' })
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    }
    
    // Handle 500 Internal Server Error
    if (error.response.status >= 500) {
      toast.error('An unexpected error occurred. Please try again later.', {
        id: 'server-error',
        duration: 5000,
      })
    }
    
    // Handle 403 Forbidden
    if (error.response.status === 403) {
      toast.error('You do not have permission to perform this action.', {
        id: 'forbidden',
      })
    }
    
    return Promise.reject(error)
  }
)

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  refresh: (refreshToken) => api.post('/auth/refresh-token', { refreshToken }),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
}

export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/change-password', data),
  getDashboard: () => api.get('/users/dashboard'),
  updateNotifications: (data) => api.put('/users/notifications', data),
}

export const vehicleAPI = {
  getMyVehicles: () => api.get('/users/vehicles'),
  addVehicle: (data) => api.post('/users/vehicles', data),
  updateVehicle: (id, data) => api.put(`/users/vehicles/${id}`, data),
  deleteVehicle: (id) => api.delete(`/users/vehicles/${id}`),
  searchVehicle: ({ query, type }) => api.get(`/vehicles/search`, { params: { query, type } }),
}

export const videoAPI = {
  uploadVideo: (formData, config = {}) => api.post('/videos/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
    ...config,
  }),
  getVideos: (params) => api.get('/videos', { params }),
  getVideo: (id) => api.get(`/videos/${id}`),
  // Lightweight status check - use for polling during processing
  getVideoStatus: (id) => api.get(`/videos/${id}/status`),
  getDashboard: () => api.get('/videos/dashboard'),
  // CCTV Video Analysis endpoints
  // Uses the central API_URL constant to ensure the stream path is always correct
  getStreamUrl: (id) => `${API_URL}/videos/${id}/stream`,
  getDetections: (id) => api.get(`/videos/${id}/detections`),
}

export const violationAPI = {
  getMyViolations: (params) => api.get('/violations/my-violations', { params }),
  getViolation: (id) => api.get(`/violations/${id}`),
  getAllViolations: (params) => api.get('/violations', { params }),
  getViolations: (params) => api.get('/violations', { params }),  // Alias for getAllViolations
  getPendingReview: (params) => api.get('/violations', { params: { ...params, status: 'pending_review' } }),
  reviewViolation: (id, data) => api.post(`/violations/${id}/review`, data),
  getViolationStats: (params) => api.get('/violations/statistics/overview', { params }),
  uploadVideo: (formData, config) => videoAPI.uploadVideo(formData, config),
  getUploadedVideos: (params) => videoAPI.getVideos(params),
  // Evidence API
  getEvidence: (id) => api.get(`/violations/${id}/evidence`),
  uploadEvidence: (id, formData) => api.post(`/violations/${id}/evidence`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  deleteEvidence: (id, type) => api.delete(`/violations/${id}/evidence/${type}`),
  // PDF Download
  downloadPDF: (id) => {
    const token = localStorage.getItem('accessToken')
    const url = `${API_URL}/violations/${id}/pdf`
    // Return URL with token for download
    return `${url}?token=${token}`
  },
}

export const disputeAPI = {
  fileDispute: (data) => api.post('/disputes', data),
  createDispute: (violationId, formData) => api.post('/disputes', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getMyDisputes: (params) => api.get('/disputes/my-disputes', { params }),
  getDispute: (id) => api.get(`/disputes/${id}`),
  getAllDisputes: (params) => api.get('/disputes', { params }),
  reviewDispute: (id, data) => api.post(`/disputes/${id}/review`, data),
  resolveDispute: (id, data) => api.put(`/disputes/${id}/resolve`, data), // FIX: Use PUT for resolve
}

export const paymentAPI = {
  getPaymentHistory: (params) => api.get('/payments/my-payments', { params }),
  initiatePayment: (violationId) => api.post(`/payments/violation/${violationId}/initiate`),
  confirmPayment: (paymentId, data) => api.post(`/payments/${paymentId}/confirm`, data),
  getPayment: (paymentId) => api.get(`/payments/${paymentId}`),
}

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  createUser: (data) => api.post('/admin/users', data),
  getViolationRules: () => api.get('/admin/violation-rules'),
  updateViolationRule: (id, data) => api.put(`/admin/violation-rules/${id}`, data),
  createViolationRule: (data) => api.post('/admin/violation-rules', data),
  deleteViolationRule: (id) => api.delete(`/admin/violation-rules/${id}`),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
  getAnalytics: (params) => api.get('/admin/analytics', { params }),
  getSystemConfig: () => api.get('/admin/config'),
  updateSystemConfig: (data) => api.put('/admin/config', data),
}

export const notificationAPI = {
  getNotifications: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/mark-all-read'),
  deleteNotification: (id) => api.delete(`/notifications/${id}`),
}

export default api