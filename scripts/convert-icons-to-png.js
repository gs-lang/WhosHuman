import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const iconDir = path.join(__dirname, '../client/public');
const sizes = [192, 512];

async function convertSvgToPng() {
  for (const size of sizes) {
    const svgPath = path.join(iconDir, `icon-${size}.svg`);
    const pngPath = path.join(iconDir, `icon-${size}.png`);
    
    if (!fs.existsSync(svgPath)) {
      console.error(`SVG file not found: ${svgPath}`);
      continue;
    }
    
    try {
      await sharp(svgPath)
        .resize(size, size)
        .png()
        .toFile(pngPath);
      
      console.log(`✓ Created ${pngPath}`);
    } catch (error) {
      console.error(`Error converting ${svgPath}:`, error.message);
    }
  }
  
  console.log('\nPNG icon conversion complete!');
}

convertSvgToPng().catch(console.error);
