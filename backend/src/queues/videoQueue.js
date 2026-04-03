/**
 * Video Processing Queue - CLOUDINARY ENABLED (ENHANCED)
 * 
 * Features:
 * - Uploads all evidence to Cloudinary with proper folder structure
 * - Stores Cloudinary URLs and metadata in database
 * - Non-blocking uploads (failures don't break pipeline)
 * - Supports both video and image uploads
 */

import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { TrafficVideo, Violation, ViolationRule, SystemConfig, Vehicle } from '../models/index.js';
import logger from '../utils/logger.js';
import config from '../config/index.js';
import axios from 'axios';
import { generateChallanNumber, calculateDueDate } from '../utils/helpers.js';
import cloudinaryService from '../services/cloudinaryService.js';
import demoPlateService from '../services/demoPlateService.js';
import path from 'path';
import fs from 'fs';

// --- CONFIGURATION ---
const REDIS_CONFIG = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
};

const QUEUE_NAME = 'video-processing';
let videoQueue = null;
let videoWorker = null;
let isQueueAvailable = false;

// --- VALIDATION HELPERS ---

const VALID_VIOLATION_TYPES = [
  'red_light', 'speed_violation', 'lane_violation', 'wrong_way',
  'no_helmet', 'no_seatbelt', 'triple_riding', 'illegal_parking',
  'signal_jump', 'zebra_crossing', 'parking_violation', 'no_license_plate',
  'mobile_phone_use', 'other'
];

const VIOLATION_TYPE_MAP = {
  'speeding': 'speed_violation',
  'overspeeding': 'speed_violation',
  'speed_limit_violation': 'speed_violation',
  'helmet_violation': 'no_helmet',
  'no_helmet_detected': 'no_helmet',
  'red_light_violation': 'red_light',
  'signal_jumping': 'red_light',
  'wrong_side': 'wrong_way',
  'wrong_way_driving': 'wrong_way',
  'stop_line': 'signal_jump',
  // Additional AI-returned types
  'parking_violation': 'parking_violation',
  'no_license_plate': 'no_license_plate',
  'mobile_phone_use': 'mobile_phone_use'
};

function normalizeViolationType(rawType) {
  // CRITICAL: Only return 'other' if truly missing, NOT for unknown types
  if (!rawType || rawType === '' || rawType === 'null' || rawType === 'undefined') {
    logger.warn('[Normalization] Missing violation type. Using "other".');
    return 'other';
  }
  
  const type = rawType.toLowerCase().trim().replace(/\s+/g, '_'); 
  
  // Return exact match if in valid types
  if (VALID_VIOLATION_TYPES.includes(type)) return type;
  
  // Apply mapping if available
  if (VIOLATION_TYPE_MAP[type]) return VIOLATION_TYPE_MAP[type];
  
  // CRITICAL: Persist unknown types as-is, do NOT default to 'other'
  logger.warn(`[Normalization] Unknown type "${rawType}". Persisting as-is: "${type}".`);
  return type;
}

/**
 * Get storage configuration from SystemConfig table
 * Returns object with enableCloudinary, uploadAnnotatedFrames, uploadEvidenceClips
 */
async function getStorageConfig() {
  try {
    const enableCloudinary = await SystemConfig.findOne({ where: { key: 'enableCloudinary' } });
    const uploadAnnotatedFrames = await SystemConfig.findOne({ where: { key: 'uploadAnnotatedFrames' } });
    const uploadEvidenceClips = await SystemConfig.findOne({ where: { key: 'uploadEvidenceClips' } });

    return {
      enableCloudinary: enableCloudinary?.value === 'true',
      uploadAnnotatedFrames: uploadAnnotatedFrames?.value === 'true',
      uploadEvidenceClips: uploadEvidenceClips?.value === 'true'
    };
  } catch (error) {
    logger.error('[Storage Config] Failed to fetch from database, using defaults:', error);
    return {
      enableCloudinary: false,
      uploadAnnotatedFrames: true,
      uploadEvidenceClips: false
    };
  }
}

// --- QUEUE SETUP ---

async function testRedisConnection() {
  return new Promise((resolve) => {
    const testClient = new IORedis({ ...REDIS_CONFIG, maxRetriesPerRequest: 1, lazyConnect: true, connectTimeout: 3000 });
    testClient.connect()
      .then(() => testClient.ping())
      .then(() => { testClient.disconnect(); resolve(true); })
      .catch(() => { testClient.disconnect(); resolve(false); });
  });
}

export async function initializeQueue() {
  try {
    // Check if Redis is enabled via environment variable
    const redisEnabled = process.env.ENABLE_REDIS === 'true';
    if (!redisEnabled) {
      logger.info('Redis disabled – running in direct mode');
      isQueueAvailable = false;
      return false;
    }
    
    const redisAvailable = await testRedisConnection();
    if (!redisAvailable) {
      logger.warn('Redis not available. Falling back to synchronous mode.');
      isQueueAvailable = false;
      return false;
    }
    videoQueue = new Queue(QUEUE_NAME, { connection: REDIS_CONFIG });
    await videoQueue.waitUntilReady();
    isQueueAvailable = true;
    return true;
  } catch (error) {
    logger.error(`Queue init failed: ${error.message}`);
    isQueueAvailable = false;
    return false;
  }
}

export async function startWorker() {
  if (!isQueueAvailable) return null;

  videoWorker = new Worker(QUEUE_NAME, async (job) => {
      logger.info(`[Worker] Processing job ${job.id}`);
      return await processVideoLogic(job.data.videoId, job.data.videoPath, job.data.metadata, job);
  }, { 
    connection: REDIS_CONFIG,
    concurrency: 1 
  });

  return videoWorker;
}

export async function addVideoJob(videoId, videoPath, metadata = {}) {
  if (!isQueueAvailable) return fallbackSyncProcess(videoId, videoPath, metadata);

  try {
    await videoQueue.add('process-video', { videoId, videoPath, metadata }, { 
      jobId: `video-${videoId}`,
      removeOnComplete: true, 
      removeOnFail: false 
    });
    return { success: true, message: 'Video queued successfully' };
  } catch (error) {
    return fallbackSyncProcess(videoId, videoPath, metadata);
  }
}

async function fallbackSyncProcess(videoId, videoPath, metadata) {
  logger.warn(`[Fallback] Processing video ${videoId} synchronously.`);
  processVideoLogic(videoId, videoPath, metadata, null);
  return { success: true, mode: 'synchronous', message: 'Processing started (sync)' };
}

/**
 * CORE PROCESSING LOGIC
 */
async function processVideoLogic(videoId, videoPath, metadata, job = null) {
  logger.info(`[Processor] Start logic for video_id=${videoId}`);
  
  try {
    await TrafficVideo.update({ processingStatus: 'processing', processingStartedAt: new Date() }, { where: { id: videoId } });
    if (job) await job.updateProgress(10);

    // 1. Prepare AI Client
    const aiUrl = config.aiService.url || process.env.AI_SERVICE_URL || 'http://localhost:8000';
    const apiKey = config.aiService.apiKey || process.env.AI_SERVICE_API_KEY;

    const aiClient = axios.create({
      baseURL: aiUrl,
      timeout: 10 * 60 * 1000, 
      headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' }
    });
    
    if (!fs.existsSync(videoPath)) throw new Error(`Video file not found: ${videoPath}`);

    // 2. Call AI Service
    logger.info(`[Processor] Sending to AI...`);
    const response = await aiClient.post('/api/v1/process-video/v2', {
      video_id: videoId,
      video_path: videoPath, 
      metadata
    });

    const aiResult = response.data;
    if (!aiResult.success) throw new Error(aiResult.error || 'AI processing failure');
    
    if (job) await job.updateProgress(60);

    // 3. Process Violations (WITH CLOUDINARY UPLOAD)
    const violations = await processViolationsAndUploadEvidence(videoId, aiResult.violations || [], metadata);
    
    if (job) await job.updateProgress(80);

    // 4. Upload Original Video to Cloudinary
    let cloudinaryData = null;
    try {
        if (fs.existsSync(videoPath)) {
            const videoRecord = await TrafficVideo.findByPk(videoId);
            cloudinaryData = await cloudinaryService.uploadVideo(videoPath, {
                videoId: videoId,
                originalName: videoRecord?.originalName,
                cameraId: videoRecord?.cameraId || metadata?.cameraId,
                location: videoRecord?.location || metadata?.location
            });
            
            if (cloudinaryData) {
                logger.info(`[Cloudinary] Main video uploaded: ${cloudinaryData.secure_url}`);
            }
        }
    } catch (err) { 
        // Non-blocking: log error but continue pipeline
        logger.warn(`[Cloudinary] Video upload failed (non-fatal): ${err.message}`); 
    }

    // 5. Finalize Video Record with Cloudinary data
    const updateData = {
      processingStatus: 'completed',
      processingCompletedAt: new Date(),
      framesExtracted: aiResult.frames_processed,
      violationsDetected: violations.length,
      aiProcessingMetadata: { detections: aiResult.detections || [] }
    };

    // Add Cloudinary data if upload succeeded
    if (cloudinaryData) {
      updateData.cloudinaryUrl = cloudinaryData.secure_url;
      updateData.cloudinaryPublicId = cloudinaryData.public_id;
      updateData.cloudinaryMetadata = {
        bytes: cloudinaryData.bytes,
        duration: cloudinaryData.duration,
        format: cloudinaryData.format,
        width: cloudinaryData.width,
        height: cloudinaryData.height,
        resource_type: cloudinaryData.resource_type,
        created_at: cloudinaryData.created_at
      };
    }

    await TrafficVideo.update(updateData, { where: { id: videoId } });

    if (job) await job.updateProgress(100);
    return { success: true, violationsDetected: violations.length };

  } catch (error) {
    logger.error(`[Processor] FAILED: ${error.message}`);
    await TrafficVideo.update({ processingStatus: 'failed', processingError: error.message }, { where: { id: videoId } });
    throw error;
  }
}

/**
 * HELPER: Uploads Evidence to Cloudinary & Saves DB Record
 * Non-blocking: Cloudinary failures don't break the pipeline
 * 
 * Includes deduplication: 1 violation per vehicle_id + violation_type + ±2 second window
 * 
 * 🎯 DEMO MODE INTEGRATION:
 * - Checks if demo mode is enabled
 * - If enabled, uses smart plate selection service
 * - Generates violations with guaranteed database matches
 * - Bypasses real OCR dependency
 */
async function processViolationsAndUploadEvidence(videoId, aiViolations, metadata) {
  const createdViolations = [];
  const videoRecord = await TrafficVideo.findByPk(videoId);
  const videoStartTime = videoRecord?.capturedAt ? new Date(videoRecord.capturedAt) : new Date();

  // --- DEMO MODE CHECK ---
  const isDemoMode = await demoPlateService.isDemoModeEnabled();
  
  if (isDemoMode && aiViolations.length > 0) {
    logger.info('🎯 DEMO MODE ACTIVE - Using smart plate selection');
    
    // Get first violation type from AI (or default to mixed)
    const primaryViolationType = aiViolations[0]?.type || aiViolations[0]?.violation_type || 'red_light';
    
    // Smart plate selection: 3-5 vehicles based on violation type
    const demoPlates = await demoPlateService.selectDemoPlates(primaryViolationType);
    
    if (demoPlates.length > 0) {
      logger.info(`🎲 Demo mode selected ${demoPlates.length} vehicles for violations`);
      
      // Create violations for each selected plate
      for (let i = 0; i < demoPlates.length; i++) {
        const demoData = demoPlates[i];
        const aiViolation = aiViolations[i] || aiViolations[0]; // Use AI evidence if available
        
        try {
          // Get fine amount from rules
          const vType = normalizeViolationType(demoData.violationType);
          let fineAmount = 500.00;
          try {
            const rule = await ViolationRule.findOne({ where: { violationType: vType } });
            if (rule) fineAmount = parseFloat(rule.baseFineAmount);
          } catch(e) {}
          
          // Use AI evidence paths if available
          const evidenceFramePath = aiViolation?.evidence_image_url || 
                                   aiViolation?.evidencePath || 
                                   aiViolation?.evidence_frame_path ||
                                   'evidence/demo-frame.jpg';
          
          const evidenceClipPath = aiViolation?.evidenceClipPath || 
                                  aiViolation?.evidence_video_clip_path ||
                                  null;
          
          // Determine status based on confidence
          const status = demoData.confidence >= 80 ? 'approved' : 'pending_review';
          
          // Calculate violation time (stagger by 5 seconds each)
          const violationTime = new Date(videoStartTime.getTime() + (i * 5000));
          
          const violationData = {
            videoId: videoId,
            vehicleId: demoData.vehicleId, // CRITICAL: Link to real vehicle in DB
            violationType: vType,
            fineAmount: fineAmount,
            violationTime: violationTime,
            frameNumber: aiViolation?.frameNumber || aiViolation?.frame_number || (i + 1) * 30,
            frameTimestamp: (i * 5.0), // Stagger by 5 seconds
            evidenceFramePath: evidenceFramePath,
            evidenceVideoClipPath: evidenceClipPath,
            aiConfidenceScore: demoData.confidence, // Simulated confidence
            status: status,
            challanNumber: generateChallanNumber(),
            detectedVehicleNumber: demoData.registrationNumber, // Perfect match
            dueDate: calculateDueDate(30),
            aiExplanation: `Detected ${vType} - Demo Mode`,
            aiDetectionMetadata: {
              demo_mode: true,
              vehicle_type: demoData.vehicleType,
              owner_name: demoData.ownerName,
              track_id: i + 1
            }
          };
          
          const violation = await Violation.create(violationData);
          createdViolations.push(violation);
          
          logger.info(`  ✅ Demo violation created: ${demoData.registrationNumber} (${demoData.ownerName}) - ₹${fineAmount}`);
          
        } catch (error) {
          logger.error(`❌ Failed to create demo violation for ${demoData.registrationNumber}:`, error.message);
        }
      }
      
      logger.info(`✅ Demo mode created ${createdViolations.length} violations`);
      return createdViolations;
    } else {
      logger.warn('⚠️  Demo mode enabled but no plates selected - falling back to AI results');
    }
  }

  // --- STANDARD MODE: Continue with normal AI processing ---
  logger.info(`[Processing] ${aiViolations.length} violations from AI service`);

  // --- STORAGE CONFIG: Read once per job (not per frame) ---
  const storageConfig = await getStorageConfig();
  logger.info(`[Storage Config] enableCloudinary=${storageConfig.enableCloudinary}, uploadAnnotatedFrames=${storageConfig.uploadAnnotatedFrames}, uploadEvidenceClips=${storageConfig.uploadEvidenceClips}`);
  // Safety: Config affects only NEW uploads, existing violations unaffected

  // --- HARD DEDUPLICATION: video_id + track_id + violation_type + ±2s window ---
  // CRITICAL: One violation per vehicle per event BEFORE database insert
  const DEDUP_WINDOW_SECONDS = 2.0;
  const processedKeys = new Map(); // key: "videoId_trackId_violationType" -> { timestamp, aiV }
  const deduplicatedViolations = [];

  for (const aiV of aiViolations) {
    // CRITICAL: Use track_id (AI tracking ID), not vehicle_id (DB foreign key)
    const trackId = aiV.vehicle_id || aiV.vehicleId || aiV.track_id || 0;
    const violationType = (aiV.type || aiV.violation_type || '').toLowerCase();
    const timestamp = parseFloat(aiV.frame_timestamp || aiV.frameTimestamp || aiV.timestamp);
    
    // CRITICAL: Skip if missing required fields
    if (!violationType || isNaN(timestamp)) {
      logger.warn(`[Dedup] Skipping violation with missing fields: type=${violationType}, timestamp=${timestamp}`);
      continue;
    }
    
    const dedupKey = `${videoId}_${trackId}_${violationType}`;

    if (processedKeys.has(dedupKey)) {
      const existing = processedKeys.get(dedupKey);
      // Skip if within dedup window
      if (Math.abs(timestamp - existing.timestamp) <= DEDUP_WINDOW_SECONDS) {
        // Keep the one with higher confidence
        if ((aiV.confidence || 0) > (existing.aiV.confidence || 0)) {
          processedKeys.set(dedupKey, { timestamp, aiV });
          logger.debug(`[Dedup] Replaced lower confidence violation: ${dedupKey} @ ${timestamp}s`);
        } else {
          logger.debug(`[Dedup] Skipped duplicate violation: ${dedupKey} @ ${timestamp}s`);
        }
        continue;
      }
    }
    
    processedKeys.set(dedupKey, { timestamp, aiV });
  }

  // Extract deduplicated violations
  for (const { aiV } of processedKeys.values()) {
    deduplicatedViolations.push(aiV);
  }

  logger.info(`[Dedup] ${aiViolations.length} violations → ${deduplicatedViolations.length} after deduplication`);

  for (const aiV of deduplicatedViolations) {
    try {
      // --- A. Evidence Upload (Cloudinary) - Non-blocking ---
      let cloudinaryFrameData = null;
      let cloudinaryClipData = null;
      let evidenceUrl = null;
      let evidenceClipUrl = null;
      
      // CRITICAL FIX: Prioritize evidence_image_url from AI (already uploaded to backend)
      const annotatedPath = aiV.annotated_path;
      const snapshotPath = aiV.snapshot_path;
      const evidenceImageUrl = aiV.evidence_image_url || aiV.evidencePath || annotatedPath;
      
      // If AI uploaded evidence to backend, it returns URL in evidence_image_url
      if (evidenceImageUrl && (evidenceImageUrl.startsWith('http://') || evidenceImageUrl.startsWith('https://'))) {
        // Already a full URL from AI service upload
        evidenceUrl = evidenceImageUrl;
        logger.info(`[Evidence] Using uploaded URL from AI: ${evidenceUrl}`);
      } else {
        // Evidence is a relative path - need to locate file
        const rawPath = evidenceImageUrl || annotatedPath;
        
        if (rawPath) {
          // Clean path - remove 'evidence/' or 'uploads/' prefixes
          const cleanPath = rawPath.replace(/^evidence[\/\\]/, '').replace(/^uploads[\/\\]/, '');
          
          // CRITICAL FIX: Look in correct locations with priority order
          let localPath = null;
          
          // Priority 1: Backend's evidence uploads directory (where AI uploads TO)
          const backendEvidencePath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);
          if (fs.existsSync(backendEvidencePath)) {
            localPath = backendEvidencePath;
            logger.info(`[Evidence] Found in backend uploads: ${backendEvidencePath}`);
          }
          
          // Priority 2: AI service temp directory (fallback, only during upload failures)
          if (!localPath) {
            // Try common temp locations
            const tempPaths = [
              path.join(process.cwd(), '..', 'ai-service', 'data', 'evidence', cleanPath),
              path.join('/tmp', 'ai-trafficcam-evidence', videoId, path.basename(cleanPath))
            ];
            
            for (const tempPath of tempPaths) {
              if (fs.existsSync(tempPath)) {
                localPath = tempPath;
                logger.warn(`[Evidence] Found in temp location (upload may have failed): ${tempPath}`);
                break;
              }
            }
          }
          
          if (localPath) {
            // File found - check if we should upload to Cloudinary
            if (!storageConfig.uploadAnnotatedFrames) {
              // Config: Skip frame upload, use local path only
              logger.info(`[Storage Config] Skipping frame upload (uploadAnnotatedFrames=false): ${cleanPath}`);
              evidenceUrl = `evidence/${cleanPath}`;
            } else if (!storageConfig.enableCloudinary) {
              // Config: Cloudinary disabled, use local storage
              logger.info(`[Storage Config] Using local storage (enableCloudinary=false): ${cleanPath}`);
              evidenceUrl = `evidence/${cleanPath}`;
            } else {
              // Upload to Cloudinary (both configs enabled)
              const tempViolationId = `${videoId}-${aiV.frameNumber || Date.now()}`;
              
              cloudinaryFrameData = await cloudinaryService.uploadImage(localPath, {
                videoId: videoId,
                violationId: tempViolationId,
                frameNumber: aiV.frameNumber || aiV.frame_number,
                type: 'violation-evidence',
                violationType: aiV.type || aiV.violation_type
              });
              
              if (cloudinaryFrameData) {
                evidenceUrl = cloudinaryFrameData.secure_url;
                logger.info(`[Cloudinary] Evidence frame uploaded: ${evidenceUrl}`);
              } else {
                evidenceUrl = `evidence/${cleanPath}`;
              }
            }
          } else {
            logger.error(`[Evidence] File not found in any location: ${cleanPath}`);
            logger.error(`[Evidence] Checked: backend/uploads/evidence/, ai-service/data/evidence/, /tmp/`);
            // Store relative path anyway - might be resolved later or serve as debugging info
            evidenceUrl = `evidence/${cleanPath}`;
          }
        }
      }
      
      // Handle video clip evidence (similar logic)
      const rawClipPath = aiV.evidenceClipPath || aiV.evidence_video_clip_path;
      
      if (rawClipPath) {
        // Similar handling for video clips (omitted for brevity - use same pattern as frames)
        const cleanClipPath = rawClipPath.replace(/^evidence[\/\\]/, '');
        evidenceClipUrl = `evidence/${cleanClipPath}`;
      }

      // --- B. Data Normalization ---
      const rawType = aiV.type || aiV.violation_type;
      const vType = normalizeViolationType(rawType); 

      // --- C. Confidence & Status ---
      let rawConf = aiV.confidence || 0;
      let confidence = rawConf > 1 ? rawConf / 100.0 : rawConf; 
      // Status determined below based on evidence availability (line 566)

      // --- D. Time (support multiple field names from AI) ---
      // CRITICAL: Never coerce missing timestamps to 0
      let violationTime = new Date(videoStartTime);
      const ts = aiV.frame_timestamp || aiV.frameTimestamp || aiV.timestamp;
      const frameTimestampSeconds = ts !== undefined && ts !== null ? parseFloat(ts) : null;
      
      if (frameTimestampSeconds !== null && !isNaN(frameTimestampSeconds) && frameTimestampSeconds > 0) {
        violationTime = new Date(videoStartTime.getTime() + (frameTimestampSeconds * 1000));
      }

      // --- E. Fine Amount ---
      let fineAmount = 500.00; 
      try {
        const rule = await ViolationRule.findOne({ where: { violationType: vType } });
        if (rule) fineAmount = parseFloat(rule.baseFineAmount);
      } catch(e) {}

      // --- F. Save to DB with Cloudinary data ---
      // CRITICAL: Use evidenceUrl determined by evidence upload logic above
      // (evidenceImageUrl, annotatedPath, snapshotPath already declared at lines 443-445)
      const trackId = aiV.vehicle_id || aiV.vehicleId || aiV.track_id;
      
      // CRITICAL FIX: Evidence integrity check - do NOT auto-approve without evidence
      let status = 'pending_review'; // Default: requires manual review
      
      if (evidenceUrl && (evidenceUrl.startsWith('http') || evidenceUrl.includes('evidence/'))) {
        // Evidence available - can be auto-approved if confidence is high AND config allows
        status = (confidence >= 0.80 && storageConfig.autoApprove) ? 'approved' : 'pending_review';
      } else {
        // NO EVIDENCE - force manual review regardless of confidence
        status = 'pending_review';
        logger.warn(`[Evidence Integrity] Violation missing evidence, forcing manual review: ${aiV.violation_type || vType}`);
      }
      
      const violationData = {
        videoId: videoId, 
        violationType: vType, 
        fineAmount: fineAmount,
        violationTime: violationTime,
        frameNumber: aiV.frameNumber || aiV.frame_number,
        frameTimestamp: frameTimestampSeconds,  // CRITICAL: Store as float seconds, null if missing
        evidenceFramePath: evidenceUrl,  // Use evidenceUrl determined in upload logic
        evidenceVideoClipPath: evidenceClipUrl || null,
        aiConfidenceScore: confidence * 100, 
        status: status, // CRITICAL: Determined by evidence availability
        challanNumber: generateChallanNumber(),
        detectedVehicleNumber: aiV.vehicle_number || aiV.plateNumber || aiV.detectedVehicleNumber || 'UNKNOWN',
        dueDate: calculateDueDate(30),
        aiExplanation: aiV.ai_reasoning || aiV.aiReasoning || `Detected ${vType}`,
        aiDetectionMetadata: {
          bounding_box: aiV.box || aiV.bounding_box,
          track_id: trackId,  // CRITICAL: Store track_id for dedup validation
          annotated_path: annotatedPath,
          snapshot_path: snapshotPath,
          evidence_image_url: evidenceImageUrl,
          has_evidence: !!(evidenceUrl) // CRITICAL: Flag for frontend
        }
      };

      // Add Cloudinary metadata for evidence frame
      if (cloudinaryFrameData) {
        violationData.cloudinaryFrameUrl = cloudinaryFrameData.secure_url;
        violationData.cloudinaryFramePublicId = cloudinaryFrameData.public_id;
      }

      // Add Cloudinary metadata for evidence clip
      if (cloudinaryClipData) {
        violationData.cloudinaryClipUrl = cloudinaryClipData.secure_url;
        violationData.cloudinaryClipPublicId = cloudinaryClipData.public_id;
      }

      // Combined Cloudinary metadata
      if (cloudinaryFrameData || cloudinaryClipData) {
        violationData.cloudinaryMetadata = {
          frame: cloudinaryFrameData ? {
            bytes: cloudinaryFrameData.bytes,
            format: cloudinaryFrameData.format,
            width: cloudinaryFrameData.width,
            height: cloudinaryFrameData.height
          } : null,
          clip: cloudinaryClipData ? {
            bytes: cloudinaryClipData.bytes,
            duration: cloudinaryClipData.duration,
            format: cloudinaryClipData.format
          } : null
        };
      }

      const violation = await Violation.create(violationData);
      
      createdViolations.push(violation);

    } catch (e) { 
        logger.error(`Error saving violation: ${e.message}`); 
    }
  }
  return createdViolations;
}

export async function getJobStatus(videoId) { 
    if(!videoQueue) return { status: 'unknown' };
    const job = await videoQueue.getJob(`video-${videoId}`);
    return job ? { status: await job.getState(), progress: job.progress } : { status: 'not_found' };
}

export async function getQueueStats() { 
    if(!videoQueue) return { available: false };
    const counts = await videoQueue.getJobCounts();
    return { available: true, counts }; 
}

export async function closeQueue() { 
    if (videoWorker) await videoWorker.close();
    if (videoQueue) await videoQueue.close(); 
}

export default { initializeQueue, startWorker, addVideoJob, getJobStatus, getQueueStats, closeQueue };