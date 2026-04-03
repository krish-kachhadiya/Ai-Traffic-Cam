/**
 * Evidence URL resolution utility
 * Handles various URL formats and ensures proper rendering
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
const BASE_URL = API_URL.replace('/api/v1', '');

/**
 * Resolves evidence URL to absolute format
 * @param {string} url - Evidence URL (can be relative or absolute)
 * @returns {string|null} - Resolved absolute URL or null if no URL
 */
export const resolveEvidenceUrl = (url) => {
  if (!url) return null;
  
  // Already absolute URL (http:// or https://)
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // Relative path starting with /
  if (url.startsWith('/')) {
    return `${BASE_URL}${url}`;
  }
  
  // Relative path without /
  return `${BASE_URL}/${url}`;
};

/**
 * Get evidence image URL with cache busting
 * @param {object} violation - Violation object from API
 * @returns {string|null} - Image URL with cache buster or null
 */
export const getEvidenceImageUrl = (violation) => {
  if (!violation) return null;
  
  // Priority order: evidenceImageUrl > cloudinaryFrameUrl > evidenceFramePath
  const url = violation.evidenceImageUrl || 
              violation.cloudinaryFrameUrl || 
              (violation.evidenceFramePath ? resolveEvidenceUrl(violation.evidenceFramePath) : null);
  
  if (!url) return null;
  
  // Add cache buster to bypass browser cache
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}t=${Date.now()}`;
};

/**
 * Get evidence clip URL with cache busting
 * @param {object} violation - Violation object from API
 * @returns {string|null} - Clip URL with cache buster or null
 */
export const getEvidenceClipUrl = (violation) => {
  if (!violation) return null;
  
  const url = violation.evidenceClipUrl || violation.cloudinaryClipUrl;
  
  if (!url) return null;
  
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}t=${Date.now()}`;
};

/**
 * Check if violation has any evidence
 * @param {object} violation - Violation object from API
 * @returns {boolean}
 */
export const hasEvidence = (violation) => {
  if (!violation) return false;
  
  return !!(
    violation.evidenceImageUrl || 
    violation.evidenceClipUrl ||
    violation.cloudinaryFrameUrl || 
    violation.cloudinaryClipUrl ||
    violation.hasEvidence
  );
};

export default {
  resolveEvidenceUrl,
  getEvidenceImageUrl,
  getEvidenceClipUrl,
  hasEvidence
};
