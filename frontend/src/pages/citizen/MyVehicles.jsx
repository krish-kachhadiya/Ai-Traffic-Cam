import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { vehicleAPI } from '../../services/api'
import {
  Car,
  Plus,
  Edit2,
  Trash2,
  X,
  Loader,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

function MyVehicles() {
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState(null)
  const [formData, setFormData] = useState({
    licensePlate: '',
    vehicleType: 'car',
    make: '',
    model: '',
    year: '',
    color: '',
  })

  // Fetch vehicles
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['my-vehicles'],
    queryFn: async () => {
      const response = await vehicleAPI.getMyVehicles()
      const vehiclesList = response.data.data?.vehicles || response.data.data || []
      // Normalize API response - map registrationNumber to licensePlate
      const normalized = vehiclesList.map(v => ({
        ...v,
        licensePlate: v.licensePlate || v.registrationNumber,
      }))
      return normalized
    },
  })

  const vehicles = data || []

  // Add vehicle mutation
  const addMutation = useMutation({
    mutationFn: vehicleAPI.addVehicle,
    onSuccess: async () => {
      // Invalidate and refetch BEFORE closing modal
      await queryClient.invalidateQueries({ queryKey: ['my-vehicles'] })
      await queryClient.refetchQueries({ queryKey: ['my-vehicles'] })
      
      setShowModal(false)
      resetForm()
      toast.success('Vehicle added successfully')
    },
    onError: (error) => {
      const errorData = error.response?.data
      
      // Show specific validation errors if available
      if (errorData?.details && Array.isArray(errorData.details)) {
        const fieldErrors = errorData.details.map(d => `${d.field}: ${d.message}`).join('\n')
        toast.error(fieldErrors)
      } else {
        toast.error(errorData?.message || 'Failed to add vehicle')
      }
    },
  })

  // Update vehicle mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => vehicleAPI.updateVehicle(id, data),
    onSuccess: async (response, variables) => {
      // Invalidate and refetch BEFORE closing modal
      await queryClient.invalidateQueries({ queryKey: ['my-vehicles'] })
      await queryClient.refetchQueries({ queryKey: ['my-vehicles'] })
      setShowModal(false)
      resetForm()
      toast.success('Vehicle updated successfully')
    },
    onError: (error) => {
      console.error('❌ Update vehicle failed:', error.response?.data)
      const errorData = error.response?.data
      
      // Show specific validation errors if available
      if (errorData?.details && Array.isArray(errorData.details)) {
        const fieldErrors = errorData.details.map(d => `${d.field}: ${d.message}`).join('\n')
        toast.error(fieldErrors)
      } else {
        toast.error(errorData?.message || 'Failed to update vehicle')
      }
    },
  })

  // Delete vehicle mutation
  const deleteMutation = useMutation({
    mutationFn: vehicleAPI.deleteVehicle,
    onSuccess: async () => {
      console.log('✅ Vehicle deleted, invalidating and refetching cache')
      
      // Invalidate and refetch BEFORE showing toast
      await queryClient.invalidateQueries({ queryKey: ['my-vehicles'] })
      await queryClient.refetchQueries({ queryKey: ['my-vehicles'] })
      
      console.log('✅ Cache refreshed')
      toast.success('Vehicle removed successfully')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to remove vehicle')
    },
  })

  const resetForm = () => {
    setFormData({
      licensePlate: '',
      vehicleType: 'car',
      make: '',
      model: '',
      year: '',
      color: '',
    })
    setEditingVehicle(null)
  }

  const handleOpenModal = (vehicle = null) => {
    if (vehicle) {
      console.log('📝 Opening edit modal for vehicle:', vehicle)
      setEditingVehicle(vehicle)
      
      // Ensure we use the correct field (licensePlate or registrationNumber)
      const licensePlate = vehicle.licensePlate || vehicle.registrationNumber || ''
      
      setFormData({
        licensePlate: licensePlate,
        vehicleType: vehicle.vehicleType || 'car',
        make: vehicle.make || '',
        model: vehicle.model || '',
        year: vehicle.year ? String(vehicle.year) : '',  // Ensure year is string for input
        color: vehicle.color || '',
      })
      
      console.log('📝 Form data set to:', {
        licensePlate: licensePlate,
        vehicleType: vehicle.vehicleType || 'car',
        make: vehicle.make || '',
        model: vehicle.model || '',
        year: vehicle.year ? String(vehicle.year) : '',
        color: vehicle.color || '',
      })
    } else {
      console.log('➕ Opening add modal')
      resetForm()
    }
    setShowModal(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    
    console.log('═══════════════════════════════════════')
    console.log('📤 FORM SUBMISSION STARTED')
    console.log('═══════════════════════════════════════')
    console.log('Current formData:', JSON.stringify(formData, null, 2))
    console.log('EditingVehicle:', editingVehicle)
    
    if (!formData.licensePlate) {
      console.error('❌ License plate is empty!')
      toast.error('License plate is required')
      return
    }

    // Map frontend field names to backend expected field names
    const payload = {
      registrationNumber: formData.licensePlate,  // Backend expects registrationNumber
      vehicleType: formData.vehicleType,
      make: formData.make || undefined,  // Send undefined instead of empty string
      model: formData.model || undefined,
      year: formData.year ? parseInt(formData.year, 10) : undefined,  // Ensure year is number
      color: formData.color || undefined,
    }

    console.log('🎯 Constructed payload:', JSON.stringify(payload, null, 2))
    console.log('✏️ Is editing?', !!editingVehicle)
    
    if (editingVehicle) {
      console.log('➡️ Calling UPDATE mutation with ID:', editingVehicle.id)
      console.log('➡️ Payload being sent:', payload)
      updateMutation.mutate({ id: editingVehicle.id, data: payload })
    } else {
      console.log('➡️ Calling ADD mutation')
      addMutation.mutate(payload)
    }
    console.log('═══════════════════════════════════════')
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to remove this vehicle?')) {
      deleteMutation.mutate(id)
    }
  }

  const getVehicleIcon = (type) => {
    return Car // In a real app, you might have different icons for different vehicle types
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Vehicles</h1>
          <p className="text-gray-600 mt-1">Manage your registered vehicles</p>
        </div>
        <button onClick={() => handleOpenModal()} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Add Vehicle
        </button>
      </div>

      {/* Vehicles Grid */}
      {error ? (
        <div className="card p-12 text-center">
          <AlertTriangle className="w-16 h-16 mx-auto text-danger-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Failed to load vehicles</h3>
          <p className="text-gray-500 mt-1 mb-4">
            {error.response?.data?.message || 'Unable to fetch your vehicles. Please try again.'}
          </p>
          <button onClick={() => refetch()} className="btn-primary">
            Try Again
          </button>
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="spinner-lg"></div>
        </div>
      ) : vehicles.length === 0 ? (
        <div className="card p-12 text-center">
          <Car className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">No vehicles registered</h3>
          <p className="text-gray-500 mt-1 mb-4">
            Add your vehicles to receive violation notifications
          </p>
          <button onClick={() => handleOpenModal()} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            Add Your First Vehicle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vehicles.map((vehicle) => {
            const VehicleIcon = getVehicleIcon(vehicle.vehicleType)
            return (
              <div key={vehicle.id} className="card-hover p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 rounded-xl bg-primary-100">
                    <VehicleIcon className="w-6 h-6 text-primary-600" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenModal(vehicle)}
                      className="btn-icon"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(vehicle.id)}
                      className="btn-icon text-danger-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="font-mono text-xl font-bold text-gray-900 mb-2">
                  {vehicle.licensePlate}
                </h3>

                <div className="space-y-1 text-sm text-gray-600">
                  <p className="capitalize">{vehicle.vehicleType}</p>
                  {vehicle.make && vehicle.model && (
                    <p>{vehicle.make} {vehicle.model} {vehicle.year && `(${vehicle.year})`}</p>
                  )}
                  {vehicle.color && (
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full border border-gray-300"
                        style={{ backgroundColor: vehicle.color }}
                      />
                      <span className="capitalize">{vehicle.color}</span>
                    </div>
                  )}
                </div>

                {vehicle.violations > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-2 text-sm">
                      <AlertTriangle className="w-4 h-4 text-warning-600" />
                      <span className="text-warning-700">
                        {vehicle.violations} active violation(s)
                      </span>
                    </div>
                  </div>
                )}

                {vehicle.verified && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-2 text-sm text-success-600">
                      <CheckCircle className="w-4 h-4" />
                      <span>Verified</span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">
                {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
              </h3>
              <button 
                type="button"
                onClick={() => {
                  setShowModal(false)
                  resetForm()
                }} 
                className="btn-icon"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Debug info - remove after testing */}
              {editingVehicle && (
                <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
                  Editing: {editingVehicle.id} | Form LP: {formData.licensePlate} | Form Year: {formData.year}
                </div>
              )}
              
              {/* License Plate */}
              <div>
                <label className="label">License Plate *</label>
                <input
                  type="text"
                  value={formData.licensePlate}
                  onChange={(e) => setFormData({ ...formData, licensePlate: e.target.value.toUpperCase() })}
                  className="input font-mono"
                  placeholder="MH12AB1234"
                  required
                />
              </div>

              {/* Vehicle Type */}
              <div>
                <label className="label">Vehicle Type</label>
                <select
                  value={formData.vehicleType}
                  onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                  className="select"
                >
                  <option value="car">Car</option>
                  <option value="motorcycle">Motorcycle</option>
                  <option value="truck">Truck</option>
                  <option value="bus">Bus</option>
                  <option value="auto">Auto Rickshaw</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Make & Model */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Make</label>
                  <input
                    type="text"
                    value={formData.make}
                    onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                    className="input"
                    placeholder="Toyota"
                  />
                </div>
                <div>
                  <label className="label">Model</label>
                  <input
                    type="text"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    className="input"
                    placeholder="Camry"
                  />
                </div>
              </div>

              {/* Year & Color */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Year</label>
                  <input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="input"
                    placeholder="2024"
                    min="1900"
                    max={new Date().getFullYear() + 1}
                  />
                </div>
                <div>
                  <label className="label">Color</label>
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="input"
                    placeholder="White"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    resetForm()
                  }}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addMutation.isPending || updateMutation.isPending}
                  className="btn-primary flex-1"
                >
                  {(addMutation.isPending || updateMutation.isPending) ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    editingVehicle ? 'Update Vehicle' : 'Add Vehicle'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyVehicles
