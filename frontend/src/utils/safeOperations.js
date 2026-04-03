/**
 * Safe Runtime Operations
 * Provides type-safe wrappers for array/string operations
 * Prevents runtime errors from null/undefined values
 */

/**
 * Safely map over an array
 * @param {any} array - The array to map over
 * @param {Function} fn - The mapping function
 * @param {any} defaultValue - Default value if array is invalid (default: [])
 * @returns {Array} Mapped array or default value
 */
export const safeMap = (array, fn, defaultValue = []) => {
  if (!Array.isArray(array)) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeMap] Expected array, got:', typeof array, array);
    }
    return defaultValue;
  }
  try {
    return array.map(fn);
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeMap] Error during mapping:', error);
    }
    return defaultValue;
  }
};

/**
 * Safely replace text in a string
 * @param {any} str - The string to operate on
 * @param {string|RegExp} search - The search pattern
 * @param {string} replacement - The replacement text
 * @param {string} defaultValue - Default value if string is invalid (default: '')
 * @returns {string} Replaced string or default value
 */
export const safeReplace = (str, search, replacement, defaultValue = '') => {
  if (typeof str !== 'string') {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeReplace] Expected string, got:', typeof str, str);
    }
    return defaultValue;
  }
  try {
    return str.replace(search, replacement);
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeReplace] Error during replace:', error);
    }
    return defaultValue;
  }
};

/**
 * Safely convert string to lowercase
 * @param {any} str - The string to convert
 * @param {string} defaultValue - Default value if string is invalid (default: '')
 * @returns {string} Lowercased string or default value
 */
export const safeToLowerCase = (str, defaultValue = '') => {
  if (typeof str !== 'string') {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeToLowerCase] Expected string, got:', typeof str, str);
    }
    return defaultValue;
  }
  return str.toLowerCase();
};

/**
 * Safely check if string includes substring
 * @param {any} str - The string to check
 * @param {string} search - The substring to search for
 * @returns {boolean} True if found, false otherwise
 */
export const safeIncludes = (str, search) => {
  if (typeof str !== 'string') {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeIncludes] Expected string, got:', typeof str, str);
    }
    return false;
  }
  if (typeof search !== 'string') {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeIncludes] Expected search string, got:', typeof search, search);
    }
    return false;
  }
  return str.includes(search);
};

/**
 * Safely check if array includes value
 * @param {any} array - The array to check
 * @param {any} value - The value to search for
 * @returns {boolean} True if found, false otherwise
 */
export const safeArrayIncludes = (array, value) => {
  if (!Array.isArray(array)) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeArrayIncludes] Expected array, got:', typeof array, array);
    }
    return false;
  }
  return array.includes(value);
};

/**
 * Safely access nested object properties
 * @param {any} obj - The object to access
 * @param {string} path - Dot-separated path (e.g., 'user.profile.name')
 * @param {any} defaultValue - Default value if path doesn't exist
 * @returns {any} Value at path or default value
 */
export const safeGet = (obj, path, defaultValue = null) => {
  if (!obj || typeof obj !== 'object') {
    return defaultValue;
  }
  
  const keys = path.split('.');
  let result = obj;
  
  for (const key of keys) {
    if (result === null || result === undefined) {
      return defaultValue;
    }
    result = result[key];
  }
  
  return result === undefined ? defaultValue : result;
};

/**
 * Format violation type for display
 * Handles null/undefined safely
 * @param {any} type - The violation type
 * @returns {string} Formatted type or 'Unknown'
 */
export const formatViolationType = (type) => {
  if (typeof type !== 'string' || !type) {
    return 'Unknown';
  }
  
  try {
    return type
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[formatViolationType] Error formatting type:', error);
    }
    return 'Unknown';
  }
};

/**
 * Format status for display
 * Handles null/undefined safely
 * @param {any} status - The status
 * @returns {string} Formatted status or 'Unknown'
 */
export const formatStatus = (status) => {
  if (typeof status !== 'string' || !status) {
    return 'Unknown';
  }
  
  try {
    return status.replace(/_/g, ' ').toUpperCase();
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[formatStatus] Error formatting status:', error);
    }
    return 'Unknown';
  }
};

/**
 * Ensure a value is an array
 * @param {any} value - The value to check
 * @param {Array} defaultValue - Default value if not array (default: [])
 * @returns {Array} The array or default value
 */
export const ensureArray = (value, defaultValue = []) => {
  if (Array.isArray(value)) {
    return value;
  }
  if (process.env.NODE_ENV === 'development') {
    console.error('[ensureArray] Expected array, got:', typeof value, value);
  }
  return defaultValue;
};

/**
 * Ensure a value is a string
 * @param {any} value - The value to check
 * @param {string} defaultValue - Default value if not string (default: '')
 * @returns {string} The string or default value
 */
export const ensureString = (value, defaultValue = '') => {
  if (typeof value === 'string') {
    return value;
  }
  if (value === null || value === undefined) {
    return defaultValue;
  }
  return String(value);
};

/**
 * Ensure a value is a number
 * @param {any} value - The value to check
 * @param {number} defaultValue - Default value if not number (default: 0)
 * @returns {number} The number or default value
 */
export const ensureNumber = (value, defaultValue = 0) => {
  const num = Number(value);
  if (isNaN(num)) {
    return defaultValue;
  }
  return num;
};

/**
 * Safely check if a date is valid
 * @param {any} date - The date value to check
 * @returns {boolean} True if valid date, false otherwise
 */
export const isValidDate = (date) => {
  if (!date) return false;
  const d = new Date(date);
  return d instanceof Date && !isNaN(d.getTime());
};

/**
 * Safely format a date using date-fns
 * @param {any} date - The date to format
 * @param {Function} formatFn - The date-fns format function
 * @param {string} formatString - The format string (e.g., 'PPpp')
 * @param {string} defaultValue - Default value if date is invalid (default: 'N/A')
 * @returns {string} Formatted date or default value
 */
export const safeFormatDate = (date, formatFn, formatString, defaultValue = 'N/A') => {
  if (!isValidDate(date)) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeFormatDate] Invalid date value:', date);
    }
    return defaultValue;
  }
  try {
    return formatFn(new Date(date), formatString);
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[safeFormatDate] Error formatting date:', error);
    }
    return defaultValue;
  }
};
