/**
 * Unified Evidence Viewer Component
 * Handles image, video, and no-evidence states consistently
 */

import { Image, Play } from 'lucide-react';

/**
 * Single source of truth for evidence rendering
 * @param {Object} props
 * @param {string|null} props.imageUrl - Evidence image URL
 * @param {string|null} props.videoUrl - Evidence video URL
 * @param {string} props.className - Optional container class
 */
export default function EvidenceViewer({ imageUrl, videoUrl, className = '' }) {
  // Priority 1: Show image if available
  if (imageUrl && typeof imageUrl === 'string') {
    return (
      <div className={`evidence-container ${className}`}>
        <img
          src={imageUrl}
          alt="Violation Evidence"
          className="w-full h-full object-contain"
          onError={(e) => {
            // Fallback to placeholder on error
            e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect fill="%23f3f4f6" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%236b7280" font-family="sans-serif" font-size="16"%3EImage not available%3C/text%3E%3C/svg%3E';
          }}
        />
        {videoUrl && (
          <a
            href={videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-2 right-2 flex items-center gap-2 bg-black/70 text-white px-3 py-1.5 rounded text-sm hover:bg-black/90"
          >
            <Play className="w-4 h-4" />
            View Video
          </a>
        )}
      </div>
    );
  }
  
  // Priority 2: Show video if no image  
  if (videoUrl && typeof videoUrl === 'string') {
    return (
      <div className={`evidence-container ${className}`}>
        <video
          controls
          className="w-full h-full object-contain"
          onError={(e) => {
            if (import.meta.env.DEV) {
              console.warn('[EvidenceViewer] Video load error:', videoUrl);
            }
          }}
        >
          <source src={videoUrl} type="video/mp4" />
          Your browser does not support video playback.
        </video>
      </div>
    );
  }
  
  // Priority 3: Show placeholder
  return <NoEvidencePlaceholder className={className} />;
}

/**
 * No evidence placeholder
 */
function NoEvidencePlaceholder({ className = '' }) {
  return (
    <div className={`evidence-container ${className}`}>
      <div className="aspect-video bg-gray-50 rounded-lg flex items-center justify-center text-gray-400">
        <div className="text-center">
          <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p className="text-sm font-medium">No Evidence Available</p>
          <p className="text-xs mt-1">Evidence image or video has not been uploaded yet</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact evidence thumbnail (for lists)
 */
export function EvidenceThumbnail({ imageUrl, videoUrl, className = '' }) {
  if (imageUrl) {
    return (
      <div className={`relative ${className}`}>
        <img
          src={imageUrl}
          alt="Evidence"
          className="w-full h-full object-cover rounded"
          onError={(e) => {
            e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect fill="%23f3f4f6" width="100" height="100"/%3E%3C/svg%3E';
          }}
        />
        {videoUrl && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <Play className="w-6 h-6 text-white" />
          </div>
        )}
      </div>
    );
  }
  
  if (videoUrl) {
    return (
      <div className={`relative bg-gray-900 rounded ${className}`}>
        <div className="absolute inset-0 flex items-center justify-center">
          <Play className="w-8 h-8 text-white" />
        </div>
      </div>
    );
  }
  
  return (
    <div className={`bg-gray-100 rounded flex items-center justify-center ${className}`}>
      <div className="text-center text-gray-400">
        <p className="text-xs font-medium">No Evidence</p>
      </div>
    </div>
  );
}
