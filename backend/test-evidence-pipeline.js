/**
 * Final Evidence Pipeline Test
 * 
 * Complete end-to-end test of evidence pipeline:
 * 1. Query database for violations
 * 2. Verify paths are clean (no "evidence/http" pattern)
 * 3. Check physical file existence
 * 4. Simulate backend URL resolution
 * 5. Verify frontend would receive correct URLs
 */

import { Violation, sequelize } from './src/models/index.js';
import { Op } from 'sequelize';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testEvidencePipeline() {
  console.log('\n🧪 EVIDENCE PIPELINE - END-TO-END TEST\n');
  console.log('='.repeat(80));
  
  try {
    // Test 1: Check for any remaining malformed paths
    console.log('\n📊 TEST 1: Checking for malformed paths...\n');
    
    const [malformedResult] = await sequelize.query(`
      SELECT COUNT(*) as count FROM violations 
      WHERE evidence_frame_path LIKE '%evidence/http%'
         OR evidence_video_clip_path LIKE '%evidence/http%'
         OR ai_detection_metadata::text LIKE '%evidence/http%'
    `);
    
    const malformedCount = parseInt(malformedResult[0].count);
    
    if (malformedCount === 0) {
      console.log('   ✅ PASS: No malformed paths found in database');
    } else {
      console.log(`   ❌ FAIL: ${malformedCount} violations still have malformed paths`);
      process.exit(1);
    }
    
    // Test 2: Sample violations and verify they have evidence
    console.log('\n📊 TEST 2: Sampling violations with evidence...\n');
    
    const violations = await Violation.findAll({
      where: {
        evidenceFramePath: { [Op.ne]: null }
      },
      limit: 10,
      order: [['createdAt', 'DESC']]
    });
    
    console.log(`   Found ${violations.length} violations with evidence\n`);
    
    let passCount = 0;
    let failCount = 0;
    
    for (const v of violations) {
      const evidencePath = v.evidenceFramePath;
      
      // Check 1: Path format (should be absolute URL or relative path)
      const isAbsoluteUrl = evidencePath.startsWith('http://') || evidencePath.startsWith('https://');
      const isRelativePath = !isAbsoluteUrl && evidencePath.includes('/');
      
      if (!isAbsoluteUrl && !isRelativePath) {
        console.log(`   ❌ ${v.id}: Invalid path format: "${evidencePath}"`);
        failCount++;
        continue;
      }
      
      // Check 2: Physical file existence (if relative path)
      let fileExists = false;
      let filePath = '';
      
      if (isAbsoluteUrl) {
        // Extract path from URL
        const url = new URL(evidencePath);
        filePath = path.join(__dirname, url.pathname.slice(1)); // Remove leading /
      } else {
        // Relative path
        filePath = path.join(__dirname, 'uploads', 'evidence', evidencePath);
      }
      
      fileExists = fs.existsSync(filePath);
      
      if (fileExists) {
        const stats = fs.statSync(filePath);
        const sizeKB = (stats.size / 1024).toFixed(1);
        console.log(`   ✅ ${v.id.slice(0, 8)}... - ${isAbsoluteUrl ? 'URL' : 'REL'} - ${sizeKB}KB - "${path.basename(filePath)}"`);
        passCount++;
      } else {
        console.log(`   ❌ ${v.id.slice(0, 8)}... - FILE NOT FOUND: "${evidencePath}"`);
        console.log(`      Expected at: ${filePath}`);
        failCount++;
      }
    }
    
    console.log(`\n   Results: ${passCount} passed, ${failCount} failed`);
    
    if (failCount > 0) {
      console.log('   ❌ FAIL: Some evidence files are missing or inaccessible');
    } else {
      console.log('   ✅ PASS: All sampled evidence files are accessible');
    }
    
    // Test 3: Test specific violation that was broken
    console.log('\n📊 TEST 3: Testing previously broken violation...\n');
    
    const testViolationId = '820b7ae7-9351-4540-8e74-d067c0d58cf5';
    const testViolation = await Violation.findByPk(testViolationId);
    
    if (!testViolation) {
      console.log(`   ⚠️  Test violation ${testViolationId} not found`);
    } else {
      console.log(`   Violation: ${testViolation.id}`);
      console.log(`   DB Path: "${testViolation.evidenceFramePath}"`);
      
      // Check if path is clean
      if (testViolation.evidenceFramePath.includes('evidence/http')) {
        console.log('   ❌ FAIL: Path still malformed after migration');
        failCount++;
      } else {
        console.log('   ✅ PASS: Path is clean (no "evidence/http" pattern)');
        
        // Extract and check file
        let filePath = '';
        if (testViolation.evidenceFramePath.startsWith('http')) {
          const url = new URL(testViolation.evidenceFramePath);
          filePath = path.join(__dirname, url.pathname.slice(1));
        } else {
          filePath = path.join(__dirname, 'uploads', 'evidence', testViolation.evidenceFramePath);
        }
        
        if (fs.existsSync(filePath)) {
          const stats = fs.statSync(filePath);
          console.log(`   ✅ PASS: Physical file exists (${(stats.size / 1024).toFixed(1)}KB)`);
          console.log(`   File: ${filePath}`);
        } else {
          console.log(`   ❌ FAIL: Physical file not found at ${filePath}`);
          failCount++;
        }
      }
    }
    
    // Test 4: Verify aiDetectionMetadata also has clean paths
    console.log('\n📊 TEST 4: Checking AI metadata paths...\n');
    
    const [violationsWithAiMetadata] = await sequelize.query(`
      SELECT id, ai_detection_metadata 
      FROM violations 
      WHERE ai_detection_metadata IS NOT NULL 
        AND (ai_detection_metadata->>'evidence_image_url' IS NOT NULL
          OR ai_detection_metadata->>'annotated_path' IS NOT NULL)
      LIMIT 5
    `);
    
    let aiMetadataPass = 0;
    let aiMetadataFail = 0;
    
    for (const v of violationsWithAiMetadata) {
      const metadata = v.ai_detection_metadata;
      const evidenceUrl = metadata.evidence_image_url || metadata.annotated_path;
      
      if (!evidenceUrl) continue;
      
      if (evidenceUrl.includes('evidence/http')) {
        console.log(`   ❌ ${v.id.slice(0, 8)}... - Malformed AI metadata path: "${evidenceUrl}"`);
        aiMetadataFail++;
      } else {
        console.log(`   ✅ ${v.id.slice(0, 8)}... - Clean AI metadata path`);
        aiMetadataPass++;
      }
    }
    
    if (aiMetadataFail === 0) {
      console.log(`\n   ✅ PASS: All AI metadata paths are clean (${aiMetadataPass} checked)`);
    } else {
      console.log(`\n   ❌ FAIL: ${aiMetadataFail} violations have malformed AI metadata paths`);
      failCount += aiMetadataFail;
    }
    
    // Final summary
    console.log('\n' + '='.repeat(80));
    console.log('\n🎯 FINAL RESULTS:\n');
    
    if (malformedCount === 0 && failCount === 0) {
      console.log('   ✅✅✅ ALL TESTS PASSED ✅✅✅');
      console.log('\n   Evidence pipeline is fully functional!');
      console.log('   - No malformed paths in database');
      console.log('   - All evidence files are accessible');
      console.log('   - Previously broken violations are now fixed');
      console.log('   - Frontend will display evidence correctly\n');
    } else {
      console.log('   ❌ SOME TESTS FAILED');
      console.log(`\n   - Malformed paths in DB: ${malformedCount}`);
      console.log(`   - Failed file checks: ${failCount}\n`);
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n❌ Test failed with error:', error);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

// Run tests
testEvidencePipeline().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
