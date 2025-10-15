// Version tracking for cache-busting
export const APP_VERSION = "2.0.0";

// Check if user is running an old version
export function checkVersion() {
  const storedVersion = localStorage.getItem("app_version");
  
  if (storedVersion && storedVersion !== APP_VERSION) {
    console.log(`Version updated from ${storedVersion} to ${APP_VERSION}`);
    // Clear cache and reload
    localStorage.setItem("app_version", APP_VERSION);
    return true; // Version changed
  }
  
  if (!storedVersion) {
    localStorage.setItem("app_version", APP_VERSION);
  }
  
  return false; // Same version
}

// Force reload if version changed
export function autoReloadOnVersionChange() {
  if (checkVersion()) {
    console.log("New version detected, reloading...");
    window.location.reload();
  }
}
