/**
 * Migration Script: Fix Malformed Evidence Paths
 * 
 * Problem: Some violations have malformed evidence paths like:
 *   "evidence/http://localhost:5001/uploads/evidence/uuid/file.jpg"
 * 
 * Expected: Either absolute URL or relative path:
 *   "http://localhost:5001/uploads/evidence/uuid/file.jpg"
 *   OR
 *   "uuid/file.jpg"
 * 
 * This script:
 * 1. Finds all violations with "evidence/http" pattern
 * 2. Removes the "evidence/" prefix
 * 3. Updates both evidenceFramePath and aiDetectionMetadata.evidence_image_url
 */

import { Violation, sequelize } from './src/models/index.js';

async function fixMalformedPaths() {
  console.log('\n🔧 MIGRATION: Fixing Malformed Evidence Paths\n');
  console.log('=' .repeat(80));
  
  try {
    // Start transaction
    const transaction = await sequelize.transaction();
    
    try {
      // Find violations with malformed paths (using raw query for correct column names)
      const [malformedViolations] = await sequelize.query(`
        SELECT * FROM violations 
        WHERE evidence_frame_path LIKE '%evidence/http%'
           OR evidence_video_clip_path LIKE '%evidence/http%'
           OR ai_detection_metadata::text LIKE '%evidence/http%'
      `, { transaction });
      
      console.log(`\n📊 Found ${malformedViolations.length} violations with malformed paths\n`);
      
      if (malformedViolations.length === 0) {
        console.log('✅ No malformed paths found. Database is clean!');
        await transaction.rollback();
        return;
      }
      
      let fixedCount = 0;
      let errorCount = 0;
      
      for (const violationData of malformedViolations) {
        try {
          // Find the violation model instance to use Sequelize save()
          const violation = await Violation.findByPk(violationData.id, { transaction });
          
          if (!violation) {
            console.log(`⚠️  Violation ${violationData.id} not found, skipping...`);
            continue;
          }
          
          console.log(`\n🔍 Processing violation: ${violation.id}`);
          console.log(`   BEFORE evidenceFramePath: "${violation.evidenceFramePath}"`);
          
          let updated = false;
          
          // Fix evidenceFramePath
          if (violation.evidenceFramePath && violation.evidenceFramePath.includes('evidence/http')) {
            violation.evidenceFramePath = violation.evidenceFramePath.replace(/^evidence\//, '');
            updated = true;
            console.log(`   AFTER  evidenceFramePath: "${violation.evidenceFramePath}"`);
          }
          
          // Fix evidenceVideoClipPath if needed
          if (violation.evidenceVideoClipPath && violation.evidenceVideoClipPath.includes('evidence/http')) {
            violation.evidenceVideoClipPath = violation.evidenceVideoClipPath.replace(/^evidence\//, '');
            updated = true;
            console.log(`   AFTER  evidenceVideoClipPath: "${violation.evidenceVideoClipPath}"`);
          }
          
          // Fix aiDetectionMetadata.evidence_image_url
          if (violation.aiDetectionMetadata && violation.aiDetectionMetadata.evidence_image_url) {
            const evidenceUrl = violation.aiDetectionMetadata.evidence_image_url;
            if (typeof evidenceUrl === 'string' && evidenceUrl.includes('evidence/http')) {
              violation.aiDetectionMetadata = {
                ...violation.aiDetectionMetadata,
                evidence_image_url: evidenceUrl.replace(/^evidence\//, '')
              };
              updated = true;
              console.log(`   AFTER  aiDetectionMetadata.evidence_image_url: "${violation.aiDetectionMetadata.evidence_image_url}"`);
            }
          }
          
          // Fix aiDetectionMetadata.annotated_path
          if (violation.aiDetectionMetadata && violation.aiDetectionMetadata.annotated_path) {
            const annotatedPath = violation.aiDetectionMetadata.annotated_path;
            if (typeof annotatedPath === 'string' && annotatedPath.includes('evidence/http')) {
              violation.aiDetectionMetadata = {
                ...violation.aiDetectionMetadata,
                annotated_path: annotatedPath.replace(/^evidence\//, '')
              };
              updated = true;
              console.log(`   AFTER  aiDetectionMetadata.annotated_path: "${violation.aiDetectionMetadata.annotated_path}"`);
            }
          }
          
          // Fix aiDetectionMetadata.snapshot_path
          if (violation.aiDetectionMetadata && violation.aiDetectionMetadata.snapshot_path) {
            const snapshotPath = violation.aiDetectionMetadata.snapshot_path;
            if (typeof snapshotPath === 'string' && snapshotPath.includes('evidence/http')) {
              violation.aiDetectionMetadata = {
                ...violation.aiDetectionMetadata,
                snapshot_path: snapshotPath.replace(/^evidence\//, '')
              };
              updated = true;
              console.log(`   AFTER  aiDetectionMetadata.snapshot_path: "${violation.aiDetectionMetadata.snapshot_path}"`);
            }
          }
          
          if (updated) {
            await violation.save({ transaction });
            fixedCount++;
            console.log(`   ✅ Fixed violation ${violation.id}`);
          } else {
            console.log(`   ⚠️  No changes needed for violation ${violation.id}`);
          }
          
        } catch (err) {
          errorCount++;
          console.error(`   ❌ Error fixing violation ${violation.id}: ${err.message}`);
        }
      }
      
      // Commit transaction
      await transaction.commit();
      
      console.log('\n' + '='.repeat(80));
      console.log('\n📊 MIGRATION SUMMARY:');
      console.log(`   Total violations found: ${malformedViolations.length}`);
      console.log(`   Successfully fixed: ${fixedCount}`);
      console.log(`   Errors: ${errorCount}`);
      console.log('\n✅ Migration completed successfully!\n');
      
      // Verify fixes
      console.log('🔍 Verifying fixes...\n');
      const [remainingMalformedResult] = await sequelize.query(`
        SELECT COUNT(*) as count FROM violations 
        WHERE evidence_frame_path LIKE '%evidence/http%'
           OR evidence_video_clip_path LIKE '%evidence/http%'
           OR ai_detection_metadata::text LIKE '%evidence/http%'
      `);
      
      const remainingMalformed = remainingMalformedResult[0].count;
      
      if (remainingMalformed === '0' || remainingMalformed === 0) {
        console.log('✅ Verification passed: No malformed paths remaining!\n');
      } else {
        console.log(`⚠️  Warning: ${remainingMalformed} violations still have malformed paths\n`);
      }
      
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

// Run migration
fixMalformedPaths().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
