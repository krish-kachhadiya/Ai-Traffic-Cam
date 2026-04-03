"""
Evidence Uploader Service
Uploads evidence files to backend via POST /api/v1/evidence/upload
Makes AI service stateless - no local evidence storage required
PRODUCTION: Includes circuit breaker and timeout handling
"""

import time
import requests
from pathlib import Path
from typing import Optional, Dict, Any
from dataclasses import dataclass

from app.core.logging import logger
from app.core.config import settings
from app.utils.circuit_breaker import get_circuit_breaker, CircuitBreakerOpenError


@dataclass
class UploadResult:
    """Result of evidence upload operation."""
    success: bool
    backend_url: Optional[str] = None
    upload_duration: float = 0.0
    error: Optional[str] = None
    attempts: int = 1


class EvidenceUploader:
    """
    Uploads evidence files to backend endpoint.
    
    Features:
    - Multipart/form-data upload
    - Retry logic (up to 3 attempts)
    - Automatic local file cleanup after successful upload
    - Duration tracking and detailed logging
    """
    
    def __init__(self, backend_url: str = None, max_retries: int = 3, timeout: int = 30):
        """
        Initialize evidence uploader.
        
        Args:
            backend_url: Backend API base URL (defaults to settings.backend_url)
            max_retries: Maximum upload retry attempts (default: 3)
            timeout: Request timeout in seconds (default: 30)
        """
        self.backend_url = backend_url or settings.backend_url
        self.upload_endpoint = f"{self.backend_url}/evidence/upload"
        self.max_retries = max_retries
        self.timeout = timeout
        
        # PRODUCTION: Circuit breaker for backend unreachable scenarios
        self.circuit_breaker = get_circuit_breaker(
            name="backend-evidence-upload"
            # Uses defaults: 5 failures → OPEN, 60s timeout, 2 successes → CLOSED
        )
        
        logger.info(
            f"Evidence uploader initialized: endpoint={self.upload_endpoint}, "
            f"retries={max_retries}, timeout={timeout}s, circuit_breaker=enabled"
        )
    
    def upload_evidence(
        self,
        file_path: Path,
        violation_id: str,
        metadata: Optional[Dict[str, Any]] = None,
        delete_after_upload: bool = True,
        correlation_id: Optional[str] = None
    ) -> UploadResult:
        """
        Upload evidence file to backend with circuit breaker protection.
        
        Args:
            file_path: Path to evidence file (image/video)
            violation_id: UUID of violation this evidence belongs to
            metadata: Optional metadata dict (frame_number, timestamp, etc.)
            delete_after_upload: Delete local file after successful upload (default: True)
            correlation_id: Optional correlation ID for request tracking
        
        Returns:
            UploadResult with success status, backend URL, duration, and error details
        """
        if not file_path.exists():
            logger.error(f"Evidence file not found: {file_path}")
            return UploadResult(
                success=False,
                error=f"File not found: {file_path}",
                attempts=0
            )
        
        # Check circuit breaker first
        try:
            breaker_status = self.circuit_breaker.get_status()
            if breaker_status['state'] == 'open':
                logger.error(
                    f"❌ Circuit breaker OPEN - backend may be unreachable. "
                    f"Last failure: {breaker_status.get('last_failure_time', 'unknown')}"
                )
                return UploadResult(
                    success=False,
                    error="Backend unreachable (circuit breaker open)",
                    attempts=0
                )
        except Exception as e:
            logger.warning(f"Circuit breaker status check failed: {e}")
        
        start_time = time.time()
        last_error = None
        
        for attempt in range(1, self.max_retries + 1):
            try:
                logger.info(
                    f"Uploading evidence (attempt {attempt}/{self.max_retries}): "
                    f"{file_path.name} for violation {violation_id}"
                    f"{f' [corr={correlation_id}]' if correlation_id else ''}"
                )
                
                # Wrap in circuit breaker
                def _upload():
                    # Prepare multipart/form-data request
                    with open(file_path, 'rb') as f:
                        files = {
                            'file': (file_path.name, f, self._get_content_type(file_path))
                        }
                        
                        # Backend expects 'evidenceId' as the grouping folder identifier
                        data = {
                            'evidenceId': violation_id,  # Use violation UUID as evidence folder
                            'type': metadata.get('file_type', 'frame') if metadata else 'frame'
                        }
                        
                        # Add metadata fields if provided
                        if metadata:
                            if 'frame_number' in metadata:
                                data['frameNumber'] = str(metadata['frame_number'])
                            if 'timestamp' in metadata:
                                data['timestamp'] = str(metadata['timestamp'])
                        
                        # Prepare headers
                        headers = {
                            'X-API-Key': settings.backend_api_key
                        }
                        
                        # Add correlation ID if provided
                        if correlation_id:
                            headers['X-Correlation-ID'] = correlation_id
                        
                        # Send POST request to backend
                        response = requests.post(
                            self.upload_endpoint,
                            files=files,
                            data=data,
                            headers=headers,
                            timeout=self.timeout
                        )
                        
                        response.raise_for_status()
                        return response.json()
                
                # Execute with circuit breaker protection
                result_data = self.circuit_breaker.call(_upload)
                
                # Upload successful
                upload_duration = time.time() - start_time
                backend_url = result_data.get('data', {}).get('url', None)
                
                logger.info(
                    f"✅ Evidence upload successful: {file_path.name} → {backend_url} "
                    f"(duration: {upload_duration:.2f}s, attempt: {attempt})"
                )
                
                # Delete local file if requested
                if delete_after_upload:
                    try:
                        file_path.unlink()
                        logger.debug(f"Deleted local evidence file: {file_path}")
                    except Exception as del_err:
                        logger.warning(f"Failed to delete local file {file_path}: {del_err}")
                
                return UploadResult(
                    success=True,
                    backend_url=backend_url,
                    upload_duration=upload_duration,
                    attempts=attempt
                )
                
            except CircuitBreakerOpenError as cb_err:
                last_error = str(cb_err)
                logger.error(f"❌ {last_error}")
                break  # Don't retry if circuit is open
                
            except requests.exceptions.HTTPError as http_err:
                last_error = f"HTTP {http_err.response.status_code}: {http_err.response.text}"
                logger.error(
                    f"❌ Upload failed (attempt {attempt}/{self.max_retries}): {last_error}"
                )
                
                # Don't retry on 4xx client errors (except 429 rate limit)
                if 400 <= http_err.response.status_code < 500 and http_err.response.status_code != 429:
                    logger.error(f"Client error - not retrying: {last_error}")
                    break
                    
            except requests.exceptions.Timeout:
                last_error = f"Request timeout after {self.timeout}s"
                logger.error(
                    f"❌ Upload timeout (attempt {attempt}/{self.max_retries}): {file_path.name} "
                    f"{f'[corr={correlation_id}]' if correlation_id else ''}"
                )
                
            except Exception as e:
                last_error = str(e)
                logger.error(
                    f"❌ Upload error (attempt {attempt}/{self.max_retries}): {e} "
                    f"{f'[corr={correlation_id}]' if correlation_id else ''}"
                )
            
            # Wait before retry (exponential backoff)
            if attempt < self.max_retries:
                wait_time = 2 ** attempt  # 2s, 4s, 8s
                logger.info(f"Retrying in {wait_time}s...")
                time.sleep(wait_time)
        
        # All retries failed
        total_duration = time.time() - start_time
        logger.error(
            f"❌ Evidence upload failed after {self.max_retries} attempts: {file_path.name} "
            f"(error: {last_error}, duration: {total_duration:.2f}s)"
        )
        
        return UploadResult(
            success=False,
            error=last_error,
            upload_duration=total_duration,
            attempts=self.max_retries
        )
    
    def upload_batch(
        self,
        file_paths: list[Path],
        violation_id: str,
        metadata_list: Optional[list[Dict[str, Any]]] = None,
        delete_after_upload: bool = True
    ) -> Dict[str, UploadResult]:
        """
        Upload multiple evidence files for a single violation.
        
        Args:
            file_paths: List of file paths to upload
            violation_id: UUID of violation
            metadata_list: Optional list of metadata dicts (same length as file_paths)
            delete_after_upload: Delete local files after successful uploads
        
        Returns:
            Dict mapping file names to UploadResult
        """
        results = {}
        
        if metadata_list is None:
            metadata_list = [None] * len(file_paths)
        
        logger.info(f"Batch upload: {len(file_paths)} files for violation {violation_id}")
        
        for file_path, metadata in zip(file_paths, metadata_list):
            result = self.upload_evidence(
                file_path=file_path,
                violation_id=violation_id,
                metadata=metadata,
                delete_after_upload=delete_after_upload
            )
            results[file_path.name] = result
        
        successful = sum(1 for r in results.values() if r.success)
        logger.info(
            f"Batch upload complete: {successful}/{len(file_paths)} successful for violation {violation_id}"
        )
        
        return results
    
    def _get_content_type(self, file_path: Path) -> str:
        """Determine content type from file extension."""
        ext = file_path.suffix.lower()
        
        content_types = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.mp4': 'video/mp4',
            '.avi': 'video/x-msvideo',
            '.mov': 'video/quicktime',
            '.webm': 'video/webm'
        }
        
        return content_types.get(ext, 'application/octet-stream')


# Global instance
evidence_uploader = EvidenceUploader()
