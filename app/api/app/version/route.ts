import { NextRequest, NextResponse } from 'next/server'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders })
}

export async function GET(request: NextRequest) {
  try {
    // Read configuration from environment variables with sensible defaults
    const latestVersion = process.env.APP_LATEST_VERSION || process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0'
    const minSupportedVersion = process.env.APP_MIN_SUPPORTED_VERSION || process.env.NEXT_PUBLIC_MIN_SUPPORTED_VERSION || latestVersion
    // Server no longer exposes a separate `forceUpdate` flag.
    // Clients should treat installedVersion < minSupportedVersion as a forced update.
    const androidStoreUrl = process.env.ANDROID_STORE_URL || process.env.NEXT_PUBLIC_ANDROID_STORE_URL || ''
    const iosStoreUrl = process.env.IOS_STORE_URL || process.env.NEXT_PUBLIC_IOS_STORE_URL || ''
    const releaseNotes = process.env.APP_RELEASE_NOTES || ''
    const launchMode = process.env.APP_LAUNCH_MODE || 'open'
    const launchMessage = process.env.APP_LAUNCH_MESSAGE || 'We are preparing your city. You will get access soon.'
    const launchTitle = process.env.APP_LAUNCH_TITLE || 'You are early'

    return NextResponse.json({
      latestVersion,
      minSupportedVersion,
      androidStoreUrl,
      iosStoreUrl,
      releaseNotes,
      launchMode,
      launchMessage,
      launchTitle,
    }, { headers: corsHeaders })
  } catch (err: any) {
    console.error('Error in /api/app/version:', err)
    return NextResponse.json({ error: err?.message || 'Failed to fetch version' }, { status: 500, headers: corsHeaders })
  }
}
