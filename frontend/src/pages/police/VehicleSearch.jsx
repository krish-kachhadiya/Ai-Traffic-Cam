import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { vehicleAPI, violationAPI } from '../../services/api'
import {
  Search,
  Car,
  AlertTriangle,
  User,
  Calendar,
  MapPin,
  Clock,
  FileText,
  Phone,
  Mail,
  CreditCard,
  History,
  Shield,
  Loader,
} from 'lucide-react'

function VehicleSearch() {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchType, setSearchType] = useState('vehicle_number')
  const [hasSearched, setHasSearched] = useState(false)

  // Search for vehicle/owner
  const { data: searchResult, isLoading, refetch } = useQuery({
    queryKey: ['vehicle-search', searchQuery, searchType],
    queryFn: async () => {
      const response = await vehicleAPI.searchVehicle({ 
        query: searchQuery, 
        type: searchType 
      })
      return response.data.data
    },
    enabled: false,
  })

  // Fetch violations for vehicle
  const { data: violationsData } = useQuery({
    queryKey: ['vehicle-violations', searchResult?.vehicle?.vehicleNumber],
    queryFn: async () => {
      const response = await violationAPI.getAllViolations({
        vehicleNumber: searchResult?.vehicle?.vehicleNumber,
        limit: 50,
      })
      return response.data.data
    },
    enabled: !!searchResult?.vehicle?.vehicleNumber,
  })

  const handleSearch = (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setHasSearched(true)
    refetch()
  }

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'badge-warning',
      paid: 'badge-success',
      disputed: 'badge-primary',
      cancelled: 'badge-gray',
    }
    return styles[status] || 'badge-gray'
  }

  const formatViolationType = (type) => {
    return type?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Unknown'
  }

  const violations = violationsData?.violations || []
  const totalFines = violations.reduce((sum, v) => sum + (v.fineAmount || 0), 0)
  const pendingFines = violations.filter(v => v.status === 'pending').reduce((sum, v) => sum + (v.fineAmount || 0), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vehicle Search</h1>
        <p className="text-gray-500">Search for vehicles, owners, and violation history</p>
      </div>

      {/* Search Form */}
      <div className="card p-6">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="flex gap-2">
              <select
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
                className="input w-auto"
              >
                <option value="vehicle_number">Vehicle Number</option>
                <option value="owner_name">Owner Name</option>
                <option value="phone">Phone Number</option>
                <option value="dl_number">DL Number</option>
              </select>
              <div className="relative flex-1">
                <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value.toUpperCase())}
                  className="input pl-10 w-full"
                  placeholder={
                    searchType === 'vehicle_number' ? 'e.g., GJ01AB1234' :
                    searchType === 'owner_name' ? 'e.g., John Doe' :
                    searchType === 'phone' ? 'e.g., 9876543210' :
                    'e.g., GJ0120210012345'
                  }
                />
              </div>
            </div>
          </div>
          <button type="submit" disabled={isLoading} className="btn-primary">
            {isLoading ? (
              <>
                <Loader className="w-4 h-4 animate-spin mr-2" />
                Searching...
              </>
            ) : (
              <>
                <Search className="w-4 h-4 mr-2" />
                Search
              </>
            )}
          </button>
        </form>
      </div>

      {/* Search Results */}
      {hasSearched && (
        <>
          {isLoading ? (
            <div className="card p-12 text-center">
              <div className="spinner-lg mx-auto"></div>
              <p className="text-gray-500 mt-4">Searching database...</p>
            </div>
          ) : !searchResult ? (
            <div className="card p-12 text-center">
              <Car className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900">No Results Found</h3>
              <p className="text-gray-500 mt-1">
                No vehicle or owner found matching "{searchQuery}"
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Vehicle & Owner Info */}
              <div className="lg:col-span-1 space-y-6">
                {/* Vehicle Card */}
                <div className="card p-6">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center">
                      <Car className="w-8 h-8 text-primary-600" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-900 font-mono">
                        {searchResult.vehicle?.vehicleNumber}
                      </h2>
                      <p className="text-gray-500">{searchResult.vehicle?.vehicleType}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Make</span>
                      <span className="font-medium">{searchResult.vehicle?.make || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Model</span>
                      <span className="font-medium">{searchResult.vehicle?.model || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Year</span>
                      <span className="font-medium">{searchResult.vehicle?.year || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Color</span>
                      <span className="font-medium">{searchResult.vehicle?.color || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Registration</span>
                      <span className="font-medium">
                        {searchResult.vehicle?.registrationDate
                          ? new Date(searchResult.vehicle.registrationDate).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-500">Insurance Valid</span>
                      <span className={`font-medium ${
                        searchResult.vehicle?.insuranceValid ? 'text-success-600' : 'text-danger-600'
                      }`}>
                        {searchResult.vehicle?.insuranceValid ? 'Yes' : 'No'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Owner Card */}
                <div className="card p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <User className="w-5 h-5 text-primary-600" />
                    Owner Information
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-500">Full Name</p>
                      <p className="font-medium">
                        {searchResult.owner?.firstName} {searchResult.owner?.lastName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <span className="text-sm">{searchResult.owner?.email || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span className="text-sm">{searchResult.owner?.phone || 'N/A'}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                      <span className="text-sm">{searchResult.owner?.address || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-gray-400" />
                      <span className="text-sm">DL: {searchResult.owner?.licenseNumber || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="card p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary-600" />
                    Violation Summary
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-gray-900">{violations.length}</p>
                      <p className="text-sm text-gray-500">Total Violations</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-danger-600">
                        {violations.filter(v => v.status === 'pending').length}
                      </p>
                      <p className="text-sm text-gray-500">Pending</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-lg font-bold text-gray-900">
                        ₹{totalFines.toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-500">Total Fines</p>
                    </div>
                    <div className="p-4 bg-warning-50 rounded-lg text-center">
                      <p className="text-lg font-bold text-warning-600">
                        ₹{pendingFines.toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-500">Pending Fines</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Violation History */}
              <div className="lg:col-span-2">
                <div className="card">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                      <History className="w-5 h-5 text-primary-600" />
                      Violation History
                    </h3>
                    <span className="text-sm text-gray-500">
                      {violations.length} record(s)
                    </span>
                  </div>

                  <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
                    {violations.length === 0 ? (
                      <div className="p-8 text-center text-gray-500">
                        No violations found for this vehicle
                      </div>
                    ) : (
                      violations.map((violation) => (
                        <div key={violation.id} className="p-4 hover:bg-gray-50">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-4">
                              <div className={`p-2 rounded-lg ${
                                violation.status === 'pending' ? 'bg-warning-100' :
                                violation.status === 'paid' ? 'bg-success-100' : 'bg-gray-100'
                              }`}>
                                <AlertTriangle className={`w-5 h-5 ${
                                  violation.status === 'pending' ? 'text-warning-600' :
                                  violation.status === 'paid' ? 'text-success-600' : 'text-gray-600'
                                }`} />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="font-medium text-gray-900">
                                    {formatViolationType(violation.violationType)}
                                  </h4>
                                  <span className={`badge ${getStatusBadge(violation.status)}`}>
                                    {violation.status}
                                  </span>
                                </div>
                                <p className="text-sm text-gray-500 mt-1">
                                  {violation.challanNumber}
                                </p>
                                <div className="flex items-center gap-4 mt-2 text-sm text-gray-400">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {new Date(violation.violationTime).toLocaleDateString()}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {new Date(violation.violationTime).toLocaleTimeString()}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <MapPin className="w-3 h-3" />
                                    {violation.location}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-gray-900">
                                ₹{violation.fineAmount?.toLocaleString()}
                              </p>
                              <Link
                                to={`/police/violations/${violation.id}`}
                                className="text-sm text-primary-600 hover:text-primary-700 mt-1 inline-flex items-center gap-1"
                              >
                                <FileText className="w-3 h-3" />
                                View Details
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Initial State */}
      {!hasSearched && (
        <div className="card p-12 text-center">
          <Search className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Search for a Vehicle</h3>
          <p className="text-gray-500 mt-1 max-w-md mx-auto">
            Enter a vehicle number, owner name, phone number, or driving license number to search the database
          </p>
        </div>
      )}
    </div>
  )
}

export default VehicleSearch
