/**
 * Evidence Pipeline Diagnostic Tool
 * Tests complete evidence flow from DB → Backend → Frontend
 */

import { Violation } from './src/models/index.js';
import logger from './src/utils/logger.js';
import fs from 'fs';
import path from 'path';

async function diagnoseEvidencePipeline() {
  console.log('\n🔍 EVIDENCE PIPELINE DIAGNOSTIC REPORT');
  console.log('=' .repeat(80));
  
  try {
    // Fetch a few recent violations with evidence
    const violations = await Violation.findAll({
      limit: 5,
      order: [['createdAt', 'DESC']],
      raw: true
    });
    
    if (violations.length === 0) {
      console.log('❌ No violations found in database');
      return;
    }
    
    console.log(`\n📊 Analyzing ${violations.length} violations...\n`);
    
    for (const v of violations) {
      console.log(`\n${'─'.repeat(80)}`);
      console.log(`🎯 VIOLATION ID: ${v.id}`);
      console.log(`   Type: ${v.violationType}`);
      console.log(`   Status: ${v.status}`);
      console.log(`   Vehicle: ${v.detectedVehicleNumber || 'N/A'}`);
      
      // DATABASE FIELDS
      console.log('\n📦 DATABASE FIELDS:');
      console.log(`   evidenceFramePath:      ${v.evidenceFramePath || '(null)'}`);
      console.log(`   cloudinaryFrameUrl:     ${v.cloudinaryFrameUrl || '(null)'}`);
      console.log(`   evidenceVideoClipPath:  ${v.evidenceVideoClipPath || '(null)'}`);
      console.log(`   cloudinaryClipUrl:      ${v.cloudinaryClipUrl || '(null)'}`);
      
      // AI METADATA
      if (v.aiDetectionMetadata) {
        console.log('\n🤖 AI METADATA:');
        console.log(`   evidence_image_url:     ${v.aiDetectionMetadata.evidence_image_url || '(null)'}`);
        console.log(`   annotated_path:         ${v.aiDetectionMetadata.annotated_path || '(null)'}`);
        console.log(`   snapshot_path:          ${v.aiDetectionMetadata.snapshot_path || '(null)'}`);
        console.log(`   evidence_video_clip_path: ${v.aiDetectionMetadata.evidence_video_clip_path || '(null)'}`);
      } else {
        console.log('\n🤖 AI METADATA: (null)');
      }
      
      // FILE EXISTENCE CHECK
      console.log('\n💾 FILE EXISTENCE CHECK:');
      
      const pathsToCheck = [
        v.evidenceFramePath,
        v.aiDetectionMetadata?.annotated_path,
        v.aiDetectionMetadata?.snapshot_path,
        v.aiDetectionMetadata?.evidence_image_url,
        v.cloudinaryFrameUrl
      ].filter(Boolean);
      
      for (const filepath of pathsToCheck) {
        // Skip if absolute URL
        if (filepath.startsWith('http://') || filepath.startsWith('https://')) {
          console.log(`   ✅ ${filepath} (external URL - skipping check)`);
          continue;
        }
        
        // Clean and resolve path
        let cleanPath = filepath
          .replace(/\\/g, '/')
          .replace(/^uploads\//, '')
          .replace(/^evidence\//, '');
        
        const absolutePath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);
        const exists = fs.existsSync(absolutePath);
        
        console.log(`   ${exists ? '✅' : '❌'} ${filepath}`);
        if (exists) {
          const stats = fs.statSync(absolutePath);
          console.log(`      → Size: ${(stats.size / 1024).toFixed(2)} KB`);
          console.log(`      → Absolute: ${absolutePath}`);
        }
      }
      
      // URL RESOLUTION LOGIC
      console.log('\n🔗 URL RESOLUTION (Backend Logic):');
      
      let resolvedImageUrl = null;
      if (v.aiDetectionMetadata?.evidence_image_url) {
        resolvedImageUrl = v.aiDetectionMetadata.evidence_image_url;
        console.log(`   Priority 1: evidence_image_url → ${resolvedImageUrl}`);
      } else if (v.cloudinaryFrameUrl) {
        resolvedImageUrl = v.cloudinaryFrameUrl;
        console.log(`   Priority 2: cloudinaryFrameUrl → ${resolvedImageUrl}`);
      } else if (v.aiDetectionMetadata?.annotated_path) {
        resolvedImageUrl = v.aiDetectionMetadata.annotated_path;
        console.log(`   Priority 3: annotated_path → ${resolvedImageUrl}`);
      } else if (v.aiDetectionMetadata?.snapshot_path) {
        resolvedImageUrl = v.aiDetectionMetadata.snapshot_path;
        console.log(`   Priority 4: snapshot_path → ${resolvedImageUrl}`);
      } else if (v.evidenceFramePath) {
        resolvedImageUrl = v.evidenceFramePath;
        console.log(`   Priority 5: evidenceFramePath → ${resolvedImageUrl}`);
      } else {
        console.log(`   ❌ No evidence URL available`);
      }
      
      // FINAL URL CONSTRUCTION
      if (resolvedImageUrl) {
        if (resolvedImageUrl.startsWith('http://') || resolvedImageUrl.startsWith('https://')) {
          console.log(`   ✅ FINAL URL: ${resolvedImageUrl} (absolute)`);
        } else {
          const backendUrl = `http://localhost:5001/uploads/evidence/${resolvedImageUrl.replace(/^uploads\/|^evidence\//, '')}`;
          console.log(`   ✅ FINAL URL: ${backendUrl} (constructed)`);
        }
      }
    }
    
    console.log('\n' + '='.repeat(80));
    console.log('✅ DIAGNOSTIC COMPLETE\n');
    
  } catch (error) {
    console.error('❌ Diagnostic failed:', error.message);
    console.error(error.stack);
  }
  
  process.exit(0);
}

// Run diagnostic
diagnoseEvidencePipeline();
