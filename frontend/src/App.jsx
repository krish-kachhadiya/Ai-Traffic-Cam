import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import { useSystemConfig } from './contexts/SystemConfigContext'

// Layouts
import MainLayout from './layouts/MainLayout'
import AuthLayout from './layouts/AuthLayout'

// Auth Pages
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Signup from './pages/auth/Signup'
import VerifyOTP from './pages/auth/VerifyOTP'
import SetPassword from './pages/auth/SetPassword'

// Citizen Pages
import CitizenDashboard from './pages/citizen/Dashboard'
import MyViolations from './pages/citizen/MyViolations'
import ViolationDetail from './pages/citizen/ViolationDetail'
import MyVehicles from './pages/citizen/MyVehicles'
import PaymentHistory from './pages/citizen/PaymentHistory'
import FileDispute from './pages/citizen/FileDispute'
import Profile from './pages/citizen/Profile'
import TrafficRules from './pages/citizen/TrafficRules'
import HelpChat from './pages/citizen/HelpChat'

// Police Pages
import PoliceDashboard from './pages/police/Dashboard'
import VideoUpload from './pages/police/VideoUpload'
import VideoAnalysis from './pages/police/VideoAnalysis'
import AllViolations from './pages/police/AllViolations'
import DisputeReview from './pages/police/DisputeReview'
import VehicleSearch from './pages/police/VehicleSearch'
import PoliceViolationDetail from './pages/police/PoliceViolationDetail'

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard'
import UserManagement from './pages/admin/UserManagement'
import SystemConfig from './pages/admin/SystemConfig'
import ViolationRules from './pages/admin/ViolationRules'
import Analytics from './pages/admin/Analytics'
import AuditLogs from './pages/admin/AuditLogs'

// Common Pages
import NotFound from './pages/NotFound'
import Unauthorized from './pages/Unauthorized'
import MaintenanceMode from './pages/MaintenanceMode'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'

// Protected Route Component
function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuth()

  // Debug logging
  console.log('🔐 ProtectedRoute check:', {
    isLoading,
    isAuthenticated,
    userRole: user?.role,
    userId: user?.id,
    allowedRoles,
    willRedirectToUnauthorized: allowedRoles && !allowedRoles.includes(user?.role)
  })

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="spinner-lg"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    console.log('❌ Not authenticated, redirecting to login')
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    console.error('❌ UNAUTHORIZED: User role does not match allowed roles')
    console.error('   User role:', user?.role)
    console.error('   Allowed roles:', allowedRoles)
    console.error('   Full user object:', user)
    return <Navigate to="/unauthorized" replace />
  }

  return children
}

// Auth guard for login/register pages - redirect if already logged in
function AuthRoute({ children }) {
  const { isAuthenticated, isLoading, user } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="spinner-lg"></div>
      </div>
    )
  }

  if (isAuthenticated && user) {
    // Redirect to appropriate dashboard based on role
    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />
      case 'police':
        return <Navigate to="/police/dashboard" replace />
      default:
        return <Navigate to="/citizen/dashboard" replace />
    }
  }

  return children
}

// Role-based redirect after login
function RoleBasedRedirect() {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="spinner-lg"></div>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />
  }

  switch (user.role) {
    case 'admin':
      return <Navigate to="/admin/dashboard" replace />
    case 'police':
      return <Navigate to="/police/dashboard" replace />
    case 'citizen':
    default:
      return <Navigate to="/citizen/dashboard" replace />
  }
}

function App() {
  const { config, loading } = useSystemConfig()
  const { user } = useAuth()

  // Show maintenance page for non-admin users when maintenance mode is enabled
  if (!loading && config.maintenanceMode && user?.role !== 'admin') {
    return <MaintenanceMode />
  }

  return (
    <Routes>
      {/* Public Legal Pages - No authentication required */}
      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      <Route path="/terms-of-service" element={<TermsOfService />} />

      {/* Public Routes - with auth guard to redirect if logged in */}
      <Route element={<AuthRoute><AuthLayout /></AuthRoute>}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/signup" element={<Signup />} />
      </Route>

      {/* OTP Verification Route - Public, no auth guard needed */}
      <Route path="/verify-otp" element={<VerifyOTP />} />

      {/* Password Setup Route - Public (for admin-created users) */}
      <Route path="/set-password" element={<SetPassword />} />

      {/* Root redirect */}
      <Route path="/" element={<RoleBasedRedirect />} />

      {/* Citizen Routes */}
      <Route
        path="/citizen"
        element={
          <ProtectedRoute allowedRoles={['citizen', 'admin']}>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        {/* Index redirect: /citizen -> /citizen/dashboard */}
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<CitizenDashboard />} />
        <Route path="violations" element={<MyViolations />} />
        <Route path="violations/:id" element={<ViolationDetail />} />
        <Route path="violations/:id/dispute" element={<FileDispute />} />
        <Route path="vehicles" element={<MyVehicles />} />
        <Route path="payments" element={<PaymentHistory />} />
        <Route path="rules" element={<TrafficRules />} />
        <Route path="help" element={<HelpChat />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Police Routes */}
      <Route
        path="/police"
        element={
          <ProtectedRoute allowedRoles={['police', 'admin']}>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        {/* Index redirect: /police -> /police/dashboard */}
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PoliceDashboard />} />
        <Route path="upload" element={<VideoUpload />} />
        <Route path="videos/:videoId" element={<VideoAnalysis />} />
        <Route path="violations" element={<AllViolations />} />
        <Route path="violations/:id" element={<PoliceViolationDetail />} />
        <Route path="disputes" element={<DisputeReview />} />
        <Route path="search" element={<VehicleSearch />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        {/* Index redirect: /admin -> /admin/dashboard */}
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="config" element={<SystemConfig />} />
        <Route path="rules" element={<ViolationRules />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="audit" element={<AuditLogs />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Error Pages */}
      <Route path="/unauthorized" element={<Unauthorized />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
