import { execSync } from 'child_process';

// Generate a version identifier on server startup
// Uses git commit hash if available, otherwise timestamp
function generateVersion(): string {
  try {
    // Try to get git commit hash (first 8 characters)
    const gitHash = execSync('git rev-parse --short HEAD', { 
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
    return gitHash;
  } catch {
    // Fallback to timestamp if git is not available
    return Date.now().toString();
  }
}

// Cache the version for this server instance
export const BUILD_VERSION = generateVersion();

console.log(`📦 Build version: ${BUILD_VERSION}`);
