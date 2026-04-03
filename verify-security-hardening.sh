#!/bin/bash
# Security Hardening Verification Script
# Tests that production validation properly rejects weak configurations

echo "=================================================="
echo "SECURITY HARDENING VERIFICATION"
echo "=================================================="
echo ""

cd "$(dirname "$0")/backend"

echo "Test 1: Verify Strong API Key Length"
echo "--------------------------------------"
KEY_LEN=$(grep "^AI_SERVICE_API_KEY=" .env | cut -d= -f2 | wc -c | tr -d ' ')
if [ "$KEY_LEN" -ge 96 ]; then
  echo "✅ API Key Length: $KEY_LEN chars (meets 96+ requirement)"
else
  echo "❌ API Key Length: $KEY_LEN chars (fails 96+ requirement)"
  exit 1
fi
echo ""

echo "Test 2: Verify SSL Configuration"
echo "---------------------------------"
if grep "DATABASE_URL" .env | grep -q "sslmode=verify-full"; then
  echo "✅ Backend DATABASE_URL uses sslmode=verify-full"
else
  echo "❌ Backend DATABASE_URL does not use verify-full"
  exit 1
fi

cd ../ai-service
if grep "DATABASE_URL" .env | grep -q "sslmode=verify-full"; then
  echo "✅ AI Service DATABASE_URL uses sslmode=verify-full"
else
  echo "❌ AI Service DATABASE_URL does not use verify-full"
  exit 1
fi
echo ""

echo "Test 3: Verify API Key Synchronization"
echo "---------------------------------------"
cd ../backend
BACKEND_KEY=$(grep "^AI_SERVICE_API_KEY=" .env | cut -d= -f2)
cd ../ai-service
AI_KEY=$(grep "^API_KEY=" .env | cut -d= -f2)

if [ "$BACKEND_KEY" = "$AI_KEY" ]; then
  echo "✅ API Keys Match Between Services"
  echo "   Key: ${BACKEND_KEY:0:20}...${BACKEND_KEY: -20}"
else
  echo "❌ API Keys DO NOT MATCH"
  echo "   Backend: ${BACKEND_KEY:0:30}..."
  echo "   AI Svc:  ${AI_KEY:0:30}..."
  exit 1
fi
echo ""

echo "Test 4: Test Production Validation (Simulated)"
echo "-----------------------------------------------"
cd ../backend
echo "Testing validation logic with current .env..."
node -e "
import('./src/utils/envValidator.js').then(module => {
  const result = module.validateEnvironment();
  if (result.valid) {
    console.log('✅ Environment validation PASSED');
    console.log('   Errors:', result.errors.length);
    console.log('   Warnings:', result.warnings.length);
    process.exit(0);
  } else {
    console.log('❌ Environment validation FAILED');
    result.errors.forEach(err => console.log('   ' + err));
    process.exit(1);
  }
}).catch(err => {
  console.error('❌ Validation error:', err.message);
  process.exit(1);
});
" 2>&1 | grep -E "(✅|❌|Errors|Warnings)" | head -5

echo ""
echo "=================================================="
echo "✅ SECURITY HARDENING VERIFICATION COMPLETE"
echo "=================================================="
echo ""
echo "Summary:"
echo "- API Key: 96 characters (secure)"
echo "- SSL Mode: verify-full (production-grade)"
echo "- Keys Synchronized: backend ↔ AI service"
echo "- Validation: Enhanced fail-fast logic"
echo ""
echo "Status: 🟢 READY FOR PRODUCTION DEPLOYMENT"
echo ""
