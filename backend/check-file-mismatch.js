/**
 * Advanced Evidence Testing: Check URL vs File Mismatch
 */

import { Violation } from './src/models/index.js';
import fs from 'fs';
import path from 'path';

async function findMismatchedEvidence() {
  console.log('\n🔬 CHECKING FOR URL vs FILE MISMATCHES');
  console.log('=' .repeat(80));
  
  try {
    const violations = await Violation.findAll({
      limit: 50,
      order: [['createdAt', 'DESC']],
      raw: true
    });
    
    console.log(`\nChecking ${violations.length} violations...\n`);
    
    const mismatches = [];
    const working = [];
    
    for (const v of violations) {
      // Get the evidence path
      let evidencePath = null;
      
      if (v.evidenceFramePath && !v.evidenceFramePath.startsWith('http')) {
        evidencePath = v.evidenceFramePath;
      } else if (v.aiDetectionMetadata?.annotated_path) {
        evidencePath = v.aiDetectionMetadata.annotated_path;
      } else if (v.aiDetectionMetadata?.evidence_image_url && !v.aiDetectionMetadata.evidence_image_url.startsWith('http')) {
        evidencePath = v.aiDetectionMetadata.evidence_image_url;
      }
      
      if (evidencePath) {
        // Check if file exists
        let cleanPath = evidencePath
          .replace(/\\/g, '/')
          .replace(/^uploads\//, '')
          .replace(/^evidence\//, '');
        
        const absolutePath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);
        const exists = fs.existsSync(absolutePath);
        
        if (!exists) {
          mismatches.push({
            id: v.id,
            vehicle: v.detectedVehicleNumber,
            dbPath: evidencePath,
            absolutePath,
            exists: false
          });
        } else {
          working.push({
            id: v.id,
            exists: true
          });
        }
      }
    }
    
    console.log(`✅ Violations with EXISTING files: ${working.length}`);
    console.log(`❌ Violations with MISSING files: ${mismatches.length}\n`);
    
    if (mismatches.length > 0) {
      console.log('🚨 MISMATCHES FOUND (URL exists but file missing):');
      console.log('─'.repeat(80));
      
      for (const m of mismatches.slice(0, 5)) {
        console.log(`\nViolation ID: ${m.id}`);
        console.log(`  Vehicle: ${m.vehicle}`);
        console.log(`  DB Path: ${m.dbPath}`);
        console.log(`  Expected: ${m.absolutePath}`);
        console.log(`  Exists: ❌ NO`);
        console.log(`  → This WILL show "No Evidence Available" in frontend`);
      }
      
      console.log('\n🎯 ROOT CAUSE: Files deleted or never created');
    } else {
      console.log('✅ ALL violations with evidence paths have corresponding files');
    }
    
    // Check for absolute URLs
    console.log('\n' + '─'.repeat(80));
    console.log('🌐 VIOLATIONS WITH ABSOLUTE URLs:');
    
    const absoluteUrls = violations.filter(v => 
      v.evidenceFramePath && v.evidenceFramePath.startsWith('http')
    );
    
    console.log(`Found: ${absoluteUrls.length}`);
    
    if (absoluteUrls.length > 0) {
      const sample = absoluteUrls[0];
      console.log(`\nSample: ${sample.id}`);
      console.log(`  URL: ${sample.evidenceFramePath}`);
      console.log(`  → Frontend will try to load this URL directly`);
      console.log(`  → Must test with curl or browser to verify accessibility`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
  
  process.exit(0);
}

findMismatchedEvidence();
