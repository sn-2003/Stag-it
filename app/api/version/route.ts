import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Update these constants when releasing new versions
const CURRENT_VERSION = '1.2.0';  // Current version in Play Store
const MINIMUM_VERSION = '1.2.0';  // Minimum required version
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.stagit.app';

function compareVersions(v1: string, v2: string): number {
  const v1Parts = v1.split('.').map(Number);
  const v2Parts = v2.split('.').map(Number);
  
  for (let i = 0; i < Math.max(v1Parts.length, v2Parts.length); i++) {
    const v1Part = v1Parts[i] || 0;
    const v2Part = v2Parts[i] || 0;
    if (v1Part > v2Part) return 1;
    if (v1Part < v2Part) return -1;
  }
  return 0;
}

export async function GET(request: NextRequest) {
  const appVersion = request.headers.get('x-app-version') || '1.0.0';
  
  // Strict version comparison
  const requiresUpdate = compareVersions(appVersion, MINIMUM_VERSION) < 0;
  const hasUpdate = compareVersions(appVersion, CURRENT_VERSION) < 0;

  if (requiresUpdate) {
    return NextResponse.json({
      currentVersion: appVersion,
      latestVersion: CURRENT_VERSION,
      updateUrl: PLAY_STORE_URL,
      isUpdateRequired: true,
      hasUpdate: true,
      updateMessage: 'Your app version is no longer supported. Please update to continue.',
      blockApp: true, // New flag to force update
    }, {
      status: 426 // Upgrade Required HTTP status code
    });
  }

  return NextResponse.json({
    currentVersion: appVersion,
    latestVersion: CURRENT_VERSION,
    updateUrl: PLAY_STORE_URL,
    isUpdateRequired: false,
    hasUpdate: hasUpdate,
    updateMessage: hasUpdate ? 'A new version is available. Would you like to update?' : 'App is up to date',
    blockApp: false
  });
}