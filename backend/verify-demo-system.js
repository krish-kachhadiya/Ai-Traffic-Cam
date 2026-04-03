#!/usr/bin/env node

/**
 * 🧪 AUTOMATED DEMO SYSTEM VERIFICATION
 * 
 * This script tests all critical demo flows automatically.
 * Run before every rehearsal to ensure system integrity.
 * 
 * Usage: node verify-demo-system.js
 */

import axios from 'axios';
import { exec } from 'child_process';
import { promisify } from 'util';
import logger from './src/utils/logger.js';

const execAsync = promisify(exec);

// Configuration
const BACKEND_URL = 'http://localhost:5001/api/v1';
const AI_SERVICE_URL = 'http://localhost:8000';
const FRONTEND_URL = 'http://localhost:5173';

const TEST_CREDENTIALS = {
  police: { email: 'arjun.rao@police.gov.in', password: 'Demo@123' },
  citizen: { email: 'rajesh.kumar@demo.com', password: 'Demo@123' },
  admin: { email: 'suresh@admin.gov.in', password: 'Demo@123' }
};

let testResults = {
  passed: 0,
  failed: 0,
  total: 0,
  failures: []
};

// Helper functions
function test(name, fn) {
  return async () => {
    testResults.total++;
    try {
      await fn();
      console.log(`✅ ${name}`);
      testResults.passed++;
      return true;
    } catch (error) {
      console.log(`❌ ${name}`);
      console.log(`   Error: ${error.message}`);
      testResults.failed++;
      testResults.failures.push({ name, error: error.message });
      return false;
    }
  };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

// Test Suite
const tests = {
  
  // Database Tests
  databaseConnection: test('Database: Connection active', async () => {
    const { stdout } = await execAsync('psql $DATABASE_URL -c "SELECT 1;" 2>&1');
    assert(!stdout.includes('error'), 'Database connection failed');
  }),

  databaseUsers: test('Database: 14 users exist', async () => {
    const { stdout } = await execAsync('psql $DATABASE_URL -c "SELECT COUNT(*) FROM users;" -t');
    const count = parseInt(stdout.trim());
    assert(count === 14, `Expected 14 users, found ${count}`);
  }),

  databaseVehicles: test('Database: 20 vehicles exist', async () => {
    const { stdout } = await execAsync('psql $DATABASE_URL -c "SELECT COUNT(*) FROM vehicles;" -t');
    const count = parseInt(stdout.trim());
    assert(count === 20, `Expected 20 vehicles, found ${count}`);
  }),

  databaseViolationRules: test('Database: 5 violation rules exist', async () => {
    const { stdout } = await execAsync('psql $DATABASE_URL -c "SELECT COUNT(*) FROM violation_rules;" -t');
    const count = parseInt(stdout.trim());
    assert(count >= 5, `Expected 5+ rules, found ${count}`);
  }),

  databaseDemoMode: test('Database: Demo mode enabled', async () => {
    const { stdout } = await execAsync(`psql $DATABASE_URL -c "SELECT value FROM system_configs WHERE key = 'demoMode';" -t`);
    assert(stdout.includes('enabled'), 'Demo mode not enabled');
    assert(stdout.includes('true'), 'Demo mode value not true');
  }),

  // Service Health Tests
  backendHealth: test('Backend: Health check responds', async () => {
    const response = await axios.get(`${BACKEND_URL}/health`);
    assert(response.status === 200, 'Backend health check failed');
    assert(response.data.success === true, 'Backend health check returned false');
    assert(response.data.database === 'connected', 'Database not connected');
  }),

  aiServiceHealth: test('AI Service: Health check responds', async () => {
    const response = await axios.get(`${AI_SERVICE_URL}/health`);
    assert(response.status === 200, 'AI service health check failed');
    assert(response.data.status === 'healthy', 'AI service not healthy');
  }),

  frontendAvailable: test('Frontend: Server running', async () => {
    const response = await axios.get(FRONTEND_URL);
    assert(response.status === 200, 'Frontend not accessible');
  }),

  // Authentication Tests
  policeLogin: test('Auth: Police can login', async () => {
    const response = await axios.post(`${BACKEND_URL}/auth/login`, TEST_CREDENTIALS.police);
    assert(response.status === 200, 'Police login failed');
    assert(response.data.success === true, 'Login response not successful');
    assert(response.data.data.accessToken, 'No access token returned');
    assert(response.data.data.user.role === 'police', 'User role not police');
  }),

  citizenLogin: test('Auth: Citizen can login', async () => {
    const response = await axios.post(`${BACKEND_URL}/auth/login`, TEST_CREDENTIALS.citizen);
    assert(response.status === 200, 'Citizen login failed');
    assert(response.data.success === true, 'Login response not successful');
    assert(response.data.data.accessToken, 'No access token returned');
    assert(response.data.data.user.role === 'citizen', 'User role not citizen');
  }),

  adminLogin: test('Auth: Admin can login', async () => {
    const response = await axios.post(`${BACKEND_URL}/auth/login`, TEST_CREDENTIALS.admin);
    assert(response.status === 200, 'Admin login failed');
    assert(response.data.success === true, 'Login response not successful');
    assert(response.data.data.accessToken, 'No access token returned');
    assert(response.data.data.user.role === 'admin', 'User role not admin');
  }),

  // Authorization Tests
  citizenCannotAccessPoliceRoute: test('Auth: Citizen blocked from police route', async () => {
    // Login as citizen
    const loginRes = await axios.post(`${BACKEND_URL}/auth/login`, TEST_CREDENTIALS.citizen);
    const token = loginRes.data.data.accessToken;
    
    // Try to access police route
    try {
      await axios.get(`${BACKEND_URL}/videos`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      throw new Error('Citizen should not access police routes');
    } catch (error) {
      assert(error.response?.status === 403, 'Expected 403 Forbidden');
    }
  }),

  // Vehicle Tests
  vehiclePlatesCorrect: test('Data: Vehicle plates match expected pattern', async () => {
    const { stdout } = await execAsync('psql $DATABASE_URL -c "SELECT \\"registrationNumber\\" FROM vehicles ORDER BY \\"registrationNumber\\";" -t');
    const plates = stdout.trim().split('\n').map(p => p.trim()).filter(p => p);
    
    // Check car plates (GJ01AB1001-1010)
    const carPlates = plates.filter(p => p.startsWith('GJ01AB'));
    assert(carPlates.length === 10, `Expected 10 car plates, found ${carPlates.length}`);
    
    // Check bike plates (GJ01BK2001-2010)
    const bikePlates = plates.filter(p => p.startsWith('GJ01BK'));
    assert(bikePlates.length === 10, `Expected 10 bike plates, found ${bikePlates.length}`);
  }),

  // Violation Rules Tests
  violationRulesFines: test('Data: Violation fines are realistic', async () => {
    const { stdout } = await execAsync('psql $DATABASE_URL -c "SELECT \\"violationType\\", \\"baseFineAmount\\" FROM violation_rules;" -t');
    const lines = stdout.trim().split('\n').map(l => l.trim()).filter(l => l);
    
    for (const line of lines) {
      const parts = line.split('|').map(p => p.trim());
      const amount = parseFloat(parts[1]);
      assert(amount >= 500 && amount <= 5000, `Fine amount ${amount} out of realistic range`);
    }
  }),

  // File System Tests
  uploadsDirectoryExists: test('FileSystem: Uploads directory exists', async () => {
    const { stdout } = await execAsync('ls -la uploads 2>&1');
    assert(!stdout.includes('No such file'), 'Uploads directory missing');
  }),

  evidenceDirectoryExists: test('FileSystem: Evidence directory exists', async () => {
    const { stdout } = await execAsync('ls -la uploads/evidence 2>&1');
    assert(!stdout.includes('No such file'), 'Evidence directory missing');
  }),

  // Configuration Tests
  envFileExists: test('Config: .env file exists', async () => {
    const { stdout } = await execAsync('ls -la .env 2>&1');
    assert(!stdout.includes('No such file'), '.env file missing');
  }),

  demoModeInEnv: test('Config: DEMO_MODE set in .env', async () => {
    const { stdout } = await execAsync('grep DEMO_MODE .env 2>&1');
    assert(stdout.includes('DEMO_MODE=true'), 'DEMO_MODE not set to true in .env');
  }),

  // Password Hashing Test
  passwordsHashed: test('Security: Passwords are hashed', async () => {
    const { stdout } = await execAsync(`psql $DATABASE_URL -c "SELECT password FROM users LIMIT 1;" -t`);
    const password = stdout.trim();
    
    // bcrypt hashes start with $2a$ or $2b$ and are 60 characters
    assert(password.startsWith('$2'), 'Passwords not bcrypt hashed');
    assert(password.length === 60, 'Password hash length incorrect');
  })

};

// Main execution
async function runTests() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║                                                            ║');
  console.log('║        🧪 DEMO SYSTEM VERIFICATION - RUNNING TESTS 🧪      ║');
  console.log('║                                                            ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  console.log('📊 Running automated tests...\n');

  // Run all tests
  for (const [name, testFn] of Object.entries(tests)) {
    await testFn();
  }

  // Print summary
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║                     TEST SUMMARY                           ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  console.log(`Total Tests:  ${testResults.total}`);
  console.log(`✅ Passed:     ${testResults.passed}`);
  console.log(`❌ Failed:     ${testResults.failed}`);
  console.log(`📊 Success Rate: ${Math.round((testResults.passed / testResults.total) * 100)}%\n`);

  // Print failures
  if (testResults.failures.length > 0) {
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                     FAILURES                               ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    
    testResults.failures.forEach((failure, i) => {
      console.log(`${i + 1}. ${failure.name}`);
      console.log(`   ${failure.error}\n`);
    });
  }

  // Final verdict
  console.log('╔════════════════════════════════════════════════════════════╗');
  if (testResults.failed === 0) {
    console.log('║                                                            ║');
    console.log('║              ✅ SYSTEM READY FOR DEMO ✅                   ║');
    console.log('║                                                            ║');
  } else {
    console.log('║                                                            ║');
    console.log('║              ⚠️  SYSTEM NOT READY ⚠️                       ║');
    console.log('║                                                            ║');
    console.log('║         Fix failures before demo rehearsal                 ║');
    console.log('║                                                            ║');
  }
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  process.exit(testResults.failed > 0 ? 1 : 0);
}

// Handle errors
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled error:', error);
  process.exit(1);
});

// Run tests
runTests().catch(error => {
  console.error('❌ Test suite failed:', error);
  process.exit(1);
});
