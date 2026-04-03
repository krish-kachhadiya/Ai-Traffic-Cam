import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { userAPI } from '../../services/api'
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  CreditCard,
  Car,
  ArrowRight,
  IndianRupee,
  FileText,
  Shield,
  Loader,
  Calendar,
  MapPin,
  Bot,
} from 'lucide-react'
import { format } from 'date-fns'

function CitizenDashboard() {
  const { user } = useAuth()

  // Fetch dashboard data
  const { data: dashboard, isLoading, error } = useQuery({
    queryKey: ['citizen-dashboard'],
    queryFn: async () => {
      const response = await userAPI.getDashboard()
      return response.data.data
    },
    refetchInterval: 60000, // Refresh every minute
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <AlertTriangle className="w-12 h-12 text-danger-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900">Unable to load dashboard</h3>
        <p className="text-gray-500 mt-1">Please try refreshing the page</p>
      </div>
    )
  }

  const stats = dashboard?.stats || {
    totalViolations: 0,
    pendingPayments: 0,
    pendingAmount: 0,
    paidAmount: 0,
    activeDisputes: 0,
    vehicles: 0,
  }

  const recentViolations = dashboard?.recentViolations || []

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold">Welcome back, {user?.firstName || 'User'}!</h1>
        <p className="text-primary-100 mt-1">
          Here's an overview of your traffic violation status
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={AlertTriangle}
          iconBg="bg-danger-100"
          iconColor="text-danger-600"
          value={stats.totalViolations}
          label="Total Violations"
        />
        <StatCard
          icon={Clock}
          iconBg="bg-warning-100"
          iconColor="text-warning-600"
          value={stats.pendingPayments}
          label="Pending Payments"
        />
        <StatCard
          icon={IndianRupee}
          iconBg="bg-primary-100"
          iconColor="text-primary-600"
          value={`₹${(stats.pendingAmount || 0).toLocaleString()}`}
          label="Amount Due"
        />
        <StatCard
          icon={Car}
          iconBg="bg-success-100"
          iconColor="text-success-600"
          value={stats.vehicles}
          label="Registered Vehicles"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Violations */}
        <div className="lg:col-span-2 card">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent Violations</h2>
            <Link
              to="/citizen/violations"
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {recentViolations.length > 0 ? (
              recentViolations.slice(0, 5).map((violation) => (
                <ViolationCard key={violation.id} violation={violation} />
              ))
            ) : (
              <EmptyState />
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Payment Alert */}
          {stats.pendingPayments > 0 && (
            <div className="card p-4 bg-warning-50 border-warning-200">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-warning-100">
                  <CreditCard className="w-5 h-5 text-warning-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-warning-800">Payment Required</h3>
                  <p className="text-sm text-warning-700 mt-1">
                    You have {stats.pendingPayments} pending violation(s) with a total of ₹{(stats.pendingAmount || 0).toLocaleString()}
                  </p>
                  <Link
                    to="/citizen/violations"
                    className="inline-flex items-center gap-1 text-sm font-medium text-warning-800 mt-2 hover:text-warning-900"
                  >
                    Pay now <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* No Violations - Good Status */}
          {stats.totalViolations === 0 && (
            <div className="card p-6 bg-success-50 border-success-200 text-center">
              <div className="w-16 h-16 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-success-600" />
              </div>
              <h3 className="font-semibold text-success-800">Clean Record!</h3>
              <p className="text-sm text-success-700 mt-2">
                You have no traffic violations on record. Keep driving safely!
              </p>
            </div>
          )}

          {/* Quick Links */}
          <div className="card p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <QuickAction
                to="/citizen/violations"
                icon={AlertTriangle}
                label="View Violations"
                description="Check your violation history"
              />
              <QuickAction
                to="/citizen/vehicles"
                icon={Car}
                label="Manage Vehicles"
                description="Add or edit your vehicles"
              />
              <QuickAction
                to="/citizen/payments"
                icon={CreditCard}
                label="Payment History"
                description="View all transactions"
              />
            </div>
          </div>

          {/* Active Disputes */}
          {stats.activeDisputes > 0 && (
            <div className="card p-4">
              <div className="flex items-center gap-3 mb-3">
                <FileText className="w-5 h-5 text-primary-600" />
                <h3 className="font-semibold text-gray-900">Active Disputes</h3>
              </div>
              <p className="text-sm text-gray-600">
                You have {stats.activeDisputes} active dispute(s) under review.
              </p>
              <Link
                to="/citizen/violations?filter=disputed"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 mt-2 hover:text-primary-700"
              >
                View disputes <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, iconBg, iconColor, value, label }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-xl ${iconBg}`}>
          <Icon className={`w-6 h-6 ${iconColor}`} />
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-sm text-gray-500">{label}</p>
        </div>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="p-12 text-center">
      <div className="w-16 h-16 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <CheckCircle className="w-8 h-8 text-success-600" />
      </div>
      <h3 className="text-lg font-medium text-gray-900">No Violations Found</h3>
      <p className="text-gray-500 mt-2 max-w-sm mx-auto">
        Great news! You have no traffic violations on record. Continue to drive safely and follow traffic rules.
      </p>
      <Link to="/citizen/vehicles" className="btn-secondary mt-4 inline-flex">
        <Car className="w-4 h-4 mr-2" />
        Register a Vehicle
      </Link>
    </div>
  )
}

function ViolationCard({ violation }) {
  const getStatusBadge = (status) => {
    const badges = {
      pending: { bg: 'bg-warning-100', text: 'text-warning-700', label: 'Pending' },
      approved: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Awaiting Payment' },
      paid: { bg: 'bg-success-100', text: 'text-success-700', label: 'Paid' },
      disputed: { bg: 'bg-primary-100', text: 'text-primary-700', label: 'Disputed' },
      dismissed: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Dismissed' },
    }
    return badges[status] || badges.pending
  }

  const status = getStatusBadge(violation.status)
  const violationType = violation.violationType?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())

  return (
    <Link
      to={`/citizen/violations/${violation.id}`}
      className="block p-4 hover:bg-gray-50 transition-colors"
    >
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className="p-3 rounded-xl bg-danger-100 flex-shrink-0">
          <AlertTriangle className="w-5 h-5 text-danger-600" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-medium text-gray-900">{violationType}</h4>
              <p className="text-sm text-gray-500 mt-0.5">
                Challan: {violation.challanNumber || 'Processing'}
              </p>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${status.bg} ${status.text}`}>
              {status.label}
            </span>
          </div>

          {/* Details */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <Car className="w-3.5 h-3.5" />
              {violation.detectedVehicleNumber || violation.vehicle?.registrationNumber || 'N/A'}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {violation.violationTime || violation.createdAt
                ? format(new Date(violation.violationTime || violation.createdAt), 'MMM d, yyyy')
                : 'Date not available'}
            </span>
            {violation.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {violation.location}
              </span>
            )}
          </div>

          {/* AI Confidence */}
          {violation.aiConfidenceScore && (
            <div className="flex items-center gap-2 mt-2">
              <Bot className="w-3.5 h-3.5 text-blue-500" />
              <span className="text-xs text-gray-500">
                AI Confidence: {(violation.aiConfidenceScore * 100).toFixed(0)}%
              </span>
            </div>
          )}

          {/* Fine Amount */}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-lg font-bold text-gray-900">
              ₹{(violation.fineAmount || 0).toLocaleString()}
            </span>
            {violation.status === 'approved' && (
              <span className="text-xs text-warning-600 font-medium">Payment Required</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}

function QuickAction({ to, icon: Icon, label, description }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
    >
      <div className="p-2 rounded-lg bg-gray-100">
        <Icon className="w-4 h-4 text-gray-600" />
      </div>
      <div className="flex-1">
        <p className="font-medium text-gray-900 text-sm">{label}</p>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
      <ArrowRight className="w-4 h-4 text-gray-400" />
    </Link>
  )
}

export default CitizenDashboard
