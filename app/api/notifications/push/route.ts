import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth-helper'
import { savePushToken, removePushToken } from '@/lib/push'
import { ratelimit } from '@/lib/ratelimit'

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Apply rate limiting per user for push token registrations
    try {
      const rl = await ratelimit.limit(user.id)
      if (!rl || rl.success === false) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
      }
    } catch (e) {
      console.warn('Rate limit check failed, continuing:', e)
    }

    const body = await request.json()
    const { token, platform } = body || {}
    if (!token) return NextResponse.json({ error: 'Token is required' }, { status: 400 })

    const saved = await savePushToken(user.id, token, platform)
    return NextResponse.json({ success: true, token: saved.token })
  } catch (err: any) {
    console.error('Error registering push token:', err)
    return NextResponse.json({ error: err?.message || 'Failed to register push token' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Apply rate limiting per user for push token removals
    try {
      const rl = await ratelimit.limit(user.id + ':del')
      if (!rl || rl.success === false) {
        return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
      }
    } catch (e) {
      console.warn('Rate limit check failed, continuing:', e)
    }

    const body = await request.json()
    const { token } = body || {}
    if (!token) return NextResponse.json({ error: 'Token is required' }, { status: 400 })

    const res = await removePushToken(token)
    if (!res.success) return NextResponse.json({ error: res.error || 'Failed' }, { status: 500 })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('Error removing push token:', err)
    return NextResponse.json({ error: err?.message || 'Failed to remove push token' }, { status: 500 })
  }
}
