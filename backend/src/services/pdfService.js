/**
 * PDF Generation Service - E-Challan
 * Generates professional government-style traffic violation challans
 */

import PDFDocument from 'pdfkit';
import axios from 'axios';
import path from 'path';
import fs from 'fs';
import logger from '../utils/logger.js';

class PDFService {
  /**
   * Generate E-Challan PDF for a violation
   * @param {Object} violation - Violation data with all associations
   * @returns {PDFDocument} - PDF stream
   */
  async generateEChallan(violation) {
    return new Promise(async (resolve, reject) => {
      try {
        // Create PDF document with A4 size and proper margins
        const doc = new PDFDocument({
          size: 'A4',
          margins: {
            top: 40,
            bottom: 40,
            left: 40,
            right: 40
          }
        });

        const pageWidth = 595.28; // A4 width in points
        const pageHeight = 841.89; // A4 height in points
        const leftMargin = 40;
        const rightMargin = 40;
        const contentWidth = pageWidth - leftMargin - rightMargin;

        // ==================== HEADER SECTION ====================
        
        // Government Header Background (Deep Navy Blue)
        doc.rect(0, 0, pageWidth, 105)
           .fill('#1e3a8a');

        // Emblem Simulation (Triple horizontal lines - Ashoka Pillar inspired)
        doc.moveTo(leftMargin + (contentWidth / 2) - 30, 15)
           .lineTo(leftMargin + (contentWidth / 2) + 30, 15)
           .lineWidth(2)
           .strokeColor('#fbbf24')
           .stroke();
        
        doc.moveTo(leftMargin + (contentWidth / 2) - 25, 19)
           .lineTo(leftMargin + (contentWidth / 2) + 25, 19)
           .lineWidth(1.5)
           .strokeColor('#fbbf24')
           .stroke();
        
        doc.moveTo(leftMargin + (contentWidth / 2) - 20, 22)
           .lineTo(leftMargin + (contentWidth / 2) + 20, 22)
           .lineWidth(1)
           .strokeColor('#fbbf24')
           .stroke();

        // Government of India - Main Title
        doc.fontSize(22)
           .font('Helvetica-Bold')
           .fillColor('#ffffff')
           .text('GOVERNMENT OF INDIA', leftMargin, 32, {
             align: 'center',
             width: contentWidth
           });

        // Traffic Police Department
        doc.fontSize(15)
           .font('Helvetica-Bold')
           .fillColor('#fbbf24')
           .text('TRAFFIC POLICE DEPARTMENT', leftMargin, 56, {
             align: 'center',
             width: contentWidth
           });

        // Subtitle
        doc.fontSize(8)
           .font('Helvetica')
           .fillColor('#cbd5e1')
           .text('Automated Traffic Violation Detection System', leftMargin, 76, {
             align: 'center',
             width: contentWidth
           });

        // Bottom border of header
        doc.moveTo(0, 105)
           .lineTo(pageWidth, 105)
           .lineWidth(3)
           .strokeColor('#fbbf24')
           .stroke();

        // Reset fill color for body content
        doc.fillColor('#000000');

        let currentY = 125;

        // ==================== E-CHALLAN TITLE ====================
        
        doc.fontSize(20)
           .font('Helvetica-Bold')
           .fillColor('#b91c1c')
           .text('E-CHALLAN', leftMargin, currentY, {
             align: 'center',
             width: contentWidth
           })
           .fillColor('#000000');

        currentY += 32;

        // ==================== CHALLAN INFO BOX ====================
        
        // Challan Number Box (highlighted)
        if (violation.challanNumber) {
          const boxY = currentY;
          doc.roundedRect(leftMargin, boxY, contentWidth, 32, 4)
             .fillAndStroke('#fef9e7', '#d97706');

          doc.fontSize(9)
             .font('Helvetica-Bold')
             .fillColor('#78350f')
             .text('Challan Number:', leftMargin + 15, boxY + 11);

          doc.fontSize(13)
             .font('Helvetica-Bold')
             .fillColor('#000000')
             .text(violation.challanNumber, leftMargin + 115, boxY + 9);

          currentY = boxY + 45;
        }

        // ==================== VIOLATION DETAILS CARD ====================
        
        // Card border
        const cardY = currentY;
        doc.roundedRect(leftMargin, cardY, contentWidth, 155, 6)
           .lineWidth(1.5)
           .strokeColor('#94a3b8')
           .stroke();

        // Card header
        doc.rect(leftMargin, cardY, contentWidth, 28)
           .fill('#f8fafc');

        doc.fontSize(11)
           .font('Helvetica-Bold')
           .fillColor('#334155')
           .text('VIOLATION DETAILS', leftMargin + 15, cardY + 9);

        doc.fillColor('#000000');

        // Violation details rows
        let detailY = cardY + 45;
        const labelX = leftMargin + 20;
        const valueX = leftMargin + 160;
        const rowHeight = 22;

        // Helper function for detail rows
        const addDetailRow = (label, value, y) => {
          doc.fontSize(9)
             .font('Helvetica-Bold')
             .fillColor('#64748b')
             .text(label + ':', labelX, y);

          doc.fontSize(10)
             .font('Helvetica')
             .fillColor('#000000')
             .text(value || 'N/A', valueX, y, {
               width: contentWidth - 180
             });
          return y + rowHeight;
        };

        // Violation Type (highlighted in red)
        doc.fontSize(9)
           .font('Helvetica-Bold')
           .fillColor('#64748b')
           .text('Violation Type:', labelX, detailY);

        doc.fontSize(10)
           .font('Helvetica-Bold')
           .fillColor('#b91c1c')
           .text(violation.violationType?.replace(/_/g, ' ').toUpperCase() || 'UNKNOWN', valueX, detailY);

        doc.fillColor('#000000');
        detailY += rowHeight;

        // Vehicle Number
        detailY = addDetailRow('Vehicle Number', 
          violation.detectedVehicleNumber || violation.vehicle?.registrationNumber || 'Unidentified', 
          detailY);

        // Date & Time
        const violationDate = violation.violationTime ? new Date(violation.violationTime) : new Date(violation.createdAt);
        detailY = addDetailRow('Date & Time', 
          violationDate.toLocaleString('en-IN', { 
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
            timeZone: 'Asia/Kolkata' 
          }), 
          detailY);

        // Location
        detailY = addDetailRow('Location', 
          violation.location || violation.video?.location || 'Not specified', 
          detailY);

        // Camera ID
        addDetailRow('Camera ID', 
          violation.video?.cameraId || 'N/A', 
          detailY);

        currentY = cardY + 170;

        // ==================== FINE AMOUNT & PAYMENT STATUS ====================
        
        // Fine Amount Box
        const fineBoxY = currentY;
        doc.roundedRect(leftMargin, fineBoxY, (contentWidth / 2) - 5, 52, 4)
           .fillAndStroke('#eff6ff', '#2563eb');

        doc.fontSize(9)
           .font('Helvetica')
           .fillColor('#1e3a8a')
           .text('FINE AMOUNT', leftMargin + 15, fineBoxY + 10);

        doc.fontSize(18)
           .font('Helvetica-Bold')
           .fillColor('#1e293b')
           .text(`₹${(violation.fineAmount || 0).toLocaleString('en-IN')}`, leftMargin + 15, fineBoxY + 26);

        // Payment Status Box
        const statusBoxX = leftMargin + (contentWidth / 2) + 5;
        const isPaid = violation.status === 'paid';
        const statusBg = isPaid ? '#f0fdf4' : '#fef2f2';
        const statusBorder = isPaid ? '#16a34a' : '#dc2626';
        const statusColor = isPaid ? '#15803d' : '#991b1b';
        const statusText = isPaid ? 'PAID' : 'PENDING';

        doc.roundedRect(statusBoxX, fineBoxY, (contentWidth / 2) - 5, 52, 4)
           .fillAndStroke(statusBg, statusBorder);

        doc.fontSize(9)
           .font('Helvetica')
           .fillColor(statusColor)
           .text('PAYMENT STATUS', statusBoxX + 15, fineBoxY + 10);

        doc.fontSize(15)
           .font('Helvetica-Bold')
           .fillColor(statusColor)
           .text(statusText, statusBoxX + 15, fineBoxY + 28);

        doc.fillColor('#000000');
        currentY = fineBoxY + 65;

        // AI Confidence (if available)
        if (violation.aiConfidenceScore) {
          // Fix: Clamp between 0-100 and round to 2 decimals max
          const rawConfidence = violation.aiConfidenceScore > 1 
            ? Math.min(violation.aiConfidenceScore, 100) 
            : Math.min(violation.aiConfidenceScore * 100, 100);
          const confidencePercent = Math.max(0, rawConfidence).toFixed(2);
          const normalizedScore = Math.max(0, Math.min(violation.aiConfidenceScore > 1 ? violation.aiConfidenceScore / 100 : violation.aiConfidenceScore, 1));
          
          const confBoxY = currentY + 5;
          
          // Confidence card box
          doc.roundedRect(leftMargin, confBoxY, contentWidth, 40, 4)
             .lineWidth(1)
             .strokeColor('#cbd5e1')
             .stroke();

          doc.rect(leftMargin, confBoxY, contentWidth, 28)
             .fill('#fafafa');

          doc.fontSize(9)
             .font('Helvetica-Bold')
             .fillColor('#475569')
             .text('AI Detection Confidence', leftMargin + 15, confBoxY + 9);

          // Confidence bar background
          const barWidth = 200;
          const barHeight = 10;
          const barX = leftMargin + 200;
          const barY = confBoxY + 8;
          
          doc.roundedRect(barX, barY, barWidth, barHeight, 2)
             .fillAndStroke('#e2e8f0', '#cbd5e1');

          // Confidence bar fill (based on normalized score)
          const fillWidth = Math.max(0, barWidth * normalizedScore);
          const barColor = normalizedScore >= 0.8 ? '#10b981' : 
                           normalizedScore >= 0.6 ? '#3b82f6' :
                           normalizedScore >= 0.4 ? '#f59e0b' : '#ef4444';
          
          if (fillWidth > 0) {
            doc.roundedRect(barX, barY, fillWidth, barHeight, 2)
               .fill(barColor);
          }

          // Percentage text - accurate display
          doc.fontSize(10)
             .font('Helvetica-Bold')
             .fillColor('#1e293b')
             .text(`${confidencePercent}%`, barX + barWidth + 10, barY - 1);

          doc.fillColor('#000000');
          currentY = confBoxY + 50;
        }

        // ==================== PAYMENT DETAILS (IF PAID) ====================
        
        if (violation.status === 'paid' && violation.payments && violation.payments.length > 0) {
          const payment = violation.payments[0];
          const paymentBoxY = currentY + 10;
          
          // Payment details box
          doc.roundedRect(leftMargin, paymentBoxY, contentWidth, 80, 8)
             .lineWidth(1.5)
             .strokeColor('#22c55e')
             .stroke();

          // Header
          doc.rect(leftMargin, paymentBoxY, contentWidth, 25)
             .fill('#f0fdf4');

          doc.fontSize(11)
             .font('Helvetica-Bold')
             .fillColor('#166534')
             .text('✓ PAYMENT DETAILS', leftMargin + 15, paymentBoxY + 8);

          doc.fillColor('#000000');

          let payY = paymentBoxY + 35;
          const payLabelX = leftMargin + 20;
          const payValueX = leftMargin + 150;

          if (payment.receiptNumber) {
            doc.fontSize(9)
               .font('Helvetica-Bold')
               .fillColor('#64748b')
               .text('Receipt No:', payLabelX, payY);
            
            doc.fontSize(9)
               .font('Helvetica')
               .fillColor('#000000')
               .text(payment.receiptNumber, payValueX, payY);
            
            payY += 16;
          }

          if (payment.paidAt) {
            doc.fontSize(9)
               .font('Helvetica-Bold')
               .fillColor('#64748b')
               .text('Payment Date:', payLabelX, payY);
            
            doc.fontSize(9)
               .font('Helvetica')
               .fillColor('#000000')
               .text(new Date(payment.paidAt).toLocaleString('en-IN', {
                 day: '2-digit',
                 month: 'short',
                 year: 'numeric',
                 hour: '2-digit',
                 minute: '2-digit',
                 hour12: true,
                 timeZone: 'Asia/Kolkata'
               }), payValueX, payY);
            
            payY += 16;
          }

          if (payment.gatewayTransactionId) {
            doc.fontSize(9)
               .font('Helvetica-Bold')
               .fillColor('#64748b')
               .text('Transaction ID:', payLabelX, payY);
            
            doc.fontSize(8)
               .font('Helvetica')
               .fillColor('#000000')
               .text(payment.gatewayTransactionId, payValueX, payY);
          }

          currentY = paymentBoxY + 95;
        }

        // ==================== EVIDENCE SECTION ====================
        
        currentY += 15;
        const evidenceBoxY = currentY;

        // Evidence section header
        doc.fontSize(12)
           .font('Helvetica-Bold')
           .fillColor('#1e293b')
           .text('VIOLATION EVIDENCE', leftMargin, evidenceBoxY);

        currentY = evidenceBoxY + 25;

        // Evidence image embedding
        // Priority: Cloudinary URL > Local files from multiple locations
        let evidenceUrl = violation.cloudinaryFrameUrl;
        let imageBuffer = null;
        
        // Try multiple evidence sources
        const evidenceSources = [
          violation.cloudinaryFrameUrl,
          violation.aiDetectionMetadata?.annotated_path,
          violation.aiDetectionMetadata?.snapshot_path,
          violation.evidenceFramePath
        ].filter(Boolean);
        
        for (const source of evidenceSources) {
          if (!source) continue;
          
          try {
            if (source.startsWith('http://') || source.startsWith('https://')) {
              // Download image from remote URL (Cloudinary, etc.)
              logger.info(`Downloading evidence image from: ${source.substring(0, 50)}...`);
              const response = await axios.get(source, {
                responseType: 'arraybuffer',
                timeout: 15000,
                headers: {
                  'User-Agent': 'AI-TrafficCam-PDF-Generator/1.0'
                }
              });
              imageBuffer = Buffer.from(response.data);
              evidenceUrl = source;
              logger.info('Evidence image downloaded successfully from URL');
              break; // Got image, stop trying
            } else {
              // Try loading from local filesystem
              const cleanPath = source
                .replace(/\\/g, '/')
                .replace(/^uploads\//, '')
                .replace(/^evidence\//, '');
              
              // Check backend uploads directory
              let localPath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);
              
              // If not found, check AI service directory
              if (!fs.existsSync(localPath)) {
                localPath = path.join(process.cwd(), '..', 'ai-service', 'data', 'evidence', cleanPath);
              }
              
              if (fs.existsSync(localPath)) {
                imageBuffer = fs.readFileSync(localPath);
                evidenceUrl = source;
                logger.info(`Evidence image loaded from local file: ${localPath}`);
                break; // Got image, stop trying
              }
            }
          } catch (err) {
            logger.warn(`Failed to load evidence from ${source}: ${err.message}`);
            // Continue to next source
          }
        }
        
        if (imageBuffer) {
          try {
            // Draw image border box
            const imgBoxY = currentY;
            const imgBoxHeight = 250;
            
            doc.roundedRect(leftMargin, imgBoxY, contentWidth, imgBoxHeight, 5)
               .lineWidth(1)
               .strokeColor('#cbd5e1')
               .stroke();

            // Embed image within the box with padding
            const imgPadding = 10;
            const maxImgWidth = contentWidth - (imgPadding * 2);
            const maxImgHeight = imgBoxHeight - (imgPadding * 2);

            doc.image(imageBuffer, leftMargin + imgPadding, imgBoxY + imgPadding, {
              fit: [maxImgWidth, maxImgHeight],
              align: 'center',
              valign: 'center'
            });

            currentY = imgBoxY + imgBoxHeight + 8;

            // Image caption
            doc.fontSize(8)
               .font('Helvetica-Oblique')
               .fillColor('#64748b')
               .text('↑ Violation captured by automated traffic surveillance system', leftMargin, currentY, {
                 align: 'center',
                 width: contentWidth
               });

            currentY += 20;
            
          } catch (imageError) {
            logger.warn(`Failed to embed evidence image: ${imageError.message}`);
            
            // Fallback box
            const fallbackBoxY = currentY;
            doc.roundedRect(leftMargin, fallbackBoxY, contentWidth, 80, 5)
               .fillAndStroke('#fef3c7', '#f59e0b');

            doc.fontSize(10)
               .font('Helvetica-Bold')
               .fillColor('#92400e')
               .text('⚠ Evidence Image Could Not Be Loaded', leftMargin + 15, fallbackBoxY + 20, {
                 align: 'center',
                 width: contentWidth - 30
               });

            doc.fontSize(8)
               .font('Helvetica')
               .fillColor('#78350f')
               .text('The evidence image is available online but could not be embedded in this PDF.', leftMargin + 15, fallbackBoxY + 40, {
                 align: 'center',
                 width: contentWidth - 30
               });

            doc.fontSize(7)
               .font('Helvetica-Oblique')
               .fillColor('#a16207')
               .text(`URL: ${evidenceUrl.substring(0, 70)}...`, leftMargin + 15, fallbackBoxY + 58, {
                 align: 'center',
                 width: contentWidth - 30
               });

            currentY = fallbackBoxY + 95;
          }
        } else {
          // No evidence available box
          const noEvidenceBoxY = currentY;
          doc.roundedRect(leftMargin, noEvidenceBoxY, contentWidth, 60, 5)
             .fillAndStroke('#f3f4f6', '#9ca3af');

          doc.fontSize(10)
             .font('Helvetica-Oblique')
             .fillColor('#6b7280')
             .text('No evidence image available at the time of generation', leftMargin + 15, noEvidenceBoxY + 23, {
               align: 'center',
               width: contentWidth - 30
             });

          currentY = noEvidenceBoxY + 75;
        }

        // ==================== FOOTER SECTION ====================
        
        const footerY = pageHeight - 75;

        // Footer divider (double line for official look)
        doc.moveTo(leftMargin, footerY)
           .lineTo(pageWidth - rightMargin, footerY)
           .lineWidth(2)
           .strokeColor('#1e3a8a')
           .stroke();

        doc.moveTo(leftMargin, footerY + 3)
           .lineTo(pageWidth - rightMargin, footerY + 3)
           .lineWidth(0.5)
           .strokeColor('#fbbf24')
           .stroke();

        // Disclaimer
        doc.fontSize(7)
           .font('Helvetica-Oblique')
           .fillColor('#64748b')
           .text('This is a computer-generated e-challan. No physical signature is required for validity.', 
                 leftMargin, footerY + 12, {
             align: 'center',
             width: contentWidth
           });

        // Safety message (official tagline)
        doc.fontSize(9)
           .font('Helvetica-Bold')
           .fillColor('#b91c1c')
           .text('Safe Drive, Save Life', leftMargin, footerY + 26, {
             align: 'center',
             width: contentWidth
           });

        // Generation timestamp
        doc.fontSize(7)
           .font('Helvetica')
           .fillColor('#94a3b8')
           .text(`Generated: ${new Date().toLocaleString('en-IN', { 
             day: '2-digit',
             month: 'short', 
             year: 'numeric',
             hour: '2-digit',
             minute: '2-digit',
             hour12: true,
             timeZone: 'Asia/Kolkata' 
           })}`, 
           leftMargin, footerY + 42, {
             align: 'right',
             width: contentWidth
           });

        doc.fillColor('#000000');

        // Finalize PDF
        doc.end();
        
        resolve(doc);
      } catch (error) {
        logger.error('PDF generation error:', error);
        reject(error);
      }
    });
  }
}

export default new PDFService();
