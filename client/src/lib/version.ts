// Version tracking for cache-busting
// Version is now fetched from the server to ensure freshness

// Fetch current version from server
async function fetchServerVersion(): Promise<string> {
  try {
    // Add timestamp to prevent caching
    const response = await fetch(`/api/version?ts=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    });
    const data = await response.json();
    return data.version;
  } catch (error) {
    console.error("Failed to fetch server version:", error);
    // Fallback to timestamp if server is unreachable
    return Date.now().toString();
  }
}

// Check if user is running an old version
async function checkVersion(): Promise<boolean> {
  const storedVersion = localStorage.getItem("app_version");
  const serverVersion = await fetchServerVersion();
  
  if (storedVersion && storedVersion !== serverVersion) {
    console.log(`Version updated from ${storedVersion} to ${serverVersion}`);
    // Clear cache and reload
    localStorage.setItem("app_version", serverVersion);
    return true; // Version changed
  }
  
  if (!storedVersion) {
    localStorage.setItem("app_version", serverVersion);
  }
  
  return false; // Same version
}

// Force reload if version changed
export async function autoReloadOnVersionChange(): Promise<void> {
  const versionChanged = await checkVersion();
  if (versionChanged) {
    console.log("New version detected, reloading...");
    window.location.reload();
  }
}
