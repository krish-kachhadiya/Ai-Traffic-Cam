import axios from 'axios';
import config from '../config/index.js';
import { TrafficVideo, Violation, Vehicle, ViolationRule } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';
import { generateChallanNumber, calculateDueDate } from '../utils/helpers.js';

class AIService {
  constructor() {
    this.aiClient = axios.create({
      baseURL: config.aiService.url,
      timeout: 300000, // 5 minutes for video processing
      headers: {
        'X-API-Key': config.aiService.apiKey,
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Send video for AI processing
   */
  async processVideo(videoId, videoPath, metadata = {}) {
    try {
      logger.info(`Starting AI processing for video: ${videoId}`);

      // Update video status to processing
      await TrafficVideo.update(
        { 
          processingStatus: 'processing',
          processingStartedAt: new Date()
        },
        { where: { id: videoId } }
      );

      // Call AI service
      const response = await this.aiClient.post('/api/v1/process-video', {
        video_id: videoId,
        video_path: videoPath,
        metadata: {
          location: metadata.location,
          camera_id: metadata.cameraId,
          latitude: metadata.latitude,
          longitude: metadata.longitude,
          recording_time: metadata.recordingStartTime
        }
      });

      if (response.data.success) {
        // Process detected violations
        const violations = await this.processDetectedViolations(
          videoId,
          response.data.violations,
          metadata
        );

        // Store detections along with metadata for CCTV overlay playback
        const aiProcessingMetadata = {
          ...response.data.metadata,
          detections: response.data.detections || [], // Store all detections for overlay
          processing_time: response.data.processing_time
        };

        // Update video status
        await TrafficVideo.update(
          {
            processingStatus: 'completed',
            processingCompletedAt: new Date(),
            framesExtracted: response.data.frames_processed || 0,
            violationsDetected: violations.length,
            aiProcessingMetadata
          },
          { where: { id: videoId } }
        );

        logger.info(`AI processing completed for video: ${videoId}, violations found: ${violations.length}`);

        return {
          success: true,
          videoId,
          violationsDetected: violations.length,
          violations,
          processingTime: response.data.processing_time
        };
      } else {
        throw new Error(response.data.error || 'AI processing failed');
      }
    } catch (error) {
      logger.error(`AI processing error for video ${videoId}:`, error);

      // Update video status to failed
      await TrafficVideo.update(
        {
          processingStatus: 'failed',
          processingError: error.message
        },
        { where: { id: videoId } }
      );

      throw new AppError(
        'Video processing failed. Please try again later.',
        500,
        'AI_PROCESSING_ERROR',
        { videoId, error: error.message }
      );
    }
  }

  /**
   * Process detected violations from AI response
   */
  async processDetectedViolations(videoId, aiViolations, metadata) {
    const createdViolations = [];

    for (const aiViolation of aiViolations) {
      try {
        // Get violation rule for fine calculation
        const rule = await ViolationRule.findOne({
          where: { violationType: aiViolation.type, isActive: true }
        });

        if (!rule) {
          logger.warn(`No active rule found for violation type: ${aiViolation.type}`);
          continue;
        }

        // Check confidence threshold
        if (aiViolation.confidence < rule.minConfidenceThreshold) {
          logger.info(`Skipping violation with low confidence: ${aiViolation.confidence}% (threshold: ${rule.minConfidenceThreshold}%)`);
          continue;
        }

        // Try to match vehicle
        let vehicleId = null;
        if (aiViolation.vehicle_number) {
          const vehicle = await Vehicle.findOne({
            where: { registrationNumber: aiViolation.vehicle_number.toUpperCase() }
          });
          if (vehicle) {
            vehicleId = vehicle.id;
          }
        }

        // Calculate fine amount (check for repeat offender)
        let fineAmount = parseFloat(rule.baseFineAmount);
        
        if (vehicleId) {
          const previousViolations = await Violation.count({
            where: { 
              vehicleId,
              status: ['approved', 'paid']
            }
          });
          
          if (previousViolations > 0) {
            fineAmount *= parseFloat(rule.repeatOffenderMultiplier);
            if (rule.maxFineAmount) {
              fineAmount = Math.min(fineAmount, parseFloat(rule.maxFineAmount));
            }
          }
        }

        // Create violation record
        const violation = await Violation.create({
          videoId,
          vehicleId,
          detectedVehicleNumber: aiViolation.vehicle_number?.toUpperCase(),
          violationType: aiViolation.type,
          violationCode: rule.violationCode,
          fineAmount,
          location: metadata.location,
          latitude: metadata.latitude,
          longitude: metadata.longitude,
          violationTime: new Date(aiViolation.timestamp) || new Date(),
          frameNumber: aiViolation.frame_number,
          frameTimestamp: aiViolation.frame_timestamp,
          evidenceFramePath: aiViolation.evidence_frame_path,
          aiConfidenceScore: aiViolation.confidence,
          aiExplanation: this.generateExplanation(aiViolation),
          aiDetectionMetadata: {
            boundingBox: aiViolation.bounding_box,
            detectedObjects: aiViolation.detected_objects,
            signalState: aiViolation.signal_state,
            speedDetected: aiViolation.speed_detected,
            speedLimit: aiViolation.speed_limit
          },
          status: 'pending_review',
          challanNumber: generateChallanNumber(),
          dueDate: calculateDueDate(rule.gracePeriodDays)
        });

        createdViolations.push(violation);
        logger.info(`Created violation record: ${violation.challanNumber}`);

      } catch (error) {
        logger.error('Error creating violation record:', error);
        // Continue processing other violations
      }
    }

    return createdViolations;
  }

  /**
   * Generate human-readable explanation for violation
   */
  generateExplanation(aiViolation) {
    const explanations = {
      red_light: () => {
        let explanation = `Vehicle crossed the stop line while the traffic signal was red.\n`;
        if (aiViolation.signal_duration) {
          explanation += `- Signal was red for ${aiViolation.signal_duration.toFixed(1)} seconds at the time of violation\n`;
        }
        if (aiViolation.vehicle_speed) {
          explanation += `- Vehicle was traveling at approximately ${aiViolation.vehicle_speed} km/h\n`;
        }
        explanation += `- No emergency vehicle indicators detected`;
        return explanation;
      },
      speed_violation: () => {
        return `Vehicle exceeded the speed limit.\n` +
          `- Detected speed: ${aiViolation.speed_detected} km/h\n` +
          `- Speed limit: ${aiViolation.speed_limit} km/h\n` +
          `- Excess speed: ${aiViolation.speed_detected - aiViolation.speed_limit} km/h`;
      },
      lane_violation: () => {
        return `Vehicle was detected violating lane discipline.\n` +
          `- ${aiViolation.lane_details || 'Improper lane change or driving in wrong lane detected'}\n` +
          `- Location marked on evidence frame`;
      },
      wrong_way: () => {
        return `Vehicle detected traveling in wrong direction.\n` +
          `- Vehicle was moving against the designated traffic flow\n` +
          `- This violation poses serious safety risk`;
      },
      no_helmet: () => {
        return `Two-wheeler rider detected without wearing helmet.\n` +
          `- Helmet is mandatory as per traffic rules\n` +
          `- This violation applies to both rider and pillion`;
      },
      no_seatbelt: () => {
        return `Driver/passenger detected without wearing seatbelt.\n` +
          `- Seatbelt is mandatory for front seat occupants\n` +
          `- Detected occupant position: ${aiViolation.occupant_position || 'front seat'}`;
      },
      triple_riding: () => {
        return `More than two persons detected on a two-wheeler.\n` +
          `- Number of persons detected: ${aiViolation.persons_count || 3}\n` +
          `- Maximum allowed: 2 persons`;
      },
      signal_jump: () => {
        return `Vehicle jumped traffic signal before it turned green.\n` +
          `- Signal state at violation: ${aiViolation.signal_state || 'Red/Yellow'}\n` +
          `- Time to green: ${aiViolation.time_to_green || 'N/A'} seconds`;
      }
    };

    const generator = explanations[aiViolation.type];
    if (generator) {
      return generator();
    }

    return `Traffic violation detected: ${aiViolation.type}\n` +
      `- Confidence: ${aiViolation.confidence}%\n` +
      `- Evidence captured at frame ${aiViolation.frame_number}`;
  }

  /**
   * Analyze dispute using AI
   */
  async analyzeDispute(disputeData) {
    try {
      logger.info(`Analyzing dispute for violation: ${disputeData.violationId}`);

      const response = await this.aiClient.post('/api/v1/analyze-dispute', {
        dispute_id: disputeData.disputeId,
        violation_id: disputeData.violationId,
        dispute_reason: disputeData.disputeReason,
        detailed_explanation: disputeData.detailedExplanation,
        violation_details: disputeData.violationDetails,
        supporting_documents: disputeData.supportingDocuments
      });

      return {
        recommendation: response.data.recommendation,
        confidence: response.data.confidence,
        reason: response.data.reason,
        analysis: response.data.analysis
      };
    } catch (error) {
      logger.error('Dispute analysis error:', error);
      
      // Return manual review recommendation on error
      return {
        recommendation: 'manual_review',
        confidence: 0,
        reason: 'AI analysis unavailable. Manual review required.',
        analysis: null
      };
    }
  }

  /**
   * Get AI service health status
   */
  async getHealthStatus() {
    try {
      const response = await this.aiClient.get('/health', { timeout: 5000 });
      return {
        status: 'healthy',
        aiServiceStatus: response.data
      };
    } catch (error) {
      logger.error('AI service health check failed:', error);
      return {
        status: 'unhealthy',
        error: error.message
      };
    }
  }

  /**
   * Get AI processing statistics
   */
  async getProcessingStats(startDate, endDate) {
    try {
      const response = await this.aiClient.get('/api/v1/stats', {
        params: {
          start_date: startDate,
          end_date: endDate
        }
      });

      return response.data;
    } catch (error) {
      logger.error('Failed to get AI stats:', error);
      throw new AppError('Failed to retrieve AI statistics.', 500, 'AI_STATS_ERROR');
    }
  }
}

export default new AIService();
