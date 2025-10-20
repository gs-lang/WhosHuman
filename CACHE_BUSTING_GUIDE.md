# Cache-Busting System Guide

## Overview

Your app has a comprehensive cache-busting system that ensures users **always get the latest version** when they access the app. This system is fully automated and requires no user action.

## How It Works

### 1. Server-Generated Version IDs
- Every deployment generates a unique version ID using the git commit hash
- Fallback to timestamp if git is unavailable
- Version ID: **`f5b0f47`** (current)

### 2. Automatic Version Checking on Page Load
When a user visits the app, the following happens **automatically**:

```typescript
// 1. Fetch current server version
const serverVersion = await fetch('/api/version?ts=${Date.now()}');

// 2. Compare with stored version in localStorage
const storedVersion = localStorage.getItem("app_version");

// 3. If versions differ, auto-reload
if (storedVersion !== serverVersion) {
  console.log("New version detected, reloading...");
  window.location.reload();
}
```

### 3. Multiple Cache-Prevention Layers

#### Layer 1: API Version Endpoint
```javascript
// Prevents server-side caching
headers: {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0'
}
```

#### Layer 2: Random Build IDs for JavaScript
```html
<!-- Every page load gets a unique bundle ID -->
<script src="/src/main.tsx?v=X7kPQm2vRt"></script>
```

#### Layer 3: Service Worker Cleanup
```javascript
// Removes legacy service workers on startup
navigator.serviceWorker.getRegistrations().then(registrations => {
  registrations.forEach(registration => registration.unregister());
});
```

## Verified Working

The browser console logs confirm the system is operational:

```
Version updated from 6832715 to f5b0f47
New version detected, reloading...
```

This means:
- ✅ Users automatically detect new versions
- ✅ Pages automatically reload to get latest code
- ✅ No stale cache issues
- ✅ No manual refresh needed

## Debug Endpoint

To check the current version at any time:
```bash
curl https://cocktailparty.replit.app/api/version
# Returns: {"version":"f5b0f47"}
```

## What Users See

When you deploy a new version:
1. User visits the app
2. App checks version in the background (takes ~100ms)
3. If new version detected, page automatically reloads
4. User sees the latest version immediately
5. No "hard refresh" or cache clearing needed!

## Technical Details

**Files Involved:**
- `server/version.ts` - Generates version ID from git commit
- `server/routes.ts` - Serves version via `/api/version` endpoint
- `client/src/lib/version.ts` - Version checking logic
- `client/src/main.tsx` - Runs version check before app renders
- `server/vite.ts` - Adds random build IDs to JavaScript bundles

**Flow:**
1. Server starts → generates unique BUILD_VERSION
2. User loads page → fetches server version
3. Compares with localStorage
4. If different → auto-reload
5. If same → continue with cached code

This ensures users **always** have the latest features, bug fixes, and updates!
