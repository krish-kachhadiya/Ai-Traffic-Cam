import { useState, useCallback, useEffect } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useDropzone } from 'react-dropzone'
import { useNavigate } from 'react-router-dom'
import { videoAPI, violationAPI } from '../../services/api'
import {
  Upload,
  Video,
  X,
  MapPin,
  Camera,
  Loader,
  CheckCircle,
  AlertTriangle,
  Settings,
  Play,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'

function VideoUpload() {
  const navigate = useNavigate()
  const [files, setFiles] = useState([])
  const [uploadProgress, setUploadProgress] = useState({})
  const [processingStatus, setProcessingStatus] = useState({})
  const [videoIds, setVideoIds] = useState({})
  const [settings, setSettings] = useState({
    location: '',
    cameraId: '',
    latitude: '',
    longitude: '',
  })

  // File upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file) => {
      const formData = new FormData()
      formData.append('video', file)
      formData.append('location', settings.location)
      formData.append('cameraId', settings.cameraId)
      if (settings.latitude) formData.append('latitude', settings.latitude)
      if (settings.longitude) formData.append('longitude', settings.longitude)

      const response = await videoAPI.uploadVideo(formData, {
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          setUploadProgress(prev => ({ ...prev, [file.name]: progress }))
        },
      })

      return { fileName: file.name, data: response.data.data }
    },
    onSuccess: ({ fileName, data }) => {
      const videoId = data.video?.id
      if (videoId) {
        setVideoIds(prev => ({ ...prev, [fileName]: videoId }))
        setProcessingStatus(prev => ({ ...prev, [fileName]: 'processing' }))
        toast.success(`${fileName} uploaded! AI processing started.`)
        
        // Poll for processing status
        pollVideoStatus(fileName, videoId)
      }
    },
    onError: (error, file) => {
      setProcessingStatus(prev => ({ ...prev, [file.name]: 'error' }))
      toast.error(`Failed to upload ${file.name}: ${error.response?.data?.message || 'Unknown error'}`)
    },
  })

  // Poll video processing status - NO CLIENT-SIDE TIMEOUT
  // Uses lightweight status endpoint to reduce backend DB load
  const pollVideoStatus = async (fileName, videoId) => {
    const poll = async () => {
      try {
        // Use lightweight status check instead of full video fetch
        const response = await videoAPI.getVideoStatus(videoId)
        const data = response?.data?.data
        const status = data?.processingStatus
        
        if (status === 'completed') {
          setProcessingStatus(prev => ({ ...prev, [fileName]: 'completed' }))
          toast.success(`${fileName} processed! Found ${data.violationsDetected || 0} violation(s).`)
          // Auto-navigate to video analysis page
          navigate(`/police/videos/${videoId}`)
          return
        } else if (status === 'failed' || status === 'invalid_video') {
          setProcessingStatus(prev => ({ ...prev, [fileName]: 'error' }))
          toast.error(`${fileName} processing failed: ${data?.processingError || 'Unknown error'}`)
          return
        }
        
        // Continue polling while pending, queued, or processing
        // NO timeout - trust the backend to eventually return completed or failed
        if (status === 'pending' || status === 'queued' || status === 'processing') {
          setTimeout(poll, 3000) // Poll every 3 seconds
        } else {
          // Unknown status - keep polling
          setTimeout(poll, 5000)
        }
      } catch (error) {
        console.error('Error polling video status:', error)
        // Network error - retry after longer delay
        setTimeout(poll, 10000)
      }
    }
    
    setTimeout(poll, 2000) // Start polling after 2 seconds
  }

  // Dropzone config
  const onDrop = useCallback((acceptedFiles) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file),
    }))
    setFiles(prev => [...prev, ...newFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.mov', '.avi', '.mkv', '.webm'],
    },
    maxSize: 500 * 1024 * 1024, // 500MB
    maxFiles: 10,
  })

  const removeFile = (index) => {
    setFiles(prev => {
      const newFiles = [...prev]
      URL.revokeObjectURL(newFiles[index].preview)
      newFiles.splice(index, 1)
      return newFiles
    })
  }

  const uploadAllFiles = () => {
    if (!settings.location) {
      toast.error('Please enter a location')
      return
    }

    files.forEach(({ file }) => {
      if (getFileStatus(file.name) === 'pending') {
        uploadMutation.mutate(file)
      }
    })
  }

  const getFileStatus = (fileName) => {
    if (processingStatus[fileName] === 'completed') return 'completed'
    if (processingStatus[fileName] === 'processing') return 'processing'
    if (processingStatus[fileName] === 'queued') return 'processing' // Treat queued as processing for UI
    if (processingStatus[fileName] === 'error') return 'error'
    // REMOVED: timeout status - we no longer have client-side timeouts
    if (uploadProgress[fileName] === 100) return 'uploaded'
    if (uploadProgress[fileName] > 0) return 'uploading'
    return 'pending'
  }

  const formatFileSize = (bytes) => {
    if (bytes >= 1024 * 1024 * 1024) return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
    return (bytes / 1024).toFixed(2) + ' KB'
  }

  const viewViolations = (fileName) => {
    const videoId = videoIds[fileName]
    if (videoId) {
      navigate(`/police/violations?videoId=${videoId}`)
    }
  }

  const viewAnalysis = (fileName) => {
    const videoId = videoIds[fileName]
    if (videoId) {
      navigate(`/police/videos/${videoId}`)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Traffic Video</h1>
        <p className="text-gray-500">Upload traffic camera footage for AI-powered violation detection</p>
      </div>

      {/* Upload Settings */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Settings className="w-5 h-5 text-gray-500" />
          <h2 className="text-lg font-semibold text-gray-900">Upload Settings</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Location *</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={settings.location}
                onChange={(e) => setSettings({ ...settings, location: e.target.value })}
                className="input pl-10"
                placeholder="e.g., MG Road Junction, Bengaluru"
              />
            </div>
          </div>

          <div>
            <label className="label">Camera ID</label>
            <div className="relative">
              <Camera className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={settings.cameraId}
                onChange={(e) => setSettings({ ...settings, cameraId: e.target.value })}
                className="input pl-10"
                placeholder="e.g., CAM-001"
              />
            </div>
          </div>

          <div>
            <label className="label">Latitude (optional)</label>
            <input
              type="number"
              step="any"
              value={settings.latitude}
              onChange={(e) => setSettings({ ...settings, latitude: e.target.value })}
              className="input"
              placeholder="e.g., 12.9716"
            />
          </div>

          <div>
            <label className="label">Longitude (optional)</label>
            <input
              type="number"
              step="any"
              value={settings.longitude}
              onChange={(e) => setSettings({ ...settings, longitude: e.target.value })}
              className="input"
              placeholder="e.g., 77.5946"
            />
          </div>
        </div>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
          isDragActive
            ? 'border-primary-500 bg-primary-50'
            : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
        }`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
            isDragActive ? 'bg-primary-100' : 'bg-gray-100'
          }`}>
            <Upload className={`w-8 h-8 ${isDragActive ? 'text-primary-600' : 'text-gray-400'}`} />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-1">
            {isDragActive ? 'Drop videos here' : 'Drag & drop video files'}
          </h3>
          <p className="text-gray-500 mb-4">or click to browse files</p>
          <p className="text-sm text-gray-400">
            Supported formats: MP4, MOV, AVI, MKV, WebM (max 500MB each)
          </p>
        </div>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="card">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Files to Upload ({files.length})
            </h2>
            <button
              onClick={() => setFiles([])}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Clear All
            </button>
          </div>

          <div className="divide-y divide-gray-100">
            {files.map(({ file, preview }, index) => {
              const status = getFileStatus(file.name)
              
              return (
                <div key={index} className="p-4">
                  <div className="flex items-center gap-4">
                    {/* Video Thumbnail */}
                    <div className="relative w-24 h-16 bg-gray-900 rounded-lg overflow-hidden flex-shrink-0">
                      <video
                        src={preview}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <Play className="w-6 h-6 text-white" />
                      </div>
                    </div>

                    {/* File Info */}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 truncate">{file.name}</h4>
                      <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                        <span>{formatFileSize(file.size)}</span>
                        <span>•</span>
                        <span>{file.type.split('/')[1]?.toUpperCase() || 'VIDEO'}</span>
                      </div>

                      {/* Progress Bar */}
                      {(status === 'uploading' || status === 'uploaded' || status === 'processing') && (
                        <div className="mt-2">
                          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                status === 'processing' ? 'bg-yellow-500 animate-pulse' : 'bg-primary-500'
                              }`}
                              style={{ width: `${uploadProgress[file.name] || 0}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Status */}
                    <div className="flex items-center gap-2">
                      {status === 'pending' && (
                        <span className="text-sm text-gray-500">Ready</span>
                      )}
                      {status === 'uploading' && (
                        <span className="text-sm text-primary-600 flex items-center gap-1">
                          <Loader className="w-4 h-4 animate-spin" />
                          {uploadProgress[file.name]}%
                        </span>
                      )}
                      {status === 'uploaded' && (
                        <span className="text-sm text-blue-600 flex items-center gap-1">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Processing...
                        </span>
                      )}
                      {status === 'processing' && (
                        <span className="text-sm text-yellow-600 flex items-center gap-1">
                          <Loader className="w-4 h-4 animate-spin" />
                          AI Analyzing
                        </span>
                      )}
                      {status === 'completed' && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => viewAnalysis(file.name)}
                            className="text-sm text-primary-600 flex items-center gap-1 hover:text-primary-700"
                          >
                            <Video className="w-4 h-4" />
                            View Analysis
                          </button>
                          <button
                            onClick={() => viewViolations(file.name)}
                            className="text-sm text-green-600 flex items-center gap-1 hover:text-green-700"
                          >
                            <CheckCircle className="w-4 h-4" />
                            Violations
                          </button>
                        </div>
                      )}
                      {status === 'error' && (
                        <span className="text-sm text-red-600 flex items-center gap-1">
                          <AlertTriangle className="w-4 h-4" />
                          Failed
                        </span>
                      )}
                    </div>

                    {/* Remove Button */}
                    {status === 'pending' && (
                      <button
                        onClick={() => removeFile(index)}
                        className="p-2 text-gray-400 hover:text-red-500"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Upload Button */}
          <div className="p-4 border-t border-gray-100 bg-gray-50">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Total: {files.length} file(s), {formatFileSize(files.reduce((acc, { file }) => acc + file.size, 0))}
              </p>
              <button
                onClick={uploadAllFiles}
                disabled={uploadMutation.isPending || files.every(({ file }) => getFileStatus(file.name) !== 'pending')}
                className="btn-primary disabled:opacity-50"
              >
                {uploadMutation.isPending ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin mr-2" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload All
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Processing Info */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">How AI Processing Works</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Upload className="w-6 h-6 text-primary-600" />
            </div>
            <h4 className="font-medium text-gray-900 mb-1">1. Upload</h4>
            <p className="text-sm text-gray-500">
              Upload traffic camera footage from any location
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Video className="w-6 h-6 text-yellow-600" />
            </div>
            <h4 className="font-medium text-gray-900 mb-1">2. AI Analysis</h4>
            <p className="text-sm text-gray-500">
              YOLO model detects vehicles and violations
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <h4 className="font-medium text-gray-900 mb-1">3. Review & Approve</h4>
            <p className="text-sm text-gray-500">
              Review detected violations and generate challans
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default VideoUpload
