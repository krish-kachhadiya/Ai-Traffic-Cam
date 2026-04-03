import { Violation } from './src/models/index.js';

const v = await Violation.findOne({
  where: { id: '820b7ae7-9351-4540-8e74-d067c0d58cf5' },
  raw: true
});

console.log('\n🔬 MATHEMATICAL PROOF - VIOLATION WITH NO EVIDENCE');
console.log('='.repeat(80));
console.log('\n📋 VIOLATION ID:', v.id);
console.log('Vehicle:', v.detectedVehicleNumber);
console.log('Type:', v.violationType);
console.log('Status:', v.status);

console.log('\n📦 DATABASE EVIDENCE FIELDS (RAW):');
console.log('evidenceFramePath:', JSON.stringify(v.evidenceFramePath));
console.log('cloudinaryFrameUrl:', JSON.stringify(v.cloudinaryFrameUrl));

console.log('\n🤖 AI METADATA (RAW):');
if (v.aiDetectionMetadata) {
  console.log('evidence_image_url:', JSON.stringify(v.aiDetectionMetadata.evidence_image_url));
  console.log('annotated_path:', JSON.stringify(v.aiDetectionMetadata.annotated_path));
  console.log('snapshot_path:', JSON.stringify(v.aiDetectionMetadata.snapshot_path));
} else {
  console.log('NULL');
}

console.log('\n🐛 BUG IDENTIFIED:');
if (v.aiDetectionMetadata?.annotated_path) {
  const path = v.aiDetectionMetadata.annotated_path;
  if (path.startsWith('evidence/http')) {
    console.log('❌ annotated_path has MALFORMED value:');
    console.log('   Value: "' + path + '"');
    console.log('   Problem: Has "evidence/" prefix before absolute URL');
    console.log('   Expected: "http://localhost:5001/uploads/evidence/..."');
    console.log('   OR: "7a24fcd0-.../speed_violation_196_2958_annotated.jpg"');
    console.log('\n🎯 ROOT CAUSE: AI service prepending "evidence/" to already-processed URL');
    console.log('   File to fix: ai-service/app/services/production_pipeline.py');
    console.log('   Lines: 338, 363, 366, 367');
  }
}

process.exit(0);
