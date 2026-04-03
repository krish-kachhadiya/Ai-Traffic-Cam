# 🔴 CRITICAL PRODUCTION ISSUES - ROOT CAUSE ANALYSIS

**Date:** February 23, 2026  
**Engineer:** Senior Full-Stack AI Vision Engineer  
**System:** AI TrafficCam - Evidence & Bounding Box System

---

## 📊 EXECUTIVE SUMMARY

Two critical production issues identified:

1. **Evidence Images Not Rendering** - 70%+ violations show "No Evidence Available"
2. **Bounding Boxes Misaligned** - Detection boxes don't align with vehicles in video

Both issues stem from **coordinate transformation** and **file path resolution** problems in the AI-to-Backend-to-Frontend pipeline.

---

## 🔍 ISSUE 1: EVIDENCE SYSTEM FAILURE

### Problem Statement
- Violations created with evidence paths that don't resolve
- Image URLs return 404 or point to non-existent files
- Placeholder.com fallback kicks in, masking real issue
- PDF generation fails due to missing evidence

### Root Cause Analysis

#### 1.1 AI Service - Evidence Upload Failure Handling
**File:** `ai-service/app/services/production_pipeline.py` (Lines 297-347)

**Problem:**
```python
# Line 297-316: Evidence upload attempt
upload_result = evidence_uploader.upload_evidence(
    file_path=annotated_path,
    violation_id=violation_id,
    metadata={...},
    delete_after_upload=True  # ⚠️ DELETES FILE IMMEDIATELY
)

if upload_result.success:
    backend_annotated_url = upload_result.backend_url
    logger.info(f"Evidence uploaded: {backend_annotated_url}")
else:
    logger.error(f"Evidence upload failed: {upload_result.error}")
    backend_annotated_url = str(annotated_path)  # ⚠️ FALLBACK TO LOCAL PATH
```

**Issues:**
- If upload fails, falls back to `str(annotated_path)` which is an AI-service-local path
- File is deleted immediately after upload attempt (delete_after_upload=True)
- Backend/Frontend can't access AI service's local filesystem
- No retry mechanism for failed uploads

#### 1.2 Backend - Evidence Path Resolution Mismatch
**File:** `backend/src/queues/videoQueue.js` (Lines 450-489)

**Problem:**
```javascript
// Lines 453-459: Path resolution attempts TWO locations
let localPath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);

// If not found, check AI service's evidence directory
if (!fs.existsSync(localPath)) {
  localPath = path.join(process.cwd(), '..', 'ai-service', 'data', 'evidence', cleanPath);
}
```

**Issues:**
- Assumes AI service directory is at '../ai-service/' (not true in Docker/production)
- Evidence resolution happens AFTER violation creation
- By this time, AI may have deleted the local file
- No validation that file actually exists before storing path

#### 1.3 Evidence Uploader - URL Extraction Issue
**File:** `ai-service/app/services/evidence_uploader.py` (Lines 169-179)

**Problem:**
```python
# Line 169-179: URL extraction from backend response
result_data = self.circuit_breaker.call(_upload)
upload_duration = time.time() - start_time
backend_url = result_data.get('data', {}).get('url', None)  # ⚠️ WRONG PATH
```

**Issues:**
- Expects response structure: `{data: {url: "..."}}`
- Backend evidence upload endpoint might return different structure
- If structure doesn't match, `backend_url` becomes `None`
- AI then falls back to local path, which gets deleted

#### 1.4 Frontend - Inadequate Error Handling
**File:** `frontend/src/pages/police/AllViolations.jsx` (Line 412)

**Problem:**
```javascript
onError={(e) => {
  e.target.onerror = null;
  e.target.src = 'https://via.placeholder.com/800x600?text=Evidence+Image+Not+Found';
}}
```

**Issues:**
- Silently replaces broken images with placeholder
- No error reporting to backend
- Police officer sees "Evidence Not Found" but issue not logged
- Makes debugging impossible

#### 1.5 Database Storage - Inconsistent Field Usage
**File:** `backend/src/models/Violation.js` (Lines 92-127)

**Fields Available:**
- `evidenceFramePath` - Local file path
- `cloudinaryFrameUrl` - Cloudinary URL
- `aiDetectionMetadata.annotated_path` - AI-provided path
- `aiDetectionMetadata.snapshot_path` - AI-provided path
- `aiDetectionMetadata.evidence_image_url` - AI-provided URL

**Problem:** Multiple fields used inconsistently across codebase, no single source of truth

---

## 🔍 ISSUE 2: BOUNDING BOX MISALIGNMENT

### Problem Statement
- Bounding boxes don't align with vehicles
- Boxes appear shifted, scaled incorrectly, or completely off-target
- Tracking labels hover over wrong objects
- Appears worse on videos with different aspect ratios

### Root Cause Analysis

#### 2.1 YOLO Model Output Coordinates
**File:** `ai-service/app/services/detector.py` (Lines 140-160)

**Problem:**
```python
# Line 145-153: Raw YOLO output extraction
results = self.model(image, verbose=False)[0]

for box in results.boxes:
    coords = box.xyxy[0].tolist()
    x1, y1, x2, y2 = map(int, coords)  # ⚠️ IN MODEL INPUT DIMENSIONS
    
    detections.append(Detection(
        bbox=(x1, y1, x2, y2),  # ⚠️ NOT SCALED TO ORIGINAL
```

**Issues:**
- YOLO runs on resized frames (typically 640x640 for YOLOv8n)
- Coordinates are in MODEL INPUT space, not ORIGINAL FRAME space
- No scaling factor applied before returning detections
- Original frame dimensions not passed to detector

#### 2.2 Frame Processing - Lost Dimension Information
**File:** `ai-service/app/services/production_pipeline.py` (Lines 201-230)

**Problem:**
```python
# Line 205: Detection without original dimensions
detections = object_detector.detect(frame.image)
vehicles = object_detector.detect_vehicles(frame.image)

# frame.image is potentially resized, dimensions unknown
```

**Issues:**
- Frame sampler may resize frames before passing to detector
- Original frame dimensions not tracked through pipeline
- Detector doesn't know what scale factor to apply
- Coordinates stored in violation data are in wrong space

#### 2.3 Frontend Canvas Overlay - Double Transformation
**File:** `frontend/src/components/VideoPlayer/CCTVVideoPlayer.jsx` (Lines 220-310)

**Problem:**
```javascript
// Lines 220-241: Letterbox calculation
const videoAspect = videoWidth / videoHeight
const containerAspect = displayWidth / displayHeight

// Calculate letterbox offsets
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

const scaleX = renderWidth / videoWidth  // ⚠️ ASSUMES COORDS IN videoWidth
const scaleY = renderHeight / videoHeight

// Lines 305-310: Coordinate transformation
const scaledX1 = offsetX + x1 * scaleX  // ⚠️ BUT x1 IS IN MODEL SPACE
const scaledY1 = offsetY + y1 * scaleY
```

**Issues:**
- Assumes bbox coordinates are in original video dimensions
- Actually receives coordinates in MODEL INPUT dimensions
- Double transformation error: YOLO→Original missing, Display scaling applied incorrectly
- Letterbox offsets calculated correctly but applied to wrong coordinate space

#### 2.4 Video Natural Dimensions vs Display Dimensions
**Current Code:**
```javascript
const { videoWidth, videoHeight } = video  // Natural dimensions
const displayWidth = video.clientWidth     // CSS display dimensions
const displayHeight = video.clientHeight
```

**Issue:** 
- `videoWidth/videoHeight` = original uploaded video dimensions (e.g., 1920x1080)
- But YOLO processed frames at DIFFERENT dimensions (e.g., 640x640)
- Frontend scales from wrong baseline

---

## 🎯 FIX STRATEGY

### Fix 1A: AI Service - Robust Evidence Upload with Validation
**Actions:**
1. Don't delete evidence files immediately - wait for backend confirmation
2. Validate backend response structure before returning URL
3. Add retry logic with exponential backoff
4. Store evidence in persistent storage, not temp directory
5. Log full upload response for debugging

### Fix 1B: Backend - Evidence Endpoint Response Standardization
**Actions:**
1. Ensure `/evidence/upload` endpoint returns consistent structure
2. Return BOTH relative and absolute URLs in response
3. Validate file storage before sending success response
4. Add endpoint for evidence file serving with proper CORS

### Fix 1C: Backend VideoQueue - Path Resolution Enhancement
**Actions:**
1. Prioritize backend's own uploads directory
2. Remove dependency on AI service filesystem access
3. Validate evidence file existence before storing violation
4. Use URL-based storage, not filesystem paths

### Fix 1D: Frontend - Better Error Handling and Debugging
**Actions:**
1. Log failed image loads to console
2. Show specific error message to police officer
3. Add "Report Issue" button for missing evidence
4. Remove placeholder.com fallback (it hides problems)

### Fix 2A: YOLO Detector - Add Coordinate Scaling
**Actions:**
1. Track original frame dimensions through detection pipeline
2. Scale bbox coordinates back to original frame dimensions BEFORE returning
3. Add metadata field `bbox_coordinate_space` to clarify space
4. Log scaling factors for debugging

### Fix 2B: Production Pipeline - Preserve Frame Dimensions
**Actions:**
1. Pass original frame dimensions to detector
2. Store frame dimensions in violation metadata
3. Ensure coordinates in violation data are in ORIGINAL FRAME space
4. Add validation: bbox coordinates should be < frame dimensions

### Fix 2C: Frontend Canvas - Correct Coordinate Transformation
**Actions:**
1. Verify bbox coordinate space from backend metadata
2. Apply correct scaling: MODEL→ORIGINAL→DISPLAY
3. Add debug mode to show coordinate transformations
4. Validate bboxes are within video bounds

---

## 📋 IMPLEMENTATION CHECKLIST

### Evidence Fix (Priority 1)
- [ ] Fix AI evidence uploader response parsing
- [ ] Add evidence file retention until confirmation
- [ ] Standardize backend evidence upload response
- [ ] Update violation creation to use correct evidence URL field
- [ ] Remove placeholder fallback from frontend
- [ ] Add evidence validation before violation creation
- [ ] Test complete upload/store/display flow

### Bounding Box Fix (Priority 2)
- [ ] Add frame dimension tracking in detector
- [ ] Implement coordinate scaling in YOLO detector
- [ ] Store bbox coordinate space in violation metadata
- [ ] Update frontend to use correct scaling factors
- [ ] Add bbox validation (coordinates within frame)
- [ ] Test with multiple video resolutions
- [ ] Verify tracking works across aspect ratios

---

## ⚠️ CRITICAL NOTES

1. **Evidence Upload is Async**: Don't rely on immediate file availability
2. **Coordinate Spaces Matter**: YOLO(640x640) → Original(1920x1080) → Display(800x450)
3. **Docker Filesystem**: AI service can't access backend's filesystem in production
4. **Cloudinary Optional**: System must work with local storage too
5. **Demo Mode**: Fixes must not break demo plate selection logic

---

## 🔧 FILES REQUIRING MODIFICATION

### Evidence System
1. `ai-service/app/services/production_pipeline.py` - Evidence creation and upload
2. `ai-service/app/services/evidence_uploader.py` - Upload response parsing
3. `backend/src/queues/videoQueue.js` - Violation creation with evidence
4. `backend/src/controllers/violationController.js` - Evidence URL resolution
5. `backend/src/services/evidenceService.js` - Evidence upload endpoint
6. `frontend/src/pages/police/AllViolations.jsx` - Image error handling
7. `frontend/src/utils/evidenceHelper.js` - URL resolution

### Bounding Box System
1. `ai-service/app/services/detector.py` - YOLO coordinate scaling
2. `ai-service/app/services/production_pipeline.py` - Frame dimension tracking
3. `frontend/src/components/VideoPlayer/CCTVVideoPlayer.jsx` - Canvas rendering
4. `backend/src/models/Violation.js` - Add bbox_dimensions metadata field

---

**Status:** ROOT CAUSE IDENTIFIED - READY FOR IMPLEMENTATION

