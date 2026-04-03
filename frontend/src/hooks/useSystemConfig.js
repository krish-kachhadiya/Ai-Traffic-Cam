import { useSystemConfig } from '../contexts/SystemConfigContext'

// Get currency symbol
export const useCurrency = () => {
  const { config } = useSystemConfig()
  
  const currencySymbols = {
    'INR': '₹',
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
  }
  
  return {
    currency: config.defaultCurrency || 'INR',
    symbol: currencySymbols[config.defaultCurrency] || '₹',
  }
}

// Format amount with currency
export const useFormatCurrency = () => {
  const { symbol } = useCurrency()
  
  return (amount) => {
    return `${symbol}${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
}

// Get timezone
export const useTimezone = () => {
  const { config } = useSystemConfig()
  return config.defaultTimezone || 'Asia/Kolkata'
}

// Format date with timezone
export const useFormatDate = () => {
  const timezone = useTimezone()
  
  return (date, options = {}) => {
    const defaultOptions = {
      timeZone: timezone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      ...options
    }
    
    return new Date(date).toLocaleString('en-IN', defaultOptions)
  }
}

// Get system name
export const useSystemName = () => {
  const { config } = useSystemConfig()
  return config.systemName || 'AI TrafficCam'
}
