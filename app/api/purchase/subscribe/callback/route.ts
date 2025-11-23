import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { getPhonePeClient } from "@/lib/phonepe-config"
import { prisma } from "@/lib/prisma"
import type { PlanType } from "@prisma/client"

function addDuration(start: Date, duration: string): Date | null {
  const d = new Date(start)
  switch (duration) {
    case "WEEK": d.setDate(d.getDate() + 7); return d
    case "MONTH": d.setMonth(d.getMonth() + 1); return d
    case "THREE_MONTHS": d.setMonth(d.getMonth() + 3); return d
    case "SIX_MONTHS": d.setMonth(d.getMonth() + 6); return d
    case "LIFETIME": return null
    default: return null
  }
}

export async function GET(request: NextRequest) {
  try {
    // Note: user may not be authenticated if PhonePe redirects the browser; we'll still try to detect user
    const user = await getCurrentUser(request)
    const { searchParams } = new URL(request.url)
    const merchantOrderId = searchParams.get("merchantOrderId")
    const plan = (searchParams.get("plan") || "").toUpperCase()
    const duration = (searchParams.get("duration") || "").toUpperCase()

    console.log('Subscribe callback invoked', { merchantOrderId, plan, duration, source: request.nextUrl.searchParams.get('source'), userId: user?.id })

    if (!merchantOrderId || !plan || !duration) {
      return NextResponse.redirect(new URL(`/pricing?error=missing_params`, request.url))
    }

    // Verify with PhonePe
    const client = getPhonePeClient()
    let orderStatus
    try {
      orderStatus = await client.getOrderStatus(merchantOrderId)
      console.log('PhonePe order status response:', JSON.stringify(orderStatus, null, 2))
    } catch (phonePeError) {
      console.error('PhonePe API error:', phonePeError)
      const source = request.nextUrl.searchParams.get('source') || request.nextUrl.searchParams.get('origin')
      const appScheme = process.env.NEXT_PUBLIC_APP_SCHEME || process.env.EXPO_SCHEME || 'myapp'
      if (source === 'app') {
        return NextResponse.redirect(`${appScheme}://subscription-callback?merchantOrderId=${encodeURIComponent(merchantOrderId)}&plan=${encodeURIComponent(plan)}&duration=${encodeURIComponent(duration)}&status=failed`)
      }
      return NextResponse.redirect(new URL(`/pricing?error=payment_verification_failed`, request.url))
    }

    // Check payment status - PhonePe returns state as 'COMPLETED' or 'SUCCESS' for successful payments
    const success = orderStatus?.state === 'COMPLETED' || orderStatus?.state === 'SUCCESS'

    if (!success) {
      console.log('Payment not successful, orderStatus.state:', orderStatus?.state)
      // If started from the mobile app, redirect back into the app with failure status
      const source = request.nextUrl.searchParams.get('source') || request.nextUrl.searchParams.get('origin')
      const appScheme = process.env.NEXT_PUBLIC_APP_SCHEME || process.env.EXPO_SCHEME || 'myapp'
      if (source === 'app') {
        return NextResponse.redirect(`${appScheme}://subscription-callback?merchantOrderId=${encodeURIComponent(merchantOrderId)}&plan=${encodeURIComponent(plan)}&duration=${encodeURIComponent(duration)}&status=failed`)
      }

      return NextResponse.redirect(new URL(`/pricing?error=payment_failed`, request.url))
    }

    // Determine userId for subscription: prefer logged-in user, else attempt from merchantOrderId prefix
    let userId = user?.id || ''
    if (!userId) {
      // merchantOrderId format: sub_{userId}_{plan}_{duration}_{timestamp}
      const parts = merchantOrderId.split('_')
      if (parts.length >= 3) {
        userId = parts[1]
      }
    }

    if (!userId) {
      return NextResponse.redirect(new URL(`/pricing?error=no_user`, request.url))
    }

    const now = new Date()
    const expiresAt = addDuration(now, duration)

    // Cancel existing active subs
    await prisma.subscription.updateMany({
      where: {
        userId,
        status: 'ACTIVE',
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
      },
      data: { status: 'CANCELLED' }
    })

    await prisma.subscription.create({
      data: {
        userId,
        plan: plan as unknown as PlanType,
        status: 'ACTIVE',
        startedAt: now,
        expiresAt,
      }
    })
    console.log('Created subscription for user', { userId, plan, duration, expiresAt })

    // If the payment flow was started from the mobile app, redirect to the app deep link
    const source = request.nextUrl.searchParams.get('source') || request.nextUrl.searchParams.get('origin')
    const appScheme = process.env.NEXT_PUBLIC_APP_SCHEME || process.env.EXPO_SCHEME || 'myapp'
    if (source === 'app') {
      // Some browsers / in-app browsers may block direct redirects to custom schemes.
      // Return an HTML page that tries to open the app via window.location and
      // offers a fallback link/button the user can tap.
      const deepLink = `${appScheme}://subscription-callback?merchantOrderId=${encodeURIComponent(merchantOrderId)}&plan=${encodeURIComponent(plan)}&duration=${encodeURIComponent(duration)}&status=success`
      console.log('Redirecting to app deep link via HTML fallback', { deepLink })
      const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1" /><title>Return to App</title></head><body style="display:flex;align-items:center;justify-content:center;height:100vh;margin:0;font-family:Arial,Helvetica,sans-serif;background:#fff;color:#111"><div style="max-width:420px;padding:24px;text-align:center"><h2>Return to Stag-It</h2><p>Please wait — we are returning you to the app. If nothing happens, tap the button below.</p><p style="margin-top:18px"><a id="open" href="${deepLink}" style="display:inline-block;padding:12px 18px;background:#111;color:#fff;border-radius:8px;text-decoration:none">Open App</a></p><script>console.log('Attempting to open app via deep link');function openApp(){window.location='${deepLink}'}setTimeout(openApp,500);</script></div></body></html>`
      return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
    }

    return NextResponse.redirect(new URL(`/pricing?success=1`, request.url))
  } catch (e) {
    console.error("Subscription callback error:", e)
    return NextResponse.redirect(new URL(`/pricing?error=server`, request.url))
  }
}


