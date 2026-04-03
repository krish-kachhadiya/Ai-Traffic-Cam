import { createContext, useContext, useState, useEffect } from 'react'
import { adminAPI } from '../services/api'
import { useAuth } from './AuthContext'

const SystemConfigContext = createContext(null)

export const useSystemConfig = () => {
  const context = useContext(SystemConfigContext)
  if (!context) {
    throw new Error('useSystemConfig must be used within SystemConfigProvider')
  }
  return context
}

export const SystemConfigProvider = ({ children }) => {
  const { user, isLoading: authLoading } = useAuth()
  const [config, setConfig] = useState({
    systemName: 'AI TrafficCam',
    systemDescription: 'Intelligent Traffic Violation Detection & e-Challan Platform',
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
    maintenanceMode: false,
  })
  const [loading, setLoading] = useState(true)

  const fetchConfig = async () => {
    try {
      const response = await adminAPI.getSystemConfig()
      const configs = response?.data?.data?.configs
      
      // Safety: Ensure configs is an array
      if (!Array.isArray(configs)) {
        console.warn('System config response is not an array, using defaults')
        return
      }
      
      const configObj = {}
      configs.forEach((item) => {
        if (!item || !item.key) return // Skip invalid items
        const value = item.value
        // Parse value based on type
        if (value === 'true') configObj[item.key] = true
        else if (value === 'false') configObj[item.key] = false
        else if (!isNaN(value) && value !== '') configObj[item.key] = parseFloat(value)
        else configObj[item.key] = value
      })
      
      setConfig((prev) => ({ ...prev, ...configObj }))
    } catch (error) {
      console.error('Failed to load system config:', error)
      // Keep defaults on error
    } finally {
      setLoading(false)
    }
  }

  // Only fetch admin config if user is authenticated as admin
  useEffect(() => {
    // Wait for auth to finish loading
    if (authLoading) {
      setLoading(true)
      return
    }

    // Only fetch if user is admin with valid auth
    if (user && user.role === 'admin') {
      fetchConfig()
    } else {
      // Not admin - use defaults and mark as loaded
      setLoading(false)
    }
  }, [user, user?.role, authLoading])

  const value = {
    config,
    loading,
    refetchConfig: fetchConfig,
  }

  return (
    <SystemConfigContext.Provider value={value}>
      {children}
    </SystemConfigContext.Provider>
  )
}
