import os
from functools import lru_cache
from pydantic_settings import BaseSettings
from typing import List
from urllib.parse import urlparse

class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Server Configuration
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False
    workers: int = 4
    node_env: str = "development"  # Standardized environment variable
    environment: str = "development"  # Alias for node_env (used by main.py)
    version: str = "1.0.0"
    
    # API Security
    # API key for authenticating requests from backend/frontend
    api_key: str = os.getenv("API_KEY", "")
    if not api_key:
        raise ValueError("API_KEY environment variable is missing")
    
    # CORS Configuration - support multiple origins (comma-separated)
    allowed_origins: str = "http://localhost:5173,http://localhost:3000,http://localhost:5001"
    allowed_hosts: str = "localhost,127.0.0.1"
    
    # Model Configuration
    model_path: str = "./models"
    yolo_model: str = "yolov8n.pt"
    confidence_threshold: float = 0.5
    allow_mock_detection: bool = False  # Set to True only for demo/testing
    
    # Video Processing Configuration
    frame_sample_rate: int = 30  # Frames to sample (higher = faster, lower = more accurate)
    max_video_duration: int = 3600  # Maximum video length in seconds (1 hour)
    processing_timeout: int = 600  # Processing timeout in seconds (10 minutes)
    
    # Storage Paths
    temp_dir: str = "./temp"
    upload_path: str = "./uploads"
    upload_dir: str = "./uploads"  # Alias for upload_path
    evidence_dir: str = "./data/evidence"
    visualization_mode: bool = True  # Draw bounding boxes on frames
    
    # Backend API Integration
    backend_url: str = "http://localhost:5001/api/v1"
    
    # Database (optional - for fetching violation rules from backend DB)
    database_url: str = ""
    
    # Logging
    log_level: str = "INFO"
    log_file: str = "./logs/ai-service.log"
    log_dir: str = "./logs"
    
    # Cloudinary Configuration (Unified URL format)
    # Format: cloudinary://api_key:api_secret@cloud_name
    cloudinary_url: str = ""
    
    # Legacy support (override if set, but cloudinary_url takes priority)
    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: str = ""
    
    @property
    def allowed_hosts_list(self) -> List[str]:
        """Parse allowed hosts from comma-separated string."""
        return [h.strip() for h in self.allowed_hosts.split(",")]
    
    @property
    def allowed_origins_list(self) -> List[str]:
        """Parse allowed origins from comma-separated string."""
        return [o.strip() for o in self.allowed_origins.split(",")]
    
    @property
    def cloudinary_config(self) -> dict:
        """Parse Cloudinary configuration from unified URL or individual vars."""
        # Priority 1: CLOUDINARY_URL (unified format)
        if self.cloudinary_url:
            try:
                parsed = urlparse(self.cloudinary_url)
                return {
                    "cloud_name": parsed.hostname,
                    "api_key": parsed.username,
                    "api_secret": parsed.password
                }
            except Exception as e:
                print(f"[Cloudinary] Invalid CLOUDINARY_URL format: {e}")
                return {}
        
        # Priority 2: Individual environment variables (backward compatibility)
        if self.cloudinary_cloud_name and self.cloudinary_api_key and self.cloudinary_api_secret:
            return {
                "cloud_name": self.cloudinary_cloud_name,
                "api_key": self.cloudinary_api_key,
                "api_secret": self.cloudinary_api_secret
            }
        
        return {}
    
    @property
    def is_cloudinary_configured(self) -> bool:
        """Check if Cloudinary credentials are configured."""
        config = self.cloudinary_config
        return bool(config.get("cloud_name") and config.get("api_key") and config.get("api_secret"))
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False
        extra = "ignore"  # Ignore extra fields from .env that aren't defined


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


settings = get_settings()