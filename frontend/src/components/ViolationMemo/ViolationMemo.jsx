/**
 * ViolationMemo - Professional Indian E-Challan Design
 * Features: Official UI, Digital Stamp, Image Validation Safety
 * * FIX: Handles Windows paths, Cloudinary URLs, and Localhost paths robustly.
 * * FIX: Proper violation type mapping
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Check, AlertTriangle, MapPin, Calendar, Clock, 
  Camera, FileText, Shield, AlertCircle, Loader2, Upload 
} from 'lucide-react';
import { violationAPI } from '../../services/api';
import { getEvidenceImageUrl, getEvidenceClipUrl } from '../../utils/evidenceHelper';
import toast from 'react-hot-toast';

// Configuration for backend URL
// Ensure this matches your backend port (default 5001)
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

// --- VIOLATION TYPE MAPPING ---
const VIOLATION_TYPE_MAP = {
  'red_light': 'Red Light Jump',
  'signal_jump': 'Signal Jump',
  'wrong_way': 'Wrong Way Driving',
  'no_helmet': 'No Helmet',
  'no_seatbelt': 'No Seatbelt',
  'speed_violation': 'Overspeeding',
  'speeding': 'Overspeeding',
  'overspeeding': 'Overspeeding',
  'triple_riding': 'Triple Riding',
  'lane_violation': 'Lane Violation',
  'illegal_parking': 'Illegal Parking',
  'zebra_crossing': 'Zebra Crossing Violation',
  'parking_violation': 'Parking Violation',
  'no_license_plate': 'No License Plate',
  'mobile_phone_use': 'Mobile Phone Use',
  'other': 'Traffic Violation'
};

const getViolationLabel = (type) => {
  if (!type) return 'Unknown Violation';
  const normalized = type.toLowerCase().trim();
  return VIOLATION_TYPE_MAP[normalized] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};

const ViolationMemo = ({ violation, onClose, onApprove, onReject, userRole }) => {
  const [imageError, setImageError] = useState(false);
  const [evidenceData, setEvidenceData] = useState(null);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [evidenceError, setEvidenceError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const fileInputRef = useRef(null);

  if (!violation) return null;

  // Fetch evidence from backend
  useEffect(() => {
    const fetchEvidence = async () => {
      if (!violation.id) return;
      
      setLoadingEvidence(true);
      setEvidenceError(null);
      
      try {
        const response = await violationAPI.getEvidence(violation.id);
        setEvidenceData(response.data.data);
      } catch (error) {
        console.error('Failed to fetch evidence:', error);
        setEvidenceError(error.response?.data?.message || 'Failed to load evidence');
      } finally {
        setLoadingEvidence(false);
      }
    };

    fetchEvidence();
  }, [violation.id]);

  // Handle file selection
  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    // Validate file count
    if (files.length > 10) {
      toast.error('Maximum 10 files allowed');
      return;
    }

    // Validate file types and sizes
    const validFiles = [];
    for (const file of files) {
      if (!file.type.match(/^(image|video)\//)) {
        toast.error(`${file.name}: Only images and videos allowed`);
        continue;
      }
      if (file.size > 20 * 1024 * 1024) {
        toast.error(`${file.name}: Max file size is 20MB`);
        continue;
      }
      validFiles.push(file);
    }

    setSelectedFiles(validFiles);
  };

  // Handle upload
  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      toast.error('Please select files to upload');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    selectedFiles.forEach(file => formData.append('evidence', file));

    try {
      await violationAPI.uploadEvidence(violation.id, formData);
      toast.success('Evidence uploaded successfully');
      
      // Refresh evidence
      const response = await violationAPI.getEvidence(violation.id);
      setEvidenceData(response.data.data);
      
      // Clear selection
      setSelectedFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error(error.response?.data?.message || 'Failed to upload evidence');
    } finally {
      setUploading(false);
    }
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // 1. NORMALIZE DATA - Backend sends clean shape, minimal mapping needed
  // FIXED: Use evidence helper utility for reliable URL resolution
  const resolvedImageUrl = getEvidenceImageUrl(violation);
  const resolvedClipUrl = getEvidenceClipUrl(violation);
  
  // Debug logging
  console.log('📸 MEMO EVIDENCE:', {
    violationId: violation.id,
    rawImageUrl: violation.evidenceImageUrl,
    resolvedImageUrl,
    rawClipUrl: violation.evidenceClipUrl,
    resolvedClipUrl
  });
  
  const v = {
    // Use resolved URLs from helper (includes cache busting)
    evidencePath: resolvedImageUrl || evidenceData?.frame?.url || violation.cloudinaryFrameUrl,
    clipPath: resolvedClipUrl || evidenceData?.clip?.url || violation.cloudinaryClipUrl,
    confidence: violation.confidence || violation.aiConfidenceScore || 0,
    frameNum: violation.frameNumber,
    type: violation.violation_type || violation.violationType || 'Unknown',
    fine: violation.fineAmount || 500,
    time: violation.violationTime || new Date(),
    // CRITICAL: Use frame_timestamp (primary) or timestamp (fallback), handle null
    frameTimestamp: violation.frame_timestamp ?? violation.frameTimestamp ?? violation.timestamp ?? null,
    location: violation.location || 'Main Junction, City Center',
    explanation: violation.aiExplanation || "Automated detection based on vehicle trajectory.",
    vehicleNo: violation.vehicle_number || violation.detectedVehicleNumber || 'UNKNOWN',
    status: violation.status || 'PENDING'
  };

  // --- DETERMINE ACTION BUTTON STATES ---
  // Status-based rules
  const isAlreadyReviewed = v.status === 'approved' || v.status === 'rejected';
  const hasNoEvidence = !v.evidencePath && !v.clipPath && !loadingEvidence;
  
  // Disable "Issue Challan" if: no evidence OR already reviewed
  const issueChallanDisabled = hasNoEvidence || isAlreadyReviewed || imageError || loadingEvidence;
  
  // Disable "Reject" if: already reviewed
  const rejectDisabled = isAlreadyReviewed;
  
  // Get properly formatted violation label
  const violationLabel = getViolationLabel(v.type);

  // 2. HELPER FUNCTIONS
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (timestamp) => {
    try {
      return new Date(timestamp).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'long', year: 'numeric'
      });
    } catch (e) { return 'Invalid Date'; }
  };

  const formatTime = (timestamp) => {
    try {
      return new Date(timestamp).toLocaleTimeString('en-IN', {
        hour: '2-digit', minute: '2-digit', hour12: true
      });
    } catch (e) { return '--:--'; }
  };

  // Helper: Detect file type
  const getFileType = (url) => {
    if (!url) return null;
    const ext = url.toLowerCase().split('.').pop();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'image';
    if (['mp4', 'avi', 'mov', 'webm', 'mkv'].includes(ext)) return 'video';
    return 'unknown';
  };

  const evidenceFileType = getFileType(v.evidencePath);
  const hasEvidence = v.evidencePath && !imageError;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-5xl rounded-xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh] border border-slate-200">
        
        {/* === LEFT SIDE: EVIDENCE PANEL === */}
        <div className="w-full md:w-3/5 bg-gradient-to-br from-slate-50 to-slate-100 flex flex-col relative overflow-hidden">
          
          {/* Evidence Container */}
          <div className="flex-1 flex items-center justify-center p-6 overflow-auto">
            {loadingEvidence ? (
              // Loading State
              <div className="flex flex-col items-center justify-center gap-4 text-center py-12">
                <Loader2 size={48} className="text-blue-600 animate-spin" />
                <div>
                  <h4 className="font-semibold text-slate-900">Loading Evidence...</h4>
                  <p className="text-sm text-slate-600 mt-1">
                    Fetching violation evidence from server
                  </p>
                </div>
              </div>
            ) : evidenceError ? (
              // Error State
              <div className="flex flex-col items-center justify-center gap-4 text-center py-12 px-6">
                <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertTriangle size={48} className="text-red-600" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Evidence Load Failed</h4>
                  <p className="text-sm text-red-600 mt-1">{evidenceError}</p>
                </div>
              </div>
            ) : hasEvidence ? (
              <div className="w-full h-full flex items-center justify-center">
                {evidenceFileType === 'image' ? (
                  // Image Preview
                  <img 
                    src={v.evidencePath}
                    alt="Violation Evidence" 
                    className="w-full h-full object-contain rounded-lg shadow-sm"
                    onError={(e) => {
                      console.error("Image Load Error:", e.target.src);
                      setImageError(true);
                    }}
                  />
                ) : evidenceFileType === 'video' ? (
                  // Video Preview
                  <video 
                    src={v.evidencePath}
                    controls
                    className="w-full h-full object-contain rounded-lg shadow-sm max-h-[600px]"
                    onError={(e) => {
                      console.error("Video Load Error:", e.currentTarget.src);
                      setImageError(true);
                    }}
                  >
                    Your browser does not support the video tag.
                  </video>
                ) : (
                  // Unknown file type
                  <div className="flex flex-col items-center gap-4 text-center">
                    <div className="w-20 h-20 bg-slate-200 rounded-lg flex items-center justify-center">
                      <FileText size={40} className="text-slate-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900">File Preview Unavailable</h4>
                      <p className="text-sm text-slate-600 mt-1">
                        This file type cannot be previewed in the browser.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // Empty State
              <div className="flex flex-col items-center justify-center gap-4 text-center py-12 px-6">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-sm border-2 border-slate-200">
                  <Camera size={48} className="text-slate-400" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-900">No Evidence Available</h3>
                  <p className="text-sm text-slate-600 mt-2 max-w-sm">
                    Evidence image or video has not been uploaded for this violation yet.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Evidence Metadata Bar */}
          <div className="border-t border-slate-200 bg-white p-4 space-y-3">
            
            {/* Row 1: File Info & Confidence */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1">
                {/* File Type Badge */}
                {hasEvidence && !loadingEvidence && (
                  <div className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full uppercase tracking-wide">
                    {evidenceFileType === 'image' ? '📷 Image' : '🎥 Video'}
                  </div>
                )}
                {/* Camera ID */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Camera ID:</span>
                  <span className="text-sm font-mono font-bold text-slate-900">
                    {violation.cameraId || 'CCTV-001'}
                  </span>
                </div>
              </div>
              
              {/* AI Confidence */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Confidence:</span>
                <div className={`px-3 py-1 rounded-full text-xs font-bold text-white ${
                  v.confidence >= 80 
                    ? 'bg-green-600' 
                    : v.confidence >= 60
                    ? 'bg-amber-600'
                    : 'bg-red-600'
                }`}>
                  {Math.round(v.confidence)}%
                </div>
              </div>
            </div>

            {/* Row 2: Frame/Timestamp Info */}
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Frame:</span>
                <span className="text-sm font-mono font-bold text-slate-900">
                  {v.frameNum || 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Timestamp:</span>
                <span className="text-sm font-mono font-bold text-slate-900">
                  {v.frameTimestamp !== null && v.frameTimestamp > 0 
                    ? `${Math.floor(v.frameTimestamp / 60)}:${Math.floor(v.frameTimestamp % 60).toString().padStart(2, '0')}` 
                    : 'N/A'}
                </span>
              </div>
              {/* Evidence Upload Time */}
              {evidenceData?.metadata && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Uploaded:</span>
                  <span className="text-sm font-mono font-bold text-slate-900">
                    {new Date(evidenceData.metadata[Object.keys(evidenceData.metadata)[0]]?.uploadedAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              )}
            </div>

            {/* Error State Info */}
            {imageError && (
              <div className="flex items-start gap-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-xs">
                <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                <span>Evidence file could not be loaded. The file may be missing or corrupted.</span>
              </div>
            )}

            {/* Police Upload Section */}
            {userRole === 'police' && status !== 'approved' && status !== 'rejected' && (
              <div className="border-t border-slate-200 pt-3 mt-3 space-y-3">
                <div className="flex items-center gap-2 mb-2">
                  <Upload size={16} className="text-blue-600" />
                  <span className="text-sm font-semibold text-slate-700">Upload Additional Evidence</span>
                </div>

                {/* File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="evidence-upload"
                />
                
                {selectedFiles.length === 0 ? (
                  <label 
                    htmlFor="evidence-upload"
                    className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <Upload size={20} className="text-slate-500" />
                    <span className="text-sm text-slate-600">
                      Click to select files (images or videos)
                    </span>
                  </label>
                ) : (
                  <div className="space-y-2">
                    {/* Selected Files List */}
                    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 max-h-32 overflow-y-auto">
                      {selectedFiles.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <FileText size={14} className="text-slate-500 flex-shrink-0" />
                            <span className="truncate font-medium text-slate-700">{file.name}</span>
                          </div>
                          <span className="text-slate-500 ml-2">{formatFileSize(file.size)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <button
                        onClick={handleUpload}
                        disabled={uploading}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                      >
                        {uploading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload size={16} />
                            Upload {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''}
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => {
                          setSelectedFiles([]);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        disabled={uploading}
                        className="px-4 py-2 bg-slate-200 hover:bg-slate-300 disabled:bg-slate-100 text-slate-700 rounded-lg text-sm font-semibold transition-colors"
                      >
                        Clear
                      </button>
                    </div>

                    {/* Helper Text */}
                    <p className="text-xs text-slate-500 italic">
                      Max 10 files, 20MB each. Supported: images and videos.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>


        {/* === RIGHT SIDE: OFFICIAL MEMO === */}
        <div className="w-full md:w-2/5 flex flex-col bg-slate-50 relative">
          
          {/* Digital Stamp Effect */}
          <div className="absolute top-20 right-8 pointer-events-none opacity-10 z-0">
             <div className="border-4 border-slate-900 w-32 h-32 rounded-full flex items-center justify-center transform -rotate-12">
                <div className="text-center font-bold text-slate-900 text-xs">
                  OFFICIAL<br/>CHALLAN<br/>GENERATED
                </div>
             </div>
          </div>

          {/* Official Header */}
          <div className="bg-white p-6 border-b-4 border-blue-900 shadow-sm z-10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center shadow-sm text-white">
                 <Shield size={24} fill="currentColor" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 uppercase tracking-tight">E-Challan Notice</h2>
                <p className="text-xs font-bold text-blue-800 tracking-wider uppercase">Traffic Police Department</p>
              </div>
              <button onClick={onClose} className="ml-auto text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
          </div>

          {/* Scrollable Details */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 z-10 relative">
            
            {/* Fine Box */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-red-500"></div>
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Violation Detected</p>
                  <h3 className="text-2xl font-bold text-slate-900 capitalize leading-tight">
                    {violationLabel}
                  </h3>
                  {v.frameTimestamp !== null && v.frameTimestamp > 0 ? (
                    <p className="text-xs text-slate-500 mt-1 font-mono">
                      at {Math.floor(v.frameTimestamp / 60)}:{Math.floor(v.frameTimestamp % 60).toString().padStart(2, '0')} in video
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 mt-1 font-mono">
                      Timestamp: N/A
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Fine Amount</p>
                  <p className="text-2xl font-extrabold text-red-600">{formatCurrency(v.fine)}</p>
                </div>
              </div>
            </div>

            {/* Vehicle Details */}
            <div className="bg-slate-200/50 rounded-lg p-4 border border-slate-200 flex justify-between items-center">
               <div className="flex items-center gap-3">
                  <div className="bg-white p-2 rounded shadow-sm">
                    <FileText size={20} className="text-slate-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase">Vehicle Number</p>
                    <p className="text-lg font-mono font-bold text-slate-900">{v.vehicleNo}</p>
                  </div>
               </div>
               <div className="text-right">
                  <span className="bg-white px-2 py-1 rounded text-xs font-bold border border-slate-300 text-slate-600">
                    {v.status.toUpperCase()}
                  </span>
               </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm">
              <div className="flex items-start gap-2">
                <Calendar size={16} className="text-blue-600 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500 font-bold">DATE</p>
                  <p className="text-slate-800 font-medium">{formatDate(v.time)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock size={16} className="text-blue-600 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500 font-bold">TIME</p>
                  <p className="text-slate-800 font-medium">{formatTime(v.time)}</p>
                </div>
              </div>
              <div className="col-span-2 flex items-start gap-2 pt-2 border-t border-slate-200">
                <MapPin size={16} className="text-blue-600 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500 font-bold">LOCATION</p>
                  <p className="text-slate-800 font-medium">{v.location}</p>
                </div>
              </div>
            </div>

            {/* AI Explanation */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-sm">
              <p className="text-blue-800 font-semibold mb-1 flex items-center gap-1">
                <AlertCircle size={14} /> AI Analysis
              </p>
              <p className="text-slate-600 leading-relaxed italic">
                "{v.explanation}"
              </p>
            </div>
          </div>

          {/* Action Footer */}
          <div className="p-5 bg-white border-t border-slate-200 z-20">
            
            {/* Already Reviewed Badge */}
            {isAlreadyReviewed && (
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white bg-blue-600 p-3 rounded-lg border border-blue-700 shadow-sm">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>✓ This violation has already been reviewed ({v.status.toUpperCase()})</span>
              </div>
            )}

            {/* No Evidence Warning */}
            {hasNoEvidence && !isAlreadyReviewed && (
              <div className="mb-3 flex items-center gap-2 text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
                <AlertTriangle size={14} />
                <span>Evidence not available. Challan cannot be issued without proof.</span>
              </div>
            )}

            {/* Missing Image Error */}
            {imageError && !isAlreadyReviewed && (
              <div className="mb-3 flex items-center gap-2 text-xs text-red-600 bg-red-50 p-2 rounded border border-red-100">
                <AlertTriangle size={14} />
                <span>Cannot issue challan: Evidence image is missing or unavailable.</span>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => !rejectDisabled && onReject && onReject(violation)}
                disabled={rejectDisabled}
                title={rejectDisabled ? "This violation has already been reviewed" : "Reject this violation"}
                className={`flex items-center justify-center gap-2 px-4 py-3 border rounded-lg font-bold uppercase text-sm tracking-wide transition-colors
                  ${rejectDisabled 
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed shadow-none' 
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 cursor-pointer'
                  }`}
              >
                <X size={18} />
                Reject
              </button>
              
              <button 
                onClick={() => !issueChallanDisabled && onApprove && onApprove(violation)}
                disabled={issueChallanDisabled || !v.evidencePath}
                title={
                  !v.evidencePath 
                    ? "Evidence is required to issue challan - upload evidence first"
                    : isAlreadyReviewed 
                    ? "This violation has already been reviewed" 
                    : hasNoEvidence 
                    ? "Evidence required to issue challan"
                    : imageError
                    ? "Evidence image is unavailable"
                    : "Approve and Issue Challan"
                }
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-white font-bold uppercase text-sm tracking-wide shadow-lg transition-all
                  ${issueChallanDisabled 
                    ? 'bg-slate-300 cursor-not-allowed text-slate-500 shadow-none' 
                    : 'bg-blue-900 hover:bg-blue-800 active:scale-[0.98] shadow-blue-900/30 cursor-pointer'
                  }`}
              >
                <Check size={18} />
                Issue Challan
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ViolationMemo;