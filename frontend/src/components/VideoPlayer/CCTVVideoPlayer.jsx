/**
 * CCTVVideoPlayer - CCTV-like video playback with detection overlay
 * 
 * FEATURES:
 * - Plays uploaded traffic video like live CCTV
 * - Overlays bounding boxes on detected vehicles (real-time tracking)
 * - Shows vehicle IDs, speed estimates, and plates
 * - Highlights violations in red
 * 
 * FIXES:
 * - Bounding boxes now update per frame via requestAnimationFrame
 * - Uses track_id for continuous object tracking
 * - Proper video source handling with MIME type
 */

import { useState, useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react'
import { Play, Pause, RotateCcw, Volume2, VolumeX, Maximize, Settings } from 'lucide-react'

// Color scheme for different vehicle types and states
const COLORS = {
  vehicle: {
    car: '#3b82f6',        // Blue
    motorcycle: '#f97316', // Orange
    bike: '#f97316',       // Orange (alias)
    truck: '#8b5cf6',      // Purple
    bus: '#06b6d4',        // Cyan
    ambulance: '#ef4444',  // Red (emergency)
    bicycle: '#f97316',    // Orange (alias)
    default: '#0ea5e9'     // Sky blue fallback
  },
  violation: '#ef4444',     // Red for violations
  trafficLight: {
    red: '#ef4444',
    yellow: '#eab308',
    green: '#22c55e'
  },
  text: '#ffffff',
  textBg: 'rgba(0, 0, 0, 0.75)',
  labelBg: 'rgba(0, 0, 0, 0.8)'
}

// Get color for vehicle type
const getVehicleColor = (vehicleType, hasViolation) => {
  if (hasViolation) return COLORS.violation
  const type = (vehicleType || 'default').toLowerCase()
  return COLORS.vehicle[type] || COLORS.vehicle.default
}

// Detect MIME type from URL
const getMimeType = (url) => {
  if (!url) return 'video/mp4'
  const lower = url.toLowerCase()
  if (lower.includes('.webm')) return 'video/webm'
  if (lower.includes('.mov')) return 'video/quicktime'
  if (lower.includes('.avi')) return 'video/x-msvideo'
  if (lower.includes('.mkv')) return 'video/x-matroska'
  return 'video/mp4'
}

const CCTVVideoPlayer = forwardRef(function CCTVVideoPlayer({
  videoUrl,
  detectionData = [],  // Array of ALL frame detections from backend
  violations = [],      // Array of violations
  metadata = {},
  seekToTime = null,    // Time to seek to when violation clicked
  onTimeUpdate,
  onViolationClick,
  showSettings = true
}, ref) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const animationRef = useRef(null)
  // Store these in refs to access them inside event listeners/callbacks without triggering re-renders
  const detectionDataRef = useRef(detectionData)
  const violationsRef = useRef(violations)
  const showLabelsRef = useRef(true)
  const showSpeedRef = useRef(true)
  // Track the latest detection per track_id for smooth tracking
  const latestDetectionsRef = useRef(new Map())
  
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(true)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [showLabels, setShowLabels] = useState(true)
  const [showSpeed, setShowSpeed] = useState(true)
  const [videoError, setVideoError] = useState(null)
  const [videoReady, setVideoReady] = useState(false)

  // Update refs when props/state change
  useEffect(() => { detectionDataRef.current = detectionData }, [detectionData])
  useEffect(() => { violationsRef.current = violations }, [violations])
  useEffect(() => { showLabelsRef.current = showLabels }, [showLabels])
  useEffect(() => { showSpeedRef.current = showSpeed }, [showSpeed])
  
  // Safe play function
  const safePlay = useCallback(async (video) => {
    if (!video) return
    try {
      await video.play()
      setIsPlaying(true)
      setVideoError(null)
    } catch (err) {
      console.warn('[CCTVVideoPlayer] Play failed:', err.message)
      setIsPlaying(false)
      // Don't set global error for AbortError (common when seeking rapidly)
      if (err.name !== 'AbortError') {
        setVideoError(err.message)
      }
    }
  }, [])
  
  // Expose methods via ref
  useImperativeHandle(ref, () => ({
    seek: (time) => {
      const video = videoRef.current
      if (video && video.readyState >= 1) { // Check if metadata loaded
        video.currentTime = time
        safePlay(video)
      }
    },
    play: () => {
      const video = videoRef.current
      if (video) safePlay(video)
    },
    pause: () => {
      const video = videoRef.current
      if (video) {
        video.pause()
        setIsPlaying(false)
      }
    }
  }), [safePlay])
  
  // Initialize video source - ONLY runs when videoUrl changes
  useEffect(() => {
    const video = videoRef.current
    if (!video || !videoUrl) return

    setIsPlaying(false)
    setVideoError(null)
    setVideoReady(false)

    const handleLoadedData = () => {
      setVideoReady(true)
      setDuration(video.duration)
      // If we have an initial seek time, handle it here
      if (seekToTime !== null && seekToTime > 0) {
        video.currentTime = seekToTime
      }
    }

    const handleCanPlay = () => {
      setVideoReady(true)
      setVideoError(null)
    }

    const handleError = (e) => {
      const err = video.error
      console.error('[CCTVVideoPlayer] Video load error:', err)
      // Only set error if video is not already playing
      if (video.readyState < 2) {
        setVideoError(err ? `${err.message || 'Failed to load video'} (Code: ${err.code})` : 'Unknown video error')
        setVideoReady(false)
        setIsPlaying(false)
      }
    }

    video.addEventListener('loadeddata', handleLoadedData)
    video.addEventListener('canplay', handleCanPlay)
    video.addEventListener('error', handleError)

    // Important: Load the new source
    video.load()

    return () => {
      video.removeEventListener('loadeddata', handleLoadedData)
      video.removeEventListener('canplay', handleCanPlay)
      video.removeEventListener('error', handleError)
    }
  }, [videoUrl])
  
  // Handle seekToTime prop changes separately
  useEffect(() => {
    const video = videoRef.current
    if (seekToTime !== null && video && video.readyState >= 1) {
      // Small check to prevent seeking if we are already close (prevents stutter)
      if (Math.abs(video.currentTime - seekToTime) > 0.5) {
        video.currentTime = seekToTime
      }
    }
  }, [seekToTime])

  // Draw detection overlays on canvas - FIXED for real-time tracking
  const drawOverlays = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2) return 

    const ctx = canvas.getContext('2d', { alpha: true })
    const currentVideoTime = video.currentTime

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    const { videoWidth, videoHeight } = video
    if (!videoWidth || !videoHeight) return

    const displayWidth = video.clientWidth
    const displayHeight = video.clientHeight

    // Match canvas to DISPLAYED size
    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth
      canvas.height = displayHeight
    }

    // Calculate scaling to match object-fit: contain (letterboxing)
    const videoAspect = videoWidth / videoHeight
    const containerAspect = displayWidth / displayHeight

    let renderWidth, renderHeight, offsetX, offsetY

    if (videoAspect > containerAspect) {
      renderWidth = displayWidth
      renderHeight = displayWidth / videoAspect
      offsetX = 0
      offsetY = (displayHeight - renderHeight) / 2
    } else {
      renderWidth = displayHeight * videoAspect
      renderHeight = displayHeight
      offsetX = (displayWidth - renderWidth) / 2
      offsetY = 0
    }

    const scaleX = renderWidth / videoWidth
    const scaleY = renderHeight / videoHeight

    // ---------------------------------------------------------
    // TRACKING FIX: Use latest detection per track_id
    // This ensures boxes follow vehicles smoothly
    // ---------------------------------------------------------
    const allDetections = detectionDataRef.current || []
    const latestByTrackId = new Map()
    
    // Build map of latest detections by track_id
    // Detections should be sorted by timestamp, we take the most recent one
    // within a reasonable time window of the current video time
    const TIME_WINDOW = 0.5 // 500ms window
    
    for (const det of allDetections) {
      const detTime = parseFloat(det.timestamp) || parseFloat(det.frame_timestamp) || 0
      const trackId = det.track_id || det.vehicle_id || `det-${det.id || Math.random()}`
      
      // Only consider detections within time window of current playback
      if (Math.abs(detTime - currentVideoTime) <= TIME_WINDOW) {
        const existing = latestByTrackId.get(trackId)
        // Keep the detection closest to current time
        if (!existing || Math.abs(detTime - currentVideoTime) < Math.abs((existing.timestamp || 0) - currentVideoTime)) {
          latestByTrackId.set(trackId, { ...det, timestamp: detTime })
        }
      }
    }

    // If no detections with timestamps, show all detections (for videos without timing data)
    let detectionsToRender = Array.from(latestByTrackId.values())
    
    if (detectionsToRender.length === 0 && allDetections.length > 0) {
      // Fallback: show all detections if no timestamp data available
      detectionsToRender = allDetections.slice(0, 50) // Limit to 50 for performance
    }

    // Draw settings
    ctx.lineWidth = 2
    ctx.font = 'bold 12px sans-serif'
    ctx.textBaseline = 'top'

    for (const detection of detectionsToRender) {
      // ------------------------------------------------------------------
      // CRITICAL FIX: Handle coordinate space metadata
      // AI service now returns bbox in ORIGINAL FRAME SPACE with metadata:
      // - frame_width: Original video frame width
      // - frame_height: Original video frame height  
      // - bbox_coordinate_space: 'original_frame' (vs 'model_space')
      //
      // We need to scale from AI's coordinate space to display canvas
      // ------------------------------------------------------------------
      
      // Handle bbox format: Backend might send {x1,y1...} or [x1,y1...]
      let x1, y1, x2, y2;
      
      if (Array.isArray(detection.bbox)) {
          [x1, y1, x2, y2] = detection.bbox;
      } else if (detection.bounding_box) {
          x1 = detection.bounding_box.x1;
          y1 = detection.bounding_box.y1;
          x2 = detection.bounding_box.x2;
          y2 = detection.bounding_box.y2;
      } else if (detection.bbox && typeof detection.bbox === 'object') {
          x1 = detection.bbox.x1;
          y1 = detection.bbox.y1;
          x2 = detection.bbox.x2;
          y2 = detection.bbox.y2;
      } else {
          continue; // Skip invalid bbox
      }

      // Validate bbox values
      if (x1 == null || y1 == null || x2 == null || y2 == null) continue
      if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2)) continue

      // CRITICAL FIX: Determine coordinate reference frame
      // AI now provides frame_width/frame_height as the coordinate reference
      // These represent the original video frame dimensions the bbox was detected in
      const bboxReferenceWidth = detection.frame_width || videoWidth
      const bboxReferenceHeight = detection.frame_height || videoHeight
      
      // Coordinate space validation
      const coordSpace = detection.bbox_coordinate_space || 'original_frame'
      if (coordSpace !== 'original_frame' && coordSpace !== 'video_native') {
        console.warn(`[CCTVVideoPlayer] Unknown bbox coordinate space: ${coordSpace}, assuming original_frame`)
      }

      // If reference dimensions don't match video native dimensions, we need to scale
      // This handles cases where video was resized or AI processed at different resolution
      let bboxScaleX = 1.0
      let bboxScaleY = 1.0
      
      if (bboxReferenceWidth !== videoWidth || bboxReferenceHeight !== videoHeight) {
        bboxScaleX = videoWidth / bboxReferenceWidth
        bboxScaleY = videoHeight / bboxReferenceHeight
        
        // Log mismatch (once per detection for debugging)
        if (!detection._scalingLoggedOnce) {
          console.log(`[CCTVVideoPlayer] Bbox coordinate scaling needed: ${bboxReferenceWidth}x${bboxReferenceHeight} -> ${videoWidth}x${videoHeight}`)
          detection._scalingLoggedOnce = true
        }
      }

      const { vehicle_type, vehicle_id, track_id, speed, has_violation } = detection
      
      // Scale bbox from reference frame to video native dimensions, then to display canvas
      // Step 1: Scale from AI reference frame to video native dimensions
      const nativeX1 = x1 * bboxScaleX
      const nativeY1 = y1 * bboxScaleY
      const nativeX2 = x2 * bboxScaleX
      const nativeY2 = y2 * bboxScaleY
      
      // Step 2: Scale from video native to display canvas (account for letterboxing)
      const scaledX1 = offsetX + nativeX1 * scaleX
      const scaledY1 = offsetY + nativeY1 * scaleY
      const scaledX2 = offsetX + nativeX2 * scaleX
      const scaledY2 = offsetY + nativeY2 * scaleY
      
      const width = scaledX2 - scaledX1
      const height = scaledY2 - scaledY1

      // Skip if box is too small or invalid
      if (width < 5 || height < 5) continue

      // Determine color based on vehicle type and violation status
      const color = getVehicleColor(vehicle_type, has_violation)
      
      // Draw bounding box
      ctx.strokeStyle = color
      ctx.lineWidth = has_violation ? 3 : 2
      ctx.strokeRect(scaledX1, scaledY1, width, height)

      // Draw label with vehicle type and speed
      if (showLabelsRef.current) {
        const vehicleLabel = (vehicle_type || 'VEH').toUpperCase()
        const idLabel = track_id || vehicle_id || ''
        let labelText = idLabel ? `${vehicleLabel} #${idLabel}` : vehicleLabel
        
        if (showSpeedRef.current && speed != null && speed > 0) {
          labelText += ` | ${Math.round(speed)} km/h`
        }

        const padding = 4
        const textMetrics = ctx.measureText(labelText)
        const textHeight = 14
        const labelWidth = textMetrics.width + (padding * 2)

        // Label background
        ctx.fillStyle = has_violation ? 'rgba(239, 68, 68, 0.9)' : COLORS.labelBg
        ctx.fillRect(scaledX1, scaledY1 - textHeight - padding - 2, labelWidth, textHeight + padding)
        
        // Label text
        ctx.fillStyle = COLORS.text
        ctx.fillText(labelText, scaledX1 + padding, scaledY1 - textHeight - (padding / 2) - 1)
      }
    }
  }, []) 

  // Animation loop - runs continuously for smooth bounding box updates
  useEffect(() => {
    let isActive = true
    
    const animate = () => {
      if (!isActive) return
      drawOverlays()
      animationRef.current = requestAnimationFrame(animate)
    }

    // Start loop immediately
    animate()

    return () => {
      isActive = false
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [drawOverlays])

  return (
    <div ref={containerRef} className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden group">
      {videoUrl ? (
        <>
          <video
            ref={videoRef}
            className="w-full h-full object-contain bg-black"
            onTimeUpdate={() => {
              const video = videoRef.current
              if (video) {
                setCurrentTime(video.currentTime)
                if (onTimeUpdate) onTimeUpdate(video.currentTime)
              }
            }}
            onCanPlay={() => {
              setVideoReady(true)
              setVideoError(null)
            }}
            onLoadedData={() => {
              const video = videoRef.current
              if (video) {
                setDuration(video.duration)
                setVideoReady(true)
              }
            }}
            onEnded={() => setIsPlaying(false)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onError={(e) => {
              const video = videoRef.current
              const err = video?.error
              console.error('[CCTVVideoPlayer] Video error:', err)
              setVideoError(err ? `${err.message || 'Playback error'} (Code: ${err.code})` : 'Unknown video error')
              setVideoReady(false)
              setIsPlaying(false)
            }}
            playsInline
            muted={isMuted}
            crossOrigin="anonymous"
            preload="metadata"
          >
            {/* Explicit source with MIME type for better compatibility */}
            <source src={videoUrl} type={getMimeType(videoUrl)} />
            {/* Fallback source without type */}
            <source src={videoUrl} />
            Your browser does not support the video tag.
          </video>
          
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full pointer-events-none z-10"
          />

          {videoError && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-30">
              <div className="text-center p-6 bg-gray-900 rounded-lg border border-red-500 max-w-md">
                <p className="text-red-500 text-lg font-bold mb-2">Playback Error</p>
                <p className="text-gray-300 font-mono text-sm break-all">{videoError}</p>
              </div>
            </div>
          )}

          {/* Video controls */}
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <input
              type="range"
              min="0"
              max={duration || 100}
              value={currentTime}
              onChange={(e) => {
                const video = videoRef.current
                if (video) {
                  const newTime = parseFloat(e.target.value)
                  video.currentTime = newTime
                  setCurrentTime(newTime)
                }
              }}
              className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer mb-4 accent-blue-500 hover:h-2 transition-all"
              disabled={!videoReady}
            />
            
            <div className="flex items-center justify-between text-white text-sm">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => {
                    const video = videoRef.current
                    if (video) isPlaying ? video.pause() : safePlay(video)
                  }} 
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                  disabled={!videoReady}
                >
                  {isPlaying ? <Pause size={24} /> : <Play size={24} />}
                </button>
                
                <button 
                  onClick={() => {
                    const video = videoRef.current
                    if (video) {
                      video.currentTime = 0
                      safePlay(video)
                    }
                  }} 
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                  disabled={!videoReady}
                >
                  <RotateCcw size={20} />
                </button>
                
                <span className="font-mono text-gray-300 select-none">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
                
                {/* Playback rate */}
                <select
                  value={playbackRate}
                  onChange={(e) => {
                    const newRate = parseFloat(e.target.value)
                    setPlaybackRate(newRate)
                    if (videoRef.current) videoRef.current.playbackRate = newRate
                  }}
                  className="bg-black/40 text-white border border-gray-600 rounded px-2 py-1 text-xs focus:outline-none focus:border-blue-500"
                  disabled={!videoReady}
                >
                  <option value="0.5">0.5x</option>
                  <option value="1">1.0x</option>
                  <option value="1.5">1.5x</option>
                  <option value="2">2.0x</option>
                </select>
              </div>
              
              <div className="flex items-center gap-2">
                <button onClick={() => {
                  const video = videoRef.current
                  if (video) {
                    video.muted = !isMuted
                    setIsMuted(!isMuted)
                  }
                }} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
                
                <button onClick={() => {
                  if (containerRef.current) {
                    if (document.fullscreenElement) document.exitFullscreen()
                    else containerRef.current.requestFullscreen()
                  }
                }} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                  <Maximize size={20} />
                </button>

                {showSettings && (
                  <div className="relative group/settings">
                    <button className="p-2 hover:bg-white/10 rounded-full transition-colors">
                      <Settings size={20} />
                    </button>
                    <div className="absolute bottom-full right-0 mb-2 p-3 bg-gray-900/95 border border-gray-700 text-white rounded-lg shadow-xl opacity-0 group-hover/settings:opacity-100 transition-opacity duration-200 min-w-[150px]">
                      <div className="font-semibold text-xs text-gray-400 mb-2 uppercase tracking-wider">Overlay Settings</div>
                      <label className="flex items-center space-x-2 text-sm whitespace-nowrap py-1 cursor-pointer hover:text-blue-400">
                        <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} className="rounded bg-gray-700 border-gray-500" />
                        <span>Show Labels</span>
                      </label>
                      <label className="flex items-center space-x-2 text-sm whitespace-nowrap py-1 cursor-pointer hover:text-blue-400">
                        <input type="checkbox" checked={showSpeed} onChange={(e) => setShowSpeed(e.target.checked)} className="rounded bg-gray-700 border-gray-500" />
                        <span>Show Speed</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Violation markers on timeline */}
          <div className="absolute bottom-[3.5rem] left-4 right-4 h-2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {violationsRef.current.map((violation, index) => {
               // Calculate position
               const pos = duration > 0 ? (violation.timestamp / duration) * 100 : 0;
               if (pos < 0 || pos > 100) return null;
               
               return (
                <div
                  key={violation.id || index}
                  className="absolute bottom-0 w-1 h-3 bg-red-500 rounded-full pointer-events-auto cursor-pointer hover:h-5 hover:bg-red-400 transition-all shadow-[0_0_5px_rgba(239,68,68,0.8)]"
                  style={{ left: `${pos}%` }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onViolationClick) onViolationClick(violation);
                  }}
                  title={`${formatViolationType(violation.violation_type)} at ${formatTime(violation.timestamp)}`}
                />
              )
            })}
          </div>
        </>
      ) : (
        <div className="text-gray-500 flex flex-col items-center">
             <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-500 mb-2"></div>
             <span>Loading video...</span>
        </div>
      )}
    </div>
  )
})

export default CCTVVideoPlayer

// Utility functions
function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '00:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}
function formatViolationType(type) {
  const labels = {
    red_light: 'Red Light Jump',
    signal_jump: 'Signal Jump',
    wrong_way: 'Wrong Way',
    no_helmet: 'No Helmet',
    no_seatbelt: 'No Seatbelt',
    speed_violation: 'Overspeeding',
    triple_riding: 'Triple Riding',
    lane_violation: 'Lane Violation',
    zebra_crossing: 'Zebra Crossing'
  }
  return labels[type] || type?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Violation'
}