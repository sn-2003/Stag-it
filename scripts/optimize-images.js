const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const imagesToOptimize = [
  {
    input: 'public/stag-it-logo.png',
    outputs: [
      { path: 'public/stag-it-logo-optimized.webp', format: 'webp', quality: 80, width: 200 },
      { path: 'public/stag-it-logo-optimized.png', format: 'png', quality: 80, width: 200 },
    ]
  },
  {
    input: 'public/stag-it-logo-transparent.png',
    outputs: [
      { path: 'public/stag-it-logo-transparent-optimized.webp', format: 'webp', quality: 80, width: 200 },
      { path: 'public/stag-it-logo-transparent-optimized.png', format: 'png', quality: 80, width: 200 },
    ]
  }
];

async function optimizeImages() {
  console.log('Starting image optimization...');
  
  for (const imageConfig of imagesToOptimize) {
    if (!fs.existsSync(imageConfig.input)) {
      console.log(`⚠️  Input file not found: ${imageConfig.input}`);
      continue;
    }

    console.log(`📸 Processing: ${imageConfig.input}`);
    
    for (const output of imageConfig.outputs) {
      try {
        const outputPath = path.resolve(output.path);
        const outputDir = path.dirname(outputPath);
        
        // Ensure output directory exists
        if (!fs.existsSync(outputDir)) {
          fs.mkdirSync(outputDir, { recursive: true });
        }

        let pipeline = sharp(imageConfig.input);
        
        // Resize if width is specified
        if (output.width) {
          pipeline = pipeline.resize(output.width, null, {
            withoutEnlargement: true,
            fit: 'inside'
          });
        }

        // Apply format-specific optimizations
        if (output.format === 'webp') {
          pipeline = pipeline.webp({ quality: output.quality });
        } else if (output.format === 'png') {
          pipeline = pipeline.png({ quality: output.quality, compressionLevel: 9 });
        } else if (output.format === 'jpeg') {
          pipeline = pipeline.jpeg({ quality: output.quality, progressive: true });
        }

        await pipeline.toFile(outputPath);
        
        // Get file sizes for comparison
        const inputStats = fs.statSync(imageConfig.input);
        const outputStats = fs.statSync(outputPath);
        const reduction = ((inputStats.size - outputStats.size) / inputStats.size * 100).toFixed(1);
        
        console.log(`  ✅ Generated: ${output.path}`);
        console.log(`     Size: ${(outputStats.size / 1024).toFixed(1)}KB (${reduction}% reduction)`);
        
      } catch (error) {
        console.error(`  ❌ Error processing ${output.path}:`, error.message);
      }
    }
  }
  
  console.log('🎉 Image optimization complete!');
  console.log('\nNext steps:');
  console.log('1. Update components to use optimized images');
  console.log('2. Add proper width/height attributes');
  console.log('3. Test the changes');
}

// Add this to package.json scripts:
// "optimize-images": "node scripts/optimize-images.js"

if (require.main === module) {
  optimizeImages().catch(console.error);
}

module.exports = { optimizeImages };
