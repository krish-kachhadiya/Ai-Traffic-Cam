/**
 * VideoAnalysis - Police page to view video with detection overlay
 * * CCTV-style playback system with E-Challan Integration
 * * Fixes: Robust Image URL handling, violation type mapping, timestamp handling
 */

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { videoAPI, violationAPI } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import CCTVVideoPlayer from '../../components/VideoPlayer/CCTVVideoPlayer'
import ViolationMemo from '../../components/ViolationMemo/ViolationMemo'
import { normalizeViolation } from '../../utils/normalizeViolation'
import {
  ArrowLeft,
  Video,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  Camera,
  FileVideo,
  Loader,
  AlertCircle,
  Eye,
  Play,
  Zap,
  Car,
  ImageIcon,
  X,
  FileText
} from 'lucide-react'
import toast from 'react-hot-toast'

// Configuration for backend URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

// --- VIOLATION TYPE MAPPING ---
// Maps AI/backend violation codes to human-readable labels
const VIOLATION_TYPE_MAP = {
  // Standard mappings
  'red_light': 'RED LIGHT JUMP',
  'signal_jump': 'SIGNAL JUMP',
  'wrong_way': 'WRONG WAY',
  'no_helmet': 'NO HELMET',
  'no_seatbelt': 'NO SEATBELT',
  'speed_violation': 'SPEEDING',
  'speeding': 'SPEEDING',
  'overspeeding': 'SPEEDING',
  'triple_riding': 'TRIPLE RIDING',
  'lane_violation': 'LANE VIOLATION',
  'illegal_parking': 'ILLEGAL PARKING',
  'zebra_crossing': 'ZEBRA CROSSING',
  'parking_violation': 'PARKING VIOLATION',
  'no_license_plate': 'NO LICENSE PLATE',
  'mobile_phone_use': 'MOBILE PHONE USE',
  // Fallback
  'other': 'OTHER VIOLATION'
};

// Get properly formatted violation type label
const getViolationLabel = (type) => {
  if (!type) return 'UNKNOWN';
  const normalized = type.toLowerCase().trim();
  return VIOLATION_TYPE_MAP[normalized] || type.toUpperCase().replace(/_/g, ' ');
};

// --- ROBUST IMAGE HELPER (Matches ViolationMemo Logic) ---
const getEvidenceUrl = (path) => {
  if (!path) return null;

  // 1. Normalize slashes (Fix Windows paths)
  let normalizedPath = path.replace(/\\/g, '/');

  // 2. Check if it's already a full URL (Cloudinary)
  if (normalizedPath.startsWith('http')) {
      return normalizedPath;
  }

  // 3. Clean up leading slashes
  const cleanPath = normalizedPath.startsWith('/') ? normalizedPath.slice(1) : normalizedPath;

  // 4. Handle "uploads/" prefix duplication
  if (cleanPath.startsWith('uploads/')) {
      return `${API_URL}/${cleanPath}`;
  }

  // 5. Default: Append to uploads folder
  return `${API_URL}/uploads/${cleanPath}`;
};

export default function VideoAnalysis() {
  const { user } = useAuth()
  const { videoId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  
  const targetViolationId = searchParams.get('violationId')
  
  const [detectionData, setDetectionData] = useState([])
  const [currentViolation, setCurrentViolation] = useState(null)
  const [seekToTime, setSeekToTime] = useState(null)
  const [currentVideoTime, setCurrentVideoTime] = useState(0)
  const [hasAutoSeeked, setHasAutoSeeked] = useState(false)
  const [showMemo, setShowMemo] = useState(false)
  
  const playerRef = useRef(null)
  
  // Lightweight status polling - only runs during processing
  const { data: statusData } = useQuery({
    queryKey: ['video-status', videoId],
    queryFn: () => videoAPI.getVideoStatus(videoId),
    enabled: !!videoId,
    refetchInterval: (data) => {
      const status = data?.data?.data?.processingStatus
      if (status === 'processing' || status === 'pending' || status === 'queued') {
        return 3000 // Poll every 3s while processing
      }
      return false // Stop polling once complete/failed
    }
  })
  
  const currentStatus = statusData?.data?.data?.processingStatus
  
  // Fetch video details - refetch when status changes to completed
  const { data: videoData, isLoading: videoLoading, error: videoError, refetch: refetchVideo } = useQuery({
    queryKey: ['video', videoId],
    queryFn: () => videoAPI.getVideo(videoId),
    enabled: !!videoId,
    staleTime: 30000, // Cache for 30s
  })
  
  // Refetch video details when processing completes
  React.useEffect(() => {
    if (currentStatus === 'completed' && videoData?.data?.data?.video?.processingStatus !== 'completed') {
      refetchVideo()
    }
  }, [currentStatus, refetchVideo, videoData])
  
  // Fetch detection data
  const { data: detectionsResponse, isLoading: detectionsLoading } = useQuery({
    queryKey: ['video-detections', videoId],
    queryFn: async () => {
      const response = await videoAPI.getDetections(videoId)
      const data = response?.data?.data
      
      if (data) {
        return {
          detections: data.detections || [],
          violations: data.violations || [],
          metadata: data.metadata || {},
          hasData: data.hasDetectionData
        }
      }
      return { detections: [], violations: [], metadata: {}, hasData: false }
    },
    enabled: !!videoData && videoData?.data?.data?.video?.processingStatus === 'completed',
    staleTime: 60000 
  })
  
  // Fetch target violation details if URL param exists
  const { data: targetViolationData } = useQuery({
    queryKey: ['violation', targetViolationId],
    queryFn: () => violationAPI.getViolation(targetViolationId),
    enabled: !!targetViolationId
  })
  
  const targetViolation = targetViolationData?.data?.data
  const video = videoData?.data?.data?.video
  
  // Process violations - use normalization to ensure evidence URL consistency
  const violations = detectionsResponse?.violations?.map(v => {
    // First normalize to get guaranteed data shape with all 9 evidence field checks
    const normalized = normalizeViolation(v);
    
    // Backend returns: violation_type, violationLabel, frame_timestamp (if > 0), evidenceImageUrl
    // CRITICAL: Use frame_timestamp (primary) or timestamp (fallback) - never default to 0
    const timestamp = v.frame_timestamp ?? v.timestamp ?? null;
    
    return {
      ...normalized,
      // Backend provides both violation_type and violationLabel - use as-is
      violationType: normalized.violationType,
      violationLabel: normalized.violationLabel || getViolationLabel(normalized.violationType),
      // CRITICAL: Only set if actually present (not null, not undefined)
      timestamp: timestamp,
      frameTimestamp: timestamp,
      // Backend normalized these fields (already handled by normalizeViolation)
      detectedVehicleNumber: normalized.detectedVehicleNumber,
      aiConfidenceScore: normalized.aiConfidenceScore,
      // CRITICAL: Use normalized evidence URLs (checks all 9 possible field locations)
      evidenceImageUrl: normalized.evidenceImageUrl,
      evidenceVideoUrl: normalized.evidenceVideoUrl,
      evidenceClipUrl: normalized.evidenceVideoUrl // Backward compatibility alias
    };
  }) || []
  
  // Review mutation for approve/reject
  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, notes }) => {
      const data = {
        status,
        reviewNotes: notes || 'Processed via E-Challan System',
      }
      const response = await violationAPI.reviewViolation(id, data)
      return response.data.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['all-violations'])
      queryClient.invalidateQueries(['violation', data.id])
      queryClient.invalidateQueries(['video-detections', videoId]) // Refresh list
      toast.success(`Challan ${data.status === 'approved' ? 'Issued' : 'Rejected'} Successfully!`)
      setShowMemo(false)
    },
    onError: (error) => {
      // Parse backend error message for specific reasons
      const errorMessage = error.response?.data?.message || 'Failed to process violation';
      const errorDetails = error.response?.data?.error?.details;
      
      // Show specific error messages
      if (errorMessage.includes('already been reviewed')) {
        toast.error('This violation has already been reviewed');
      } else if (errorMessage.includes('Evidence')) {
        toast.error('Evidence required to issue challan');
      } else if (errorMessage.includes('current state')) {
        toast.error('This violation cannot be reviewed in its current state');
      } else {
        toast.error(errorMessage);
      }
    },
  })
  
  // Handle Review Action from Memo
  const handleMemoAction = (violation, action) => {
    if (action === 'approve') {
       reviewMutation.mutate({ id: violation.id, status: 'approved' })
    } else if (action === 'reject') {
       reviewMutation.mutate({ id: violation.id, status: 'rejected' })
    }
  }

  useEffect(() => {
    if (detectionsResponse?.detections) {
      setDetectionData(detectionsResponse.detections)
    }
  }, [detectionsResponse])
  
  // Auto-seek logic
  useEffect(() => {
    if (targetViolation && !hasAutoSeeked && detectionsResponse) {
      const timestamp = targetViolation.frameTimestamp || 0
      const matchingViolation = violations.find(v => v.id === targetViolationId) || {
        ...targetViolation,
        timestamp,
        frameTimestamp: timestamp
      }
      setCurrentViolation(matchingViolation)
      setSeekToTime(timestamp)
      setHasAutoSeeked(true)
      setShowMemo(true)
      toast.success(`Seeking to violation at ${formatTime(timestamp)}`)
    }
  }, [targetViolation, hasAutoSeeked, detectionsResponse, targetViolationId, violations])
  
  const getVideoUrl = useCallback(() => {
    if (!video) return null
    // Use Cloudinary URL directly if available
    if (video.filePath && video.filePath.startsWith('http')) {
        return video.filePath;
    }
    const baseStreamUrl = videoAPI.getStreamUrl(videoId)
    const token = localStorage.getItem('accessToken')
    if (!token) return null
    return `${baseStreamUrl}?token=${encodeURIComponent(token)}`
  }, [video, videoId])
  
  // Handle "Play" click - Seeks video only
  const handlePlayClick = useCallback((violation, e) => {
    e.stopPropagation(); // Prevent opening the memo
    setCurrentViolation(violation)
    // CRITICAL: Use frame_timestamp or timestamp, but if missing, don't seek
    const timestamp = violation.frame_timestamp ?? violation.timestamp ?? null
    if (timestamp === null || timestamp === 0) {
      toast.error('Timestamp not available for this violation')
      return
    }
    setSeekToTime(timestamp)
    toast.success(`Seeking to ${formatTime(timestamp)}`)
  }, [])

  // Handle "Details/Row" click - Opens Memo
  const handleViolationClick = useCallback((violation) => {
    setCurrentViolation(violation)
    setShowMemo(true) // Open Memo on click
  }, [])
  
  const handleTimeUpdate = useCallback((time) => {
    setCurrentVideoTime(time)
    if (seekToTime !== null && Math.abs(time - seekToTime) < 0.5) {
      setSeekToTime(null)
    }
  }, [seekToTime])
  
  if (videoLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader className="w-8 h-8 animate-spin text-primary-600" />
        <span className="ml-2 text-gray-600">Loading video...</span>
      </div>
    )
  }
  
  if (videoError || !video) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Video Not Found</h2>
        <Link to="/police/dashboard" className="btn-primary">Back to Dashboard</Link>
      </div>
    )
  }
  
  const processingComplete = video.processingStatus === 'completed'
  
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">Video Analysis</h1>
          <p className="text-gray-500">{video.originalName}</p>
        </div>
        <StatusBadge status={video.processingStatus} />
      </div>
      
      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video Player */}
        <div className="lg:col-span-2">
          <div className="card overflow-hidden">
            {processingComplete ? (
              <CCTVVideoPlayer
                key={getVideoUrl()} 
                ref={playerRef}
                videoUrl={getVideoUrl()}
                detectionData={detectionData}
                violations={violations.map(v => ({
                  ...v,
                  frame_number: v.frameNumber,
                  frame_timestamp: v.timestamp || v.frameTimestamp || 0,
                  type: v.violationType || v.type,
                  vehicle_id: v.vehicleId
                }))}
                metadata={{
                  fps: video.aiProcessingMetadata?.fps || 30,
                  location: video.location,
                  camera_id: video.cameraId,
                  recording_date: new Date(video.createdAt).toLocaleString(),
                }}
                seekToTime={seekToTime}
                onTimeUpdate={handleTimeUpdate}
                onViolationClick={handleViolationClick}
              />
            ) : (
              <div className="aspect-video bg-gray-900 flex items-center justify-center text-white">
                 {video.processingStatus === 'failed' ? (
                    <div><AlertTriangle className="w-12 h-12 text-red-500 mx-auto" /> Processing Failed</div>
                 ) : (
                    <div><Loader className="w-12 h-12 animate-spin mx-auto" /> Processing...</div>
                 )}
              </div>
            )}
          </div>
          
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <StatCard icon={<FileVideo />} label="Duration" value={formatDuration(video.duration)} />
            <StatCard icon={<Eye />} label="Frames" value={video.framesExtracted || 0} />
            <StatCard icon={<AlertTriangle />} label="Violations" value={video.violationsDetected || 0} highlight={video.violationsDetected > 0} />
            <StatCard icon={<Clock />} label="Processing" value={video.aiProcessingMetadata?.processing_time ? `${video.aiProcessingMetadata.processing_time.toFixed(1)}s` : 'N/A'} />
          </div>
        </div>
        
        {/* Sidebar */}
        <div className="space-y-6">
          <div className="card p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Video Details</h3>
            <div className="space-y-3 text-sm">
              <InfoRow icon={<MapPin className="w-4 h-4" />} label="Location" value={video.location || 'Not specified'} />
              <InfoRow icon={<Camera className="w-4 h-4" />} label="Camera ID" value={video.cameraId || 'Not specified'} />
              <InfoRow icon={<Clock className="w-4 h-4" />} label="Uploaded" value={new Date(video.createdAt).toLocaleString()} />
              <InfoRow icon={<FileVideo className="w-4 h-4" />} label="File Size" value={formatFileSize(video.fileSize)} />
            </div>
          </div>
          
          <div className="card">
            <div className="p-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                Detected Violations ({violations.length})
              </h3>
            </div>
            
            {detectionsLoading ? (
              <div className="p-8 text-center"><Loader className="w-8 h-8 animate-spin mx-auto" /></div>
            ) : violations.length === 0 ? (
               <div className="p-8 text-center"><CheckCircle className="w-12 h-12 text-green-500 mx-auto" /><p>No Violations</p></div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
                {violations.map((violation, index) => (
                  <ViolationItem
                    key={violation.id || index}
                    violation={violation}
                    onClick={() => handleViolationClick(violation)}
                    onPlay={(e) => handlePlayClick(violation, e)}
                    isActive={currentViolation?.id === violation.id}
                    currentTime={currentVideoTime}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Violation Memo Popup */}
      {showMemo && currentViolation && (
        <ViolationMemo 
            violation={currentViolation}
            onClose={() => setShowMemo(false)}
            onApprove={(v) => handleMemoAction(v, 'approve')}
            onReject={(v) => handleMemoAction(v, 'reject')}
            userRole={user?.role}
        />
      )}
    </div>
  )
}

function StatusBadge({ status }) {
  const styles = { pending: 'bg-yellow-100 text-yellow-800', processing: 'bg-blue-100 text-blue-800', completed: 'bg-green-100 text-green-800', failed: 'bg-red-100 text-red-800' }
  return <span className={`px-3 py-1 rounded-full text-sm font-medium ${styles[status]}`}>{status}</span>
}

function StatCard({ icon, label, value, highlight }) {
  return (
    <div className={`card p-4 ${highlight ? 'border-red-200 bg-red-50' : ''}`}>
      <div className={`flex items-center gap-2 mb-1 ${highlight ? 'text-red-600' : 'text-gray-500'}`}>
        {React.cloneElement(icon, { className: "w-5 h-5" })}
        <span className="text-sm">{label}</span>
      </div>
      <p className={`text-xl font-bold ${highlight ? 'text-red-700' : 'text-gray-900'}`}>{value}</p>
    </div>
  )
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-2">
      {icon && <span className="text-gray-400 mt-0.5">{icon}</span>}
      <div className="flex-1 flex justify-between">
        <span className="text-gray-500">{label}</span>
        <span className="text-gray-900 font-medium text-right">{value}</span>
      </div>
    </div>
  )
}

// Updated ViolationItem with proper type mapping and timestamp display
function ViolationItem({ violation, onClick, onPlay, isActive, currentTime }) {
  // CRITICAL: Use frame_timestamp or timestamp, handle null/undefined
  const timestamp = violation.frame_timestamp ?? violation.timestamp ?? null
  const hasTimestamp = timestamp !== null && timestamp > 0
  const isNearCurrent = hasTimestamp && Math.abs((currentTime || 0) - timestamp) < 2
  
  // CRITICAL: Use evidenceImageUrl from normalized violation (checks all 9 field locations)
  const imageUrl = violation.evidenceImageUrl;
  
  // Backend provides violationLabel, use as-is
  const violationLabel = violation.violationLabel || getViolationLabel(violation.violation_type || violation.violationType);

  const getStatusColor = (s) => {
    if (s === 'approved') return 'bg-green-100 text-green-800 border-green-200';
    if (s === 'rejected') return 'bg-red-100 text-red-800 border-red-200';
    return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  }
  
  return (
    <div className={`w-full p-4 hover:bg-gray-50 transition-all border-l-4 ${
        isActive ? 'bg-red-50 border-red-500' : isNearCurrent ? 'bg-yellow-50 border-yellow-500' : 'border-transparent'
      }`}>
      <div className="flex items-start gap-3">
        {/* Thumbnail - Click to View Details */}
        <div 
          onClick={onClick}
          className="w-20 h-20 rounded-lg bg-gray-900 border border-gray-200 overflow-hidden flex-shrink-0 relative cursor-pointer group"
        >
             {imageUrl ? (
                 <img 
                    src={imageUrl} 
                    className="w-full h-full object-cover transition-transform group-hover:scale-110" 
                    alt="Evidence"
                    onError={(e) => { 
                      e.target.onerror = null; 
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML = '<div class="h-full flex items-center justify-center bg-gray-800 text-white text-[10px] text-center p-1">Evidence<br/>Not Found</div>';
                    }} 
                 />
             ) : (
                <div className="h-full flex items-center justify-center bg-gray-800 text-white text-[10px] text-center p-1">
                  Evidence<br/>Not Available
                </div>
             )}
             <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center transition-all">
                <FileText className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 drop-shadow-md" />
             </div>
        </div>
        
        {/* Details */}
        <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start">
               <span className="px-2 py-0.5 text-xs font-bold rounded bg-red-100 text-red-700 uppercase truncate max-w-[120px]" title={violationLabel}>
                 {violationLabel}
               </span>
               <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getStatusColor(violation.status)} capitalize`}>
                 {violation.status?.replace('_', ' ') || 'pending'}
               </span>
            </div>
            
            <div className="flex items-center justify-between mt-2">
               <p className="text-sm font-bold text-gray-900">₹{violation.fineAmount || 500}</p>
               
               {/* PLAY BUTTON - Seeks to violation timestamp (disabled if missing) */}
               <button 
                 onClick={onPlay}
                 disabled={!hasTimestamp}
                 className={`p-1.5 rounded-full transition-colors ${
                   hasTimestamp 
                     ? 'bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 cursor-pointer' 
                     : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                 }`}
                 title={hasTimestamp ? `Play at ${formatTime(timestamp)}` : 'Timestamp not available'}
               >
                 <Play className="w-4 h-4 fill-current" />
               </button>
            </div>
            
            <div className="flex justify-between items-center mt-2">
                <p className={`text-xs font-mono flex items-center gap-1 ${hasTimestamp ? 'text-blue-600' : 'text-gray-400'}`}>
                  <Clock className="w-3 h-3" /> {hasTimestamp ? formatTime(timestamp) : 'N/A'}
                </p>
                <p className="text-xs font-mono text-gray-400">{violation.detectedVehicleNumber || 'UNKNOWN'}</p>
            </div>
        </div>
      </div>
    </div>
  )
}

function formatDuration(s) { return s ? `${Math.floor(s/60)}:${Math.floor(s%60).toString().padStart(2,'0')}` : '0:00' }
function formatTime(s) { return formatDuration(s) }
function formatFileSize(b) { return b ? (b/1048576).toFixed(2)+' MB' : '0 MB' }