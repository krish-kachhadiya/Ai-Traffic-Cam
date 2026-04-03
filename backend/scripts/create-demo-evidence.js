import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from '../src/models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Create demo evidence as SVG files (lightweight, no external dependencies)
 */
async function createDemoEvidence() {
  try {
    console.log('🎨 Creating demo evidence files...\n');
    
    // Ensure evidence directory exists
    const evidenceDir = path.join(__dirname, '../uploads/evidence/demo');
    if (!fs.existsSync(evidenceDir)) {
      fs.mkdirSync(evidenceDir, { recursive: true });
      console.log('✅ Created directory:', evidenceDir);
    }
    
    // Get all violations that need evidence
    const violations = await db.Violation.findAll({
      attributes: ['id', 'violationType', 'detectedVehicleNumber', 'location'],
      limit: 10
    });
    
    console.log(`📋 Found ${violations.length} violations needing evidence\n`);
    
    // Create SVG evidence for each violation
    for (let i = 0; i < violations.length; i++) {
      const violation = violations[i];
      const filename = `violation_${i + 1}_${violation.violationType}.jpg`;
      const filepath = path.join(evidenceDir, filename);
      
      // Create SVG content (will be saved as .jpg but is actually SVG for simplicity)
      const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
  <!-- Background -->
  <rect width="800" height="600" fill="#1a1a2e"/>
  
  <!-- Road simulation -->
  <rect x="0" y="300" width="800" height="300" fill="#16213e"/>
  <line x1="0" y1="450" x2="800" y2="450" stroke="#ffd700" stroke-width="4" stroke-dasharray="20,15"/>
  
  <!-- Vehicle simulation -->
  <rect x="300" y="350" width="200" height="100" fill="#e94560" rx="10"/>
  <rect x="320" y="370" width="50" height="40" fill="#0f3460"/>
  <rect x="430" y="370" width="50" height="40" fill="#0f3460"/>
  <circle cx="340" cy="460" r="25" fill="#2a2a3e"/>
  <circle cx="460" cy="460" r="25" fill="#2a2a3e"/>
  
  <!-- Detection box -->
  <rect x="290" y="340" width="220" height="130" fill="none" stroke="#00ff00" stroke-width="3"/>
  
  <!-- Label background -->
  <rect x="290" y="310" width="220" height="30" fill="#00ff00" opacity="0.8"/>
  
  <!-- Text -->
  <text x="400" y="330" font-family="Arial, sans-serif" font-size="16" fill="#000" text-anchor="middle" font-weight="bold">
    ${violation.violationType.toUpperCase().replace(/_/g, ' ')}
  </text>
  
  ${violation.detectedVehicleNumber ? `
  <text x="400" y="520" font-family="Arial, sans-serif" font-size="20" fill="#ffd700" text-anchor="middle" font-weight="bold">
    ${violation.detectedVehicleNumber}
  </text>
  ` : ''}
  
  <!-- Location -->
  <text x="400" y="560" font-family="Arial, sans-serif" font-size="14" fill="#aaa" text-anchor="middle">
    ${violation.location || 'Traffic Camera Location'}
  </text>
  
  <!-- Confidence indicator -->
  <circle cx="750" cy="50" r="30" fill="#00ff00" opacity="0.3"/>
  <text x="750" y="58" font-family="Arial, sans-serif" font-size="20" fill="#00ff00" text-anchor="middle" font-weight="bold">
    AI
  </text>
  
  <!-- Timestamp -->
  <text x="50" y="50" font-family="Arial, sans-serif" font-size="14" fill="#ffd700">
    Evidence ID: ${violation.id.substring(0, 8)}
  </text>
</svg>`;
      
      // Write SVG file
      fs.writeFileSync(filepath, svgContent, 'utf8');
      
      // Update database with new path (relative to uploads/)
      const relativePath = `demo/${filename}`;
      await violation.update({
        evidenceFramePath: relativePath,
        cloudinaryFrameUrl: null // Clear Cloudinary URL to force local file usage
      });
      
      console.log(`✅ [${i + 1}/${violations.length}] Created: ${filename}`);
      console.log(`   Updated violation: ${violation.id}`);
      console.log(`   Path: evidence/${relativePath}\n`);
    }
    
    console.log('✅ All demo evidence files created successfully!');
    console.log(`📁 Location: ${evidenceDir}`);
    console.log('🌐 URLs will be: http://localhost:5001/uploads/evidence/demo/violation_X_TYPE.jpg\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating demo evidence:', error);
    process.exit(1);
  }
}

createDemoEvidence();
