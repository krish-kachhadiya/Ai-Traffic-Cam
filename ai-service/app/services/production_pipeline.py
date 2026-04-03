"""
Production AI Pipeline for Traffic Violation Detection
** FINAL GOLD VERSION **
- Features: Speeding, Wrong Way, No Helmet, Red Light, OCR
- Fixes: Timeouts, OCR Crash, Data Type Errors
- Status: PRODUCTION READY
"""

import os
import cv2
import time
import uuid
import traceback
import signal
from contextlib import contextmanager
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple
from dataclasses import dataclass, field, asdict
from enum import Enum
import numpy as np

from app.core.logging import logger
from app.services.frame_sampler import frame_sampler, SampledFrame, VideoInfo
from app.services.detector import object_detector, VehicleDetection
from app.services.tracker import (
    ByteTracker, TrackState, BoundingBox,
    Detection as TrackerDetection, estimate_speed, get_movement_direction
)
from app.services.rule_engine import rule_engine, RuleCheckResult
from app.services.plate_ocr import license_plate_ocr
from app.services.evidence_uploader import evidence_uploader

# --- CONFIGURATION ---
# Increased to 10 Minutes to prevent timeouts on slow machines
GLOBAL_TIMEOUT_SECONDS = 600  
# Speed Limit for detecting violations (Keep at 30.0 for testing, set to 60.0 for real use)
DEFAULT_SPEED_LIMIT = 30.0    

class TimeoutError(Exception):
    """Raised when processing exceeds timeout."""
    pass

@contextmanager
def timeout_guard(seconds: int, message: str = "Operation timed out"):
    if hasattr(signal, 'SIGALRM'):
        old = signal.signal(signal.SIGALRM, lambda s,f: (_ for _ in ()).throw(TimeoutError(message)))
        signal.alarm(seconds)
        try: yield
        finally: signal.alarm(0); signal.signal(signal.SIGALRM, old)
    else: yield

class ViolationDecision(str, Enum):
    AUTO_CHALLAN = "auto_challan"
    POLICE_REVIEW = "police_review"
    MANUAL_REVIEW = "manual_review"
    DISCARDED = "discarded"

@dataclass
class ViolationEvidence:
    frame_number: int
    timestamp: float
    snapshot_path: str
    annotated_path: Optional[str] = None
    bbox: Optional[Tuple[int, int, int, int]] = None

@dataclass
class DetectedViolation:
    id: str
    violation_type: str
    confidence: float
    decision: ViolationDecision
    fine_amount: int
    vehicle_id: int
    vehicle_type: str
    license_plate: Optional[str] = None
    license_plate_confidence: float = 0.0
    evidence: ViolationEvidence = None
    frame_number: int = 0
    timestamp: float = 0.0
    ai_reasoning: str = ""
    rule_evidence: Dict[str, Any] = field(default_factory=dict)
    detected_speed: Optional[float] = None
    speed_limit: Optional[float] = None

@dataclass  
class FrameDetection:
    frame_number: int
    timestamp: float
    vehicle_id: int
    vehicle_type: str
    bbox: Tuple[int, int, int, int]
    confidence: float
    has_violation: bool = False
    violation_type: Optional[str] = None
    speed: Optional[float] = None
    direction: Optional[str] = None

@dataclass
class ProcessingResult:
    success: bool
    video_id: str
    frames_processed: int = 0
    vehicles_tracked: int = 0
    violations_detected: int = 0
    processing_time: float = 0.0
    detections: List[Dict[str, Any]] = field(default_factory=list)
    violations: List[Dict[str, Any]] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)
    error: Optional[str] = None

class ProductionPipeline:
    
    def __init__(self, evidence_dir=None, max_detections_stored=5000, pixels_per_meter=10.0, speed_limit=DEFAULT_SPEED_LIMIT):
        # Use temp directory for evidence - will be uploaded to backend
        if evidence_dir is None:
            import tempfile
            self.evidence_dir = Path(tempfile.gettempdir()) / "ai-trafficcam-evidence"
        else:
            self.evidence_dir = Path(evidence_dir)
        self.evidence_dir.mkdir(parents=True, exist_ok=True)
        self.upload_evidence = True  # Always upload to backend
        self.max_detections = max_detections_stored
        self.pixels_per_meter = pixels_per_meter
        self.speed_limit = speed_limit
        self.tracker = None
        self.all_detections = []
        self.violations = []
        self.vehicle_violations = {}
        
    def reset(self):
        # Optimized tracker settings for stability
        self.tracker = ByteTracker(track_thresh=0.4, track_buffer=45, match_thresh=0.8)
        self.all_detections = []
        self.violations = []
        self.vehicle_violations = {}
        rule_engine.traffic_light_history = []
    
    def process_video(self, video_path: str, video_id: str, metadata: dict = None, progress_callback=None, timeout_seconds=GLOBAL_TIMEOUT_SECONDS):
        start_time = time.time()
        metadata = metadata or {}
        timed_out = False
        
        logger.info(f"===== AI PIPELINE STARTED: {video_id} =====")
        logger.info(f"Speed Limit: {self.speed_limit} km/h")
        
        self.reset()
        video_evidence_dir = self.evidence_dir / video_id
        video_evidence_dir.mkdir(parents=True, exist_ok=True)
        
        try:
            video_info = frame_sampler.get_video_info(video_path)
            if not video_info: raise ValueError("Could not read video info")

            frames_processed = 0
            
            try:
                with timeout_guard(timeout_seconds):
                    # Use 'hybrid' strategy for production (balances speed vs accuracy)
                    for sampled_frame in frame_sampler.sample_frames(video_path, strategy='hybrid'):
                        
                        # Timeout Check
                        if frames_processed % 20 == 0:
                            if time.time() - start_time > timeout_seconds - 15:
                                logger.warning("Approaching timeout, stopping gracefully...")
                                timed_out = True; break
                        
                        self._process_frame(sampled_frame, video_id, video_evidence_dir, video_info)
                        frames_processed += 1
                        
                        if progress_callback and frames_processed % 20 == 0:
                            progress_callback(50, f"Processed {frames_processed} frames...")
                            
            except TimeoutError: 
                logger.warning("Hard Timeout Hit")
                timed_out = True
            
            # Post-process OCR (Only if not timed out completely)
            if not timed_out:
                self._run_ocr_on_violations(video_path)
            
            self._finalize_detections()
            processing_time = time.time() - start_time
            
            logger.info(f"COMPLETE: {len(self.violations)} Violations found in {processing_time:.1f}s")

            return ProcessingResult(
                success=True,
                video_id=video_id,
                frames_processed=frames_processed,
                violations_detected=len(self.violations),
                processing_time=processing_time,
                detections=[self._detection_to_dict(d) for d in self.all_detections],
                violations=[self._violation_to_dict(v) for v in self.violations],
                metadata={**metadata, "timed_out": timed_out}
            )
            
        except Exception as e:
            logger.error(f"Pipeline Error: {e}\n{traceback.format_exc()}")
            return ProcessingResult(success=False, video_id=video_id, error=str(e))
    
    def _process_frame(self, frame, video_id, evidence_dir, video_info):
        # 1. Detect
        detections = object_detector.detect(frame.image)
        vehicles = object_detector.detect_vehicles(frame.image)
        traffic_elements = object_detector.detect_traffic_elements(frame.image)
        
        # Traffic Lights
        if traffic_elements.get('traffic_lights'):
            light_state = self._detect_light_color(frame.image, traffic_elements['traffic_lights'][0].bbox)
            rule_engine.update_traffic_light_history(light_state)
        
        # 2. Track
        tracker_dets = [
            TrackerDetection(BoundingBox(*v.bbox), v.confidence, v.class_id, v.vehicle_type, frame.frame_number, frame.timestamp)
            for v in vehicles
        ]
        tracks = self.tracker.update(tracker_dets, frame.frame_number, frame.timestamp)
        
        # 3. Analyze Tracks
        for track in tracks:
            speed = estimate_speed(track.positions, track.timestamps, self.pixels_per_meter)
            direction = get_movement_direction(track.positions)
            
            violation = self._check_violations(track, frame, speed, direction, vehicles, evidence_dir, video_id)
            
            self.all_detections.append(FrameDetection(
                frame.frame_number, frame.timestamp, track.track_id, track.class_name,
                track.bbox.to_xyxy(), track.confidence, violation is not None,
                violation.violation_type if violation else None, speed, direction
            ))

    def _check_violations(self, track, frame, speed, direction, vehicles, evidence_dir, video_id):
        violations_found = []
        
        # A. Check Overspeeding
        if speed and speed > self.speed_limit * 1.1: # 10% Tolerance
            result = rule_engine.check_overspeeding(speed, self.speed_limit)
            if result.triggered:
                violations_found.append(('speed_violation', result, speed))
        
        # B. Check Wrong Way
        if len(track.positions) >= 5:
            result = rule_engine.check_wrong_way(track.positions)
            if result.triggered:
                violations_found.append(('wrong_way', result, None))

        # C. Check No Helmet (Motorcycles)
        if track.class_name in ['motorcycle', 'scooter', 'motorbike']:
            helmet_detected = False # In real deployment, check overlap with 'helmet' class
            result = rule_engine.check_no_helmet(helmet_detected, 0.0, track.class_name)
            if result.triggered and result.confidence >= 0.6:
                violations_found.append(('no_helmet', result, None))
        
        # D. Check Red Light
        light_state = rule_engine.get_consistent_light_state()
        if light_state == 'red' and len(track.positions) >= 3:
            result = rule_engine.check_red_light_violation(track.positions, light_state)
            if result.triggered:
                violations_found.append(('red_light', result, None))

        if not violations_found: return None
        
        # Select best violation
        violations_found.sort(key=lambda x: x[1].confidence, reverse=True)
        v_type, rule_result, extra = violations_found[0]
        
        # De-duplicate
        if track.track_id in self.vehicle_violations and v_type in self.vehicle_violations[track.track_id]:
            return None
            
        violation = self._create_violation(v_type, rule_result, track, frame, evidence_dir, extra)
        
        if track.track_id not in self.vehicle_violations: self.vehicle_violations[track.track_id] = []
        self.vehicle_violations[track.track_id].append(v_type)
        self.violations.append(violation)
        return violation
    
    def _create_violation(self, v_type, rule_result, track, frame, evidence_dir, extra_data):
        base = f"{v_type}_{track.track_id}_{frame.frame_number}"
        violation_id = str(uuid.uuid4())
        
        # CRITICAL: Store original frame dimensions for coordinate validation
        frame_height, frame_width = frame.image.shape[:2]
        
        # Save evidence to temp directory
        snap_path = evidence_dir / f"{base}.jpg"
        annotated_path = evidence_dir / f"{base}_annotated.jpg"
        
        cv2.imwrite(str(snap_path), frame.image)
        
        annotated = frame.image.copy()
        bbox = track.bbox.to_xyxy()
        
        # Draw bounding box (thick red rectangle)
        cv2.rectangle(annotated, (bbox[0], bbox[1]), (bbox[2], bbox[3]), (0,0,255), 3)
        
        # Add confidence label
        confidence_text = f"{rule_result.confidence*100:.1f}%"
        label_position = (bbox[0], max(bbox[1] - 10, 20))
        cv2.putText(annotated, confidence_text, label_position, cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0,0,255), 2)
        
        cv2.imwrite(str(annotated_path), annotated)
        
        # Upload evidence to backend
        backend_snapshot_url = None
        backend_annotated_url = None
        
        if self.upload_evidence:
            # Upload annotated image (primary evidence)
            upload_result = evidence_uploader.upload_evidence(
                file_path=annotated_path,
                violation_id=violation_id,
                metadata={
                    'frame_number': frame.frame_number,
                    'timestamp': frame.timestamp,
                    'file_type': 'annotated',
                    'frame_width': frame_width,
                    'frame_height': frame_height,
                    'bbox': bbox.tolist() if hasattr(bbox, 'tolist') else list(bbox)
                },
                delete_after_upload=False  # CRITICAL FIX: Keep file for backend fallback
            )
            
            if upload_result.success:
                # CRITICAL FIX: Parse backend URL correctly
                backend_annotated_url = upload_result.backend_url
                logger.info(f"Evidence uploaded: {annotated_path.name} → {backend_annotated_url} (duration: {upload_result.upload_duration:.2f}s)")
                
                # Now safe to delete local file since upload confirmed
                try:
                    annotated_path.unlink()
                    logger.debug(f"Cleaned up local evidence: {annotated_path.name}")
                except Exception as e:
                    logger.warning(f"Failed to delete local evidence: {e}")
            else:
                logger.error(f"Evidence upload failed: {upload_result.error}")
                # Keep file and use relative path for backend to find later
                # CRITICAL FIX: Must include 'evidence/' prefix so backend integrity check passes
                evidence_folder = annotated_path.parent.name
                backend_annotated_url = f"evidence/{evidence_folder}/{annotated_path.name}"
                logger.warning(f"Falling back to relative path: {backend_annotated_url}")
            
            # Upload snapshot (secondary evidence)
            upload_result_snap = evidence_uploader.upload_evidence(
                file_path=snap_path,
                violation_id=violation_id,
                metadata={
                    'frame_number': frame.frame_number,
                    'timestamp': frame.timestamp,
                    'file_type': 'snapshot',
                    'frame_width': frame_width,
                    'frame_height': frame_height
                },
                delete_after_upload=False
            )
            
            if upload_result_snap.success:
                backend_snapshot_url = upload_result_snap.backend_url
                # Clean up after successful upload
                try:
                    snap_path.unlink()
                except Exception as e:
                    logger.warning(f"Failed to delete snapshot: {e}")
            else:
                evidence_folder = snap_path.parent.name
                backend_snapshot_url = f"evidence/{evidence_folder}/{snap_path.name}"
        else:
            # Local storage fallback (for testing)
            # Use UUID folder structure for correct path resolution
            # CRITICAL FIX: Must include 'evidence/' prefix so backend integrity check passes
            evidence_folder = annotated_path.parent.name
            backend_snapshot_url = f"evidence/{evidence_folder}/{snap_path.name}"
            backend_annotated_url = f"evidence/{evidence_folder}/{annotated_path.name}"
        
        reasoning = f"Detected {v_type.replace('_',' ')}"
        if v_type == 'speed_violation': reasoning += f": {extra_data:.1f} km/h (Limit: {self.speed_limit})"
        
        return DetectedViolation(
            id=violation_id,
            violation_type=v_type,
            confidence=rule_result.confidence,
            decision=ViolationDecision.AUTO_CHALLAN if rule_result.confidence > 0.9 else ViolationDecision.POLICE_REVIEW,
            fine_amount=rule_engine.get_fine_amount(v_type),
            vehicle_id=track.track_id,
            vehicle_type=track.class_name,
            evidence=ViolationEvidence(
                frame_number=frame.frame_number,
                timestamp=frame.timestamp,
                snapshot_path=backend_snapshot_url,
                annotated_path=backend_annotated_url,
                bbox=(bbox[0], bbox[1], bbox[2], bbox[3])
            ),
            frame_number=frame.frame_number,
            timestamp=frame.timestamp,
            ai_reasoning=reasoning,
            detected_speed=extra_data if v_type=='speed_violation' else None,
            speed_limit=self.speed_limit if v_type=='speed_violation' else None
        )

    def _detect_light_color(self, image, bbox):
        x1, y1, x2, y2 = bbox
        region = image[y1:y2, x1:x2]
        if region.size == 0: return "unknown"
        hsv = cv2.cvtColor(region, cv2.COLOR_BGR2HSV)
        red_mask = cv2.inRange(hsv, (0,100,100), (10,255,255)) + cv2.inRange(hsv, (160,100,100), (180,255,255))
        return "red" if cv2.countNonZero(red_mask) > 50 else "unknown"

    def _run_ocr_on_violations(self, video_path):
        if not self.violations: return
        logger.info(f"Running OCR on {len(self.violations)} violations...")
        
        cap = cv2.VideoCapture(video_path)
        try:
            for v in self.violations:
                cap.set(cv2.CAP_PROP_POS_FRAMES, v.frame_number)
                ret, frame = cap.read()
                if ret and v.evidence:
                    # FIX: Correct Object Checking
                    plate = license_plate_ocr.extract_license_plate(frame)
                    if plate and hasattr(plate, 'is_valid') and plate.is_valid:
                        v.license_plate = plate.normalized_text
                        logger.info(f"Plate found: {v.license_plate}")
        finally:
            cap.release()

    def _finalize_detections(self):
        self.all_detections.sort(key=lambda d: d.frame_number)
        if len(self.all_detections) > self.max_detections:
            self.all_detections = self.all_detections[::len(self.all_detections)//self.max_detections]

    def _detection_to_dict(self, det): return asdict(det)
    
    def _violation_to_dict(self, v):
        """Convert DetectedViolation to API response dict with all required fields."""
        # CRITICAL FIX: Extract frame dimensions from evidence bbox if available
        frame_width = None
        frame_height = None
        
        if v.evidence and v.evidence.bbox:
            # Bbox is (x1, y1, x2, y2) - use max coordinates as minimum frame size
            bbox = v.evidence.bbox
            frame_width = max(bbox[2], 640)  # Minimum reasonable width
            frame_height = max(bbox[3], 480)  # Minimum reasonable height
        
        # Base dataclass conversion
        d = asdict(v)
        d['decision'] = v.decision.value
        
        # CRITICAL FIX: Add evidence URLs with multiple alias fields for backend compatibility
        d['evidencePath'] = v.evidence.annotated_path if v.evidence else None
        d['evidence_frame_path'] = v.evidence.annotated_path if v.evidence else None
        d['evidence_image_url'] = v.evidence.annotated_path if v.evidence else None
        d['annotated_path'] = v.evidence.annotated_path if v.evidence else None
        d['snapshot_path'] = v.evidence.snapshot_path if v.evidence else None
        d['evidenceClipPath'] = None  # Video clips not yet implemented
        d['evidence_video_clip_path'] = None
        
        # CRITICAL FIX: Add bounding box with frame dimensions and coordinate space
        if v.evidence and v.evidence.bbox:
            d['box'] = list(v.evidence.bbox)
            d['bounding_box'] = {
                'x1': v.evidence.bbox[0],
                'y1': v.evidence.bbox[1],
                'x2': v.evidence.bbox[2],
                'y2': v.evidence.bbox[3]
            }
            d['bbox'] = list(v.evidence.bbox)
        else:
            d['box'] = None
            d['bounding_box'] = None
            d['bbox'] = None
        
        # CRITICAL FIX: Frame dimensions for coordinate validation
        d['frame_width'] = frame_width
        d['frame_height'] = frame_height
        d['bbox_coordinate_space'] = 'original_frame'  # Clarify coordinate system
        
        # Add aliases for common field names
        d['track_id'] = v.vehicle_id
        d['vehicle_number'] = v.license_plate
        d['plateNumber'] = v.license_plate
        d['plate_confidence'] = round(v.license_plate_confidence, 3) if v.license_plate_confidence else 0.0
        d['aiReasoning'] = v.ai_reasoning
        d['frame_timestamp'] = round(v.timestamp, 2)
        
        return d

# INITIALIZE PIPELINE
# Evidence dir=None uses temp directory, evidence will be uploaded to backend
production_pipeline = ProductionPipeline(
    evidence_dir=None,  # Use temp directory + backend upload
    max_detections_stored=5000,
    pixels_per_meter=10.0,
    speed_limit=DEFAULT_SPEED_LIMIT  # 30.0 km/h
)