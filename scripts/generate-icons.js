import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sizes = [192, 512];
const iconDir = path.join(__dirname, '../client/public');

if (!fs.existsSync(iconDir)) {
  fs.mkdirSync(iconDir, { recursive: true });
}

sizes.forEach(size => {
  const svg = `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#8b5cf6;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#6366f1;stop-opacity:1" />
      </linearGradient>
    </defs>
    <rect width="${size}" height="${size}" fill="url(#grad)" rx="${size * 0.15}" />
    <text x="50%" y="40%" font-family="Arial, sans-serif" font-size="${size * 0.25}" font-weight="bold" fill="white" text-anchor="middle" dominant-baseline="middle">CP</text>
    <text x="50%" y="70%" font-family="Arial, sans-serif" font-size="${size * 0.08}" fill="rgba(255,255,255,0.9)" text-anchor="middle" dominant-baseline="middle">COCKTAIL PARTY</text>
  </svg>`;
  
  const outputPath = path.join(iconDir, `icon-${size}.svg`);
  fs.writeFileSync(outputPath, svg);
  console.log(`Created ${outputPath}`);
});

console.log('Icon generation complete! SVG icons created.');
console.log('Note: For production, consider converting to PNG format for better compatibility.');
