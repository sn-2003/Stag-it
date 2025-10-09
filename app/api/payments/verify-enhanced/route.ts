import { type NextRequest, NextResponse } from "next/server"

/**
 * This endpoint has been migrated to PhonePe.
 * Redirecting to the new PhonePe verify endpoint.
 */
export async function POST(request: NextRequest) {
  try {
    // Redirect to the PhonePe verify endpoint
    const url = new URL('/api/payments/verify-phonepe', request.url)
    
    // Forward the request body
    const body = await request.json()
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    
    const data = await response.json()
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    console.error('Error redirecting to PhonePe verify endpoint:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'REDIRECT_FAILED',
        message: 'Failed to redirect to PhonePe verification endpoint',
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}