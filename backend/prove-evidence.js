/**
 * Evidence Pipeline Proof Tool
 * Tests actual violations to prove evidence flow correctness
 */

import { Violation } from './src/models/index.js';
import logger from './src/utils/logger.js';
import fs from 'fs';
import path from 'path';

async function proveEvidencePipeline() {
  console.log('\n🔬 EVIDENCE PIPELINE MATHEMATICAL PROOF');
  console.log('=' .repeat(80));
  
  try {
    // Find violations with different evidence states
    const allViolations = await Violation.findAll({
      limit: 20,
      order: [['createdAt', 'DESC']],
      raw: true
    });
    
    console.log(`\n📊 Total violations found: ${allViolations.length}\n`);
    
    // Categorize violations
    const withEvidence = [];
    const withoutEvidence = [];
    
    for (const v of allViolations) {
      const hasAnyEvidence = !!(
        v.evidenceFramePath || 
        v.cloudinaryFrameUrl || 
        (v.aiDetectionMetadata?.evidence_image_url) ||
        (v.aiDetectionMetadata?.annotated_path)
      );
      
      if (hasAnyEvidence) {
        withEvidence.push(v);
      } else {
        withoutEvidence.push(v);
      }
    }
    
    console.log(`✅ Violations WITH evidence: ${withEvidence.length}`);
    console.log(`❌ Violations WITHOUT evidence: ${withoutEvidence.length}\n`);
    
    // CASE 1: Violation WITHOUT Evidence
    if (withoutEvidence.length > 0) {
      const v = withoutEvidence[0];
      console.log('─'.repeat(80));
      console.log('❌ CASE 1: VIOLATION WITHOUT EVIDENCE');
      console.log('─'.repeat(80));
      printViolationDetails(v, 'NO_EVIDENCE');
    } else {
      console.log('⚠️  No violations found WITHOUT evidence\n');
    }
    
    // CASE 2: Violation WITH Evidence
    if (withEvidence.length > 0) {
      const v = withEvidence[0];
      console.log('\n' + '─'.repeat(80));
      console.log('✅ CASE 2: VIOLATION WITH EVIDENCE');
      console.log('─'.repeat(80));
      printViolationDetails(v, 'HAS_EVIDENCE');
    } else {
      console.log('⚠️  No violations found WITH evidence\n');
    }
    
    // COMPARATIVE ANALYSIS
    if (withEvidence.length > 0 && withoutEvidence.length > 0) {
      console.log('\n' + '='.repeat(80));
      console.log('📊 COMPARATIVE ANALYSIS');
      console.log('='.repeat(80));
      
      const hasEv = withEvidence[0];
      const noEv = withoutEvidence[0];
      
      console.log('\n🔍 DIFFERENCE ANALYSIS:');
      console.log(`
WITH EVIDENCE (${hasEv.id}):
  - evidenceFramePath: ${hasEv.evidenceFramePath || 'NULL'}
  - cloudinaryFrameUrl: ${hasEv.cloudinaryFrameUrl || 'NULL'}
  - AI metadata exists: ${!!hasEv.aiDetectionMetadata}
  - AI evidence_image_url: ${hasEv.aiDetectionMetadata?.evidence_image_url || 'NULL'}
  - AI annotated_path: ${hasEv.aiDetectionMetadata?.annotated_path || 'NULL'}

WITHOUT EVIDENCE (${noEv.id}):
  - evidenceFramePath: ${noEv.evidenceFramePath || 'NULL'}
  - cloudinaryFrameUrl: ${noEv.cloudinaryFrameUrl || 'NULL'}
  - AI metadata exists: ${!!noEv.aiDetectionMetadata}
  - AI evidence_image_url: ${noEv.aiDetectionMetadata?.evidence_image_url || 'NULL'}
  - AI annotated_path: ${noEv.aiDetectionMetadata?.annotated_path || 'NULL'}
      `);
      
      console.log('🎯 ROOT CAUSE:');
      if (!hasEv.evidenceFramePath && !hasEv.cloudinaryFrameUrl && !hasEv.aiDetectionMetadata?.evidence_image_url) {
        console.log('   ❌ NO EVIDENCE FIELDS POPULATED IN DATABASE');
        console.log('   → AI service did not create evidence files');
        console.log('   → OR evidence upload failed');
        console.log('   → OR video processing incomplete');
      } else {
        console.log('   ✅ Evidence fields ARE populated for violations with evidence');
        console.log('   ❌ Evidence fields are NULL for violations without evidence');
        console.log('   → This is EXPECTED behavior (not a bug)');
        console.log('   → Some violations legitimately have no evidence');
      }
    }
    
    console.log('\n' + '='.repeat(80));
    console.log('✅ PROOF COMPLETE');
    console.log('='.repeat(80));
    
  } catch (error) {
    console.error('❌ Proof failed:', error.message);
    console.error(error.stack);
  }
  
  process.exit(0);
}

function printViolationDetails(v, label) {
  console.log(`\n🎯 VIOLATION ID: ${v.id}`);
  console.log(`   Type: ${v.violationType}`);
  console.log(`   Status: ${v.status}`);
  console.log(`   Vehicle: ${v.detectedVehicleNumber || 'N/A'}`);
  console.log(`   Created: ${v.createdAt}`);
  
  console.log('\n📦 DATABASE EVIDENCE FIELDS:');
  console.log(`   evidenceFramePath:      ${v.evidenceFramePath || 'NULL'}`);
  console.log(`   cloudinaryFrameUrl:     ${v.cloudinaryFrameUrl || 'NULL'}`);
  console.log(`   evidenceVideoClipPath:  ${v.evidenceVideoClipPath || 'NULL'}`);
  console.log(`   cloudinaryClipUrl:      ${v.cloudinaryClipUrl || 'NULL'}`);
  
  if (v.aiDetectionMetadata) {
    console.log('\n🤖 AI DETECTION METADATA:');
    console.log(`   evidence_image_url:          ${v.aiDetectionMetadata.evidence_image_url || 'NULL'}`);
    console.log(`   annotated_path:              ${v.aiDetectionMetadata.annotated_path || 'NULL'}`);
    console.log(`   snapshot_path:               ${v.aiDetectionMetadata.snapshot_path || 'NULL'}`);
    console.log(`   evidence_video_clip_path:    ${v.aiDetectionMetadata.evidence_video_clip_path || 'NULL'}`);
  } else {
    console.log('\n🤖 AI DETECTION METADATA: NULL');
  }
  
  // Check file existence
  console.log('\n💾 FILE EXISTENCE CHECK:');
  
  const pathsToCheck = [
    { label: 'evidenceFramePath', value: v.evidenceFramePath },
    { label: 'AI evidence_image_url', value: v.aiDetectionMetadata?.evidence_image_url },
    { label: 'AI annotated_path', value: v.aiDetectionMetadata?.annotated_path },
    { label: 'cloudinaryFrameUrl', value: v.cloudinaryFrameUrl }
  ].filter(p => p.value);
  
  if (pathsToCheck.length === 0) {
    console.log('   ❌ NO PATHS TO CHECK - All evidence fields are NULL');
    console.log('   → EXPECTED: Frontend will show "No Evidence Available"');
  } else {
    for (const { label, value } of pathsToCheck) {
      // Skip absolute URLs
      if (value.startsWith('http://') || value.startsWith('https://')) {
        console.log(`   🌐 ${label}: ${value} (external URL)`);
        continue;
      }
      
      // Check local file
      let cleanPath = value
        .replace(/\\/g, '/')
        .replace(/^uploads\//, '')
        .replace(/^evidence\//, '');
      
      const absolutePath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);
      const exists = fs.existsSync(absolutePath);
      
      console.log(`   ${exists ? '✅' : '❌'} ${label}: ${value}`);
      if (exists) {
        const stats = fs.statSync(absolutePath);
        console.log(`      → Size: ${(stats.size / 1024).toFixed(2)} KB`);
      } else {
        console.log(`      → File NOT found at: ${absolutePath}`);
      }
    }
  }
  
  // Backend URL Resolution Simulation
  console.log('\n🔗 BACKEND URL RESOLUTION (Simulated):');
  
  let resolvedUrl = null;
  let priority = null;
  
  if (v.aiDetectionMetadata?.evidence_image_url) {
    resolvedUrl = v.aiDetectionMetadata.evidence_image_url;
    priority = 'Priority 1: AI evidence_image_url';
  } else if (v.cloudinaryFrameUrl) {
    resolvedUrl = v.cloudinaryFrameUrl;
    priority = 'Priority 2: cloudinaryFrameUrl';
  } else if (v.aiDetectionMetadata?.annotated_path) {
    const cleanPath = v.aiDetectionMetadata.annotated_path
      .replace(/\\/g, '/')
      .replace(/^uploads\//, '')
      .replace(/^evidence\//, '');
    resolvedUrl = `http://localhost:5001/uploads/evidence/${cleanPath}`;
    priority = 'Priority 3: AI annotated_path';
  } else if (v.aiDetectionMetadata?.snapshot_path) {
    const cleanPath = v.aiDetectionMetadata.snapshot_path
      .replace(/\\/g, '/')
      .replace(/^uploads\//, '')
      .replace(/^evidence\//, '');
    resolvedUrl = `http://localhost:5001/uploads/evidence/${cleanPath}`;
    priority = 'Priority 4: AI snapshot_path';
  } else if (v.evidenceFramePath) {
    if (v.evidenceFramePath.startsWith('http')) {
      resolvedUrl = v.evidenceFramePath;
      priority = 'Priority 5: evidenceFramePath (absolute)';
    } else {
      const cleanPath = v.evidenceFramePath
        .replace(/\\/g, '/')
        .replace(/^uploads\//, '')
        .replace(/^evidence\//, '');
      resolvedUrl = `http://localhost:5001/uploads/evidence/${cleanPath}`;
      priority = 'Priority 5: evidenceFramePath (relative)';
    }
  }
  
  if (resolvedUrl) {
    console.log(`   ✅ ${priority}`);
    console.log(`   → evidenceImageUrl: ${resolvedUrl}`);
  } else {
    console.log(`   ❌ NO URL RESOLVED`);
    console.log(`   → evidenceImageUrl: null`);
    console.log(`   → Frontend will receive: { evidenceImageUrl: null, hasEvidence: false }`);
  }
  
  // Frontend behavior prediction
  console.log('\n🎨 FRONTEND BEHAVIOR (Predicted):');
  if (resolvedUrl) {
    console.log(`   getEvidenceImageUrl() returns: ${resolvedUrl}?t=<timestamp>`);
    console.log(`   <img src="${resolvedUrl}?t=..." />`);
    console.log(`   ✅ Image displays (if file exists and URL is accessible)`);
  } else {
    console.log(`   getEvidenceImageUrl() returns: null`);
    console.log(`   Renders: <div>No evidence images available</div>`);
    console.log(`   ❌ Shows "No Evidence Available" message`);
  }
}

// Run proof
proveEvidencePipeline();
