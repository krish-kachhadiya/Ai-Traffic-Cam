import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { paymentAPI } from '../../services/api'
import {
  AlertTriangle,
  CreditCard,
  Download,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock,
  IndianRupee,
  Calendar,
  FileText,
} from 'lucide-react'
import { format } from 'date-fns'

function PaymentHistory() {
  const [filters, setFilters] = useState({
    status: 'all',
    page: 1,
    limit: 10,
  })

  // Fetch payments
  const { data, isLoading, error } = useQuery({
    queryKey: ['payment-history', filters],
    queryFn: async () => {
      const params = { ...filters }
      if (params.status === 'all') delete params.status
      const response = await paymentAPI.getPaymentHistory(params)
      return response.data.data
    },
  })

  const payments = data?.payments || []
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 }
  const stats = data?.stats || { totalPaid: 0, totalTransactions: 0 }

  const getStatusBadge = (status) => {
    const badges = {
      completed: { className: 'badge-success', label: 'Completed', icon: CheckCircle },
      pending: { className: 'badge-warning', label: 'Pending', icon: Clock },
      failed: { className: 'badge-danger', label: 'Failed', icon: XCircle },
      refunded: { className: 'badge-gray', label: 'Refunded', icon: IndianRupee },
    }
    return badges[status] || badges.pending
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payment History</h1>
        <p className="text-gray-600 mt-1">View all your payment transactions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-success-100">
              <IndianRupee className="w-6 h-6 text-success-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                ₹{stats.totalPaid?.toLocaleString() || 0}
              </p>
              <p className="text-sm text-gray-500">Total Paid</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary-100">
              <CreditCard className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {stats.totalTransactions || 0}
              </p>
              <p className="text-sm text-gray-500">Total Transactions</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-warning-100">
              <Clock className="w-6 h-6 text-warning-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {stats.pendingPayments || 0}
              </p>
              <p className="text-sm text-gray-500">Pending Payments</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="select min-w-[150px]"
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Payments List */}
      <div className="card overflow-hidden">
        {error ? (
          <div className="p-12 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto text-danger-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">Failed to load payments</h3>
            <p className="text-gray-500 mt-1">
              {error.response?.data?.message || 'Unable to fetch payment history. Please try again.'}
            </p>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="spinner-lg"></div>
          </div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No payments found</h3>
            <p className="text-gray-500 mt-1">
              {filters.status !== 'all'
                ? 'Try adjusting your filters'
                : 'You have no payment transactions yet'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Violation</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => {
                    const status = getStatusBadge(payment.status)
                    const StatusIcon = status.icon
                    return (
                      <tr key={payment.id}>
                        <td>
                          <div>
                            <p className="font-mono text-sm font-medium">
                              {payment.transactionId}
                            </p>
                            <p className="text-xs text-gray-500 capitalize">
                              {payment.paymentMethod?.replace(/_/g, ' ')}
                            </p>
                          </div>
                        </td>
                        <td>
                          <p className="text-sm">
                            Challan #{payment.violation?.challanNumber || 'N/A'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {payment.violation?.violationType?.replace(/_/g, ' ')}
                          </p>
                        </td>
                        <td>
                          <span className="font-semibold">
                            ₹{payment.amount?.toLocaleString()}
                          </span>
                        </td>
                        <td>
                          <div className="flex items-center gap-1 text-sm text-gray-600">
                            <Calendar className="w-4 h-4" />
                            {format(new Date(payment.createdAt), 'MMM d, yyyy')}
                          </div>
                          <p className="text-xs text-gray-500">
                            {format(new Date(payment.createdAt), 'h:mm a')}
                          </p>
                        </td>
                        <td>
                          <span className={status.className}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {status.label}
                          </span>
                        </td>
                        <td>
                          {payment.status === 'completed' && (
                            <button className="btn-icon" title="Download Receipt">
                              <Download className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-gray-100">
              {payments.map((payment) => {
                const status = getStatusBadge(payment.status)
                const StatusIcon = status.icon
                return (
                  <div key={payment.id} className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-mono text-sm font-medium">
                          {payment.transactionId}
                        </p>
                        <p className="text-xs text-gray-500">
                          {format(new Date(payment.createdAt), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                      <span className={status.className}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {status.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="text-sm text-gray-600">
                        Challan #{payment.violation?.challanNumber || 'N/A'}
                      </div>
                      <span className="font-semibold text-lg">
                        ₹{payment.amount?.toLocaleString()}
                      </span>
                    </div>
                    {payment.status === 'completed' && (
                      <button className="btn-secondary w-full mt-3 text-sm">
                        <Download className="w-4 h-4 mr-2" />
                        Download Receipt
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Showing {((pagination.page - 1) * filters.limit) + 1} to{' '}
              {Math.min(pagination.page * filters.limit, pagination.total)} of{' '}
              {pagination.total} transactions
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                disabled={pagination.page === 1}
                className="btn-icon disabled:opacity-50"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-medium">
                {pagination.page} / {pagination.totalPages}
              </span>
              <button
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                disabled={pagination.page === pagination.totalPages}
                className="btn-icon disabled:opacity-50"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default PaymentHistory
