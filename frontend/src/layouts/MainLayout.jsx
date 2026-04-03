import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSystemName } from '../hooks/useSystemConfig'
import NotificationDropdown from '../components/NotificationDropdown'
import {
  LayoutDashboard,
  Car,
  AlertTriangle,
  CreditCard,
  Upload,
  Search,
  FileText,
  Users,
  Settings,
  BarChart3,
  Shield,
  History,
  Menu,
  X,
  LogOut,
  User,
  ChevronDown,
  BookOpen,
  MessageCircle,
} from 'lucide-react'

// Navigation items by role
const navItems = {
  citizen: [
    { path: '/citizen/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/citizen/violations', icon: AlertTriangle, label: 'My Violations' },
    { path: '/citizen/vehicles', icon: Car, label: 'My Vehicles' },
    { path: '/citizen/payments', icon: CreditCard, label: 'Payment History' },
    { path: '/citizen/rules', icon: BookOpen, label: 'Traffic Rules' },
    { path: '/citizen/help', icon: MessageCircle, label: 'Help Chat' },
    { path: '/citizen/profile', icon: User, label: 'Profile' },
  ],
  police: [
    { path: '/police/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/police/upload', icon: Upload, label: 'Upload Video' },
    { path: '/police/violations', icon: AlertTriangle, label: 'All Violations' },
    { path: '/police/disputes', icon: FileText, label: 'Review Disputes' },
    { path: '/police/search', icon: Search, label: 'Vehicle Search' },
    { path: '/police/profile', icon: User, label: 'Profile' },
  ],
  admin: [
    { path: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/admin/users', icon: Users, label: 'User Management' },
    { path: '/admin/rules', icon: Shield, label: 'Violation Rules' },
    { path: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
    { path: '/admin/config', icon: Settings, label: 'System Config' },
    { path: '/admin/audit', icon: History, label: 'Audit Logs' },
    { path: '/admin/profile', icon: User, label: 'Profile' },
  ],
}

function MainLayout() {
  const { user, logout } = useAuth()
  const systemName = useSystemName()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  // Get nav items based on user role
  const items = navItems[user?.role] || navItems.citizen

  // Determine current section for breadcrumb
  const currentItem = items.find(item => location.pathname.startsWith(item.path))

  const getRoleBadge = (role) => {
    const badges = {
      admin: { label: 'Admin', className: 'bg-purple-100 text-purple-700' },
      police: { label: 'Police', className: 'bg-blue-100 text-blue-700' },
      citizen: { label: 'Citizen', className: 'bg-green-100 text-green-700' },
    }
    return badges[role] || badges.citizen
  }

  const roleBadge = getRoleBadge(user?.role)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Car className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">{systemName}</span>
          </div>
          <button
            className="lg:hidden btn-icon"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1">
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive ? 'nav-item-active' : 'nav-item'
              }
              onClick={() => setSidebarOpen(false)}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User Card */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center gap-3">
            <div className="avatar-md">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user?.name}
              </p>
              <span className={`badge text-xs ${roleBadge.className}`}>
                {roleBadge.label}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-gray-200 glass">
          <div className="h-full px-4 flex items-center justify-between">
            {/* Left side */}
            <div className="flex items-center gap-4">
              <button
                className="lg:hidden btn-icon"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </button>
              
              {/* Breadcrumb */}
              {currentItem && (
                <div className="hidden sm:flex items-center text-sm">
                  <span className="text-gray-500">{user?.role === 'admin' ? 'Admin' : user?.role === 'police' ? 'Police' : 'Citizen'}</span>
                  <span className="mx-2 text-gray-300">/</span>
                  <span className="font-medium text-gray-900">{currentItem.label}</span>
                </div>
              )}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-2">
              {/* Notifications */}
              <NotificationDropdown />

              {/* User Menu */}
              <div className="relative">
                <button
                  className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                >
                  <div className="avatar-sm">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:block text-sm font-medium text-gray-700">
                    {user?.name}
                  </span>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>

                {userMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setUserMenuOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                      <NavLink
                        to={`/${user?.role}/profile`}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <User className="w-4 h-4" />
                        Profile
                      </NavLink>
                      <button
                        className="flex items-center gap-2 px-4 py-2 text-sm text-danger-600 hover:bg-danger-50 w-full"
                        onClick={() => {
                          setUserMenuOpen(false)
                          logout()
                        }}
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout
