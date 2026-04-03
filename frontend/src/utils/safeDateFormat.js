/**
 * Safe Date Formatting Utilities
 * Prevents "Invalid time value" crashes from date-fns
 */

import { format } from 'date-fns';

/**
 * Safely format a date - returns 'N/A' if invalid
 * @param {any} date - Date value to format
 * @param {string} formatString - Format string (default: 'dd MMM yyyy hh:mm a')
 * @returns {string} Formatted date or 'N/A'
 */
export function safeFormatDate(date, formatString = 'dd MMM yyyy hh:mm a') {
  // Null/undefined check
  if (!date) {
    return 'N/A';
  }
  
  // Validate date
  const dateObj = date instanceof Date ? date : new Date(date);
  
  if (isNaN(dateObj.getTime())) {
    if (import.meta.env.DEV) {
      console.warn('[safeFormatDate] Invalid date:', date);
    }
    return 'N/A';
  }
  
  try {
    return format(dateObj, formatString);
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('[safeFormatDate] Format error:', error, date);
    }
    return 'N/A';
  }
}

/**
 * Check if date is valid
 */
export function isValidDate(date) {
  if (!date) return false;
  const dateObj = date instanceof Date ? date : new Date(date);
  return !isNaN(dateObj.getTime());
}

/**
 * Safe format with short format
 */
export function safeFormatDateShort(date) {
  return safeFormatDate(date, 'dd MMM yyyy');
}

/**
 * Safe format with time only
 */
export function safeFormatTime(date) {
  return safeFormatDate(date, 'hh:mm a');
}

/**
 * Safe relative time (e.g., "2 hours ago")
 */
export function safeRelativeTime(date) {
  if (!isValidDate(date)) {
    return 'N/A';
  }
  
  const dateObj = date instanceof Date ? date : new Date(date);
  const now = new Date();
  const diffMs = now - dateObj;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  
  return safeFormatDateShort(dateObj);
}
