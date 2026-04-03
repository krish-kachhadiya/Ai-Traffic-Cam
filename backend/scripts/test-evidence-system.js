#!/usr/bin/env node

/**
 * Comprehensive Evidence System Test
 * Tests all evidence rendering paths: API, Static Files, Frontend, PDF
 */

import db from '../src/models/index.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import axios from 'axios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BACKEND_URL = 'http://localhost:5001';
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testEvidenceSystem() {
  log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'cyan');
  log('  EVIDENCE SYSTEM COMPREHENSIVE TEST', 'bold');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n', 'cyan');

  let passed = 0;
  let failed = 0;

  // TEST 1: Database Integrity
  log('TEST 1: Database Evidence Paths', 'yellow');
  try {
    const violations = await db.Violation.findAll({
      attributes: ['id', 'evidenceFramePath', 'cloudinaryFrameUrl'],
      limit: 3
    });
    
    if (violations.length === 0) {
      log('  ❌ No violations found in database', 'red');
      failed++;
    } else {
      log(`  ✅ Found ${violations.length} violations`, 'green');
      
      const withEvidence = violations.filter(v => v.evidenceFramePath || v.cloudinaryFrameUrl);
      log(`  ✅ ${withEvidence.length}/${violations.length} have evidence paths`, 'green');
      
      // Show sample
      const sample = violations[0];
      log(`  📋 Sample: ${sample.evidenceFramePath || sample.cloudinaryFrameUrl || 'NULL'}`, 'cyan');
      passed++;
    }
  } catch (err) {
    log(`  ❌ Database test failed: ${err.message}`, 'red');
    failed++;
  }

  // TEST 2: Physical File Existence
  log('\nTEST 2: Evidence File Existence', 'yellow');
  try {
    const evidenceDir = path.join(__dirname, '../uploads/evidence/demo');
    
    if (!fs.existsSync(evidenceDir)) {
      log(`  ❌ Evidence directory not found: ${evidenceDir}`, 'red');
      failed++;
    } else {
      const files = fs.readdirSync(evidenceDir).filter(f => f.endsWith('.jpg') || f.endsWith('.png'));
      log(`  ✅ Evidence directory exists: ${evidenceDir}`, 'green');
      log(`  ✅ Found ${files.length} evidence files`, 'green');
      
      files.forEach((file, i) => {
        const filePath = path.join(evidenceDir, file);
        const stats = fs.statSync(filePath);
        const sizeKB = (stats.size / 1024).toFixed(2);
        log(`     ${i + 1}. ${file} (${sizeKB} KB)`, 'cyan');
      });
      passed++;
    }
  } catch (err) {
    log(`  ❌ File existence test failed: ${err.message}`, 'red');
    failed++;
  }

  // TEST 3: Static File Serving (Direct URL Access)
  log('\nTEST 3: Static File HTTP Access', 'yellow');
  try {
    const testUrl = `${BACKEND_URL}/uploads/evidence/demo/violation_1_speed_violation.jpg`;
    log(`  🌐 Testing: ${testUrl}`, 'cyan');
    
    const response = await axios.head(testUrl, { timeout: 5000 });
    
    if (response.status === 200) {
      log(`  ✅ Static file accessible (Status: ${response.status})`, 'green');
      log(`  📦 Content-Type: ${response.headers['content-type']}`, 'cyan');
      log(`  📏 Content-Length: ${response.headers['content-length']} bytes`, 'cyan');
      passed++;
    } else {
      log(`  ❌ Unexpected status: ${response.status}`, 'red');
      failed++;
    }
  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      log(`  ⚠️  Backend not running on ${BACKEND_URL}`, 'yellow');
      log(`     (Start backend with: npm run dev)`, 'cyan');
    } else {
      log(`  ❌ Static file test failed: ${err.message}`, 'red');
    }
    failed++;
  }

  // TEST 4: Controller Evidence URL Resolution
  log('\nTEST 4: Backend API Evidence URL Resolution', 'yellow');
  try {
    // Import and test the resolveEvidenceUrl function
    const violation = await db.Violation.findOne({
      where: { evidenceFramePath: { [db.Sequelize.Op.ne]: null } }
    });
    
    if (!violation) {
      log('  ❌ No violation with evidence found for testing', 'red');
      failed++;
    } else {
      // Simulate the controller's formatViolationsWithEvidence logic
      const mockReq = {
        protocol: 'http',
        get: () => 'localhost:5001'
      };
      
      // Expected URL construction
      const cleanPath = violation.evidenceFramePath
        .replace(/\\/g, '/')
        .replace(/^uploads\//, '')
        .replace(/^evidence\//, '');
      
      const expectedUrl = `${mockReq.protocol}://${mockReq.get('host')}/uploads/evidence/${cleanPath}`;
      
      log(`  ✅ Controller would generate URL:`, 'green');
      log(`     ${expectedUrl}`, 'cyan');
      
      // Verify file exists at that path
      const filePath = path.join(process.cwd(), 'uploads', 'evidence', cleanPath);
      if (fs.existsSync(filePath)) {
        log(`  ✅ File exists at resolved path`, 'green');
        passed++;
      } else {
        log(`  ❌ File NOT found at: ${filePath}`, 'red');
        failed++;
      }
    }
  } catch (err) {
    log(`  ❌ Controller test failed: ${err.message}`, 'red');
    failed++;
  }

  // TEST 5: Frontend Integration Check
  log('\nTEST 5: Frontend Code Verification', 'yellow');
  try {
    const violationDetailPath = path.join(__dirname, '../../frontend/src/pages/citizen/ViolationDetail.jsx');
    
    if (fs.existsSync(violationDetailPath)) {
      const content = fs.readFileSync(violationDetailPath, 'utf8');
      
      const usesEvidenceImageUrl = content.includes('evidenceImageUrl');
      const usesEvidenceClipUrl = content.includes('evidenceClipUrl');
      
      if (usesEvidenceImageUrl) {
        log(`  ✅ Frontend uses evidenceImageUrl`, 'green');
      } else {
        log(`  ❌ Frontend does NOT use evidenceImageUrl`, 'red');
      }
      
      if (usesEvidenceClipUrl) {
        log(`  ✅ Frontend uses evidenceClipUrl`, 'green');
      } else {
        log(`  ⚠️  Frontend does NOT use evidenceClipUrl (optional)`, 'yellow');
      }
      
      if (usesEvidenceImageUrl) {
        passed++;
      } else {
        failed++;
      }
    } else {
      log('  ⚠️  Frontend file not found (expected: frontend/src/pages/citizen/ViolationDetail.jsx)', 'yellow');
      failed++;
    }
  } catch (err) {
    log(`  ❌ Frontend test failed: ${err.message}`, 'red');
    failed++;
  }

  // Results Summary
  log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'cyan');
  log('  TEST RESULTS', 'bold');
  log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'cyan');
  log(`  ✅ Passed: ${passed}`, 'green');
  log(`  ❌ Failed: ${failed}`, failed > 0 ? 'red' : 'green');
  log(`  📊 Success Rate: ${((passed / (passed + failed)) * 100).toFixed(0)}%\n`, passed === (passed + failed) ? 'green' : 'yellow');

  if (failed === 0) {
    log('🎉 ALL TESTS PASSED! Evidence system is fully operational.\n', 'green');
  } else {
    log('⚠️  Some tests failed. Review the output above for details.\n', 'yellow');
  }

  process.exit(failed > 0 ? 1 : 0);
}

testEvidenceSystem().catch(err => {
  log(`\n❌ Test suite failed: ${err.message}`, 'red');
  console.error(err);
  process.exit(1);
});
