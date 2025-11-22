import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { getPhonePeClient } from "@/lib/phonepe-config"
import { prisma } from "@/lib/prisma"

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

    if (!merchantOrderId || !plan || !duration) {
      return NextResponse.redirect(new URL(`/pricing?error=missing_params`, request.url))
    }

    // Verify with PhonePe
    const client = getPhonePeClient()
    const result = await client.getOrderStatus(merchantOrderId)
    const success = (result as any)?.success === true || String((result as any)?.code || '').toUpperCase() === 'PAYMENT_SUCCESS'

    if (!success) {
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
        plan,
        status: 'ACTIVE',
        startedAt: now,
        expiresAt,
      }
    })

    // If the payment flow was started from the mobile app, redirect to the app deep link
    const source = request.nextUrl.searchParams.get('source') || request.nextUrl.searchParams.get('origin')
    const appScheme = process.env.NEXT_PUBLIC_APP_SCHEME || process.env.EXPO_SCHEME || 'myapp'
    if (source === 'app') {
      return NextResponse.redirect(`${appScheme}://subscription-callback?merchantOrderId=${encodeURIComponent(merchantOrderId)}&plan=${encodeURIComponent(plan)}&duration=${encodeURIComponent(duration)}&status=success`)
    }

    return NextResponse.redirect(new URL(`/pricing?success=1`, request.url))
  } catch (e) {
    console.error("Subscription callback error:", e)
    return NextResponse.redirect(new URL(`/pricing?error=server`, request.url))
  }
}


