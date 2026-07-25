import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { getCurrentUser } from "@/lib/auth-helper"
import { getPhonePeClient, getPhonePeConfig } from "@/lib/phonepe-config"
import { StandardCheckoutPayRequest } from "@/lib/phonepe-sdk"

const PRICES: Record<string, Record<string, number>> = {
  STAG_BOOST: { WEEK: 99, MONTH: 199, THREE_MONTHS: 475, SIX_MONTHS: 849, LIFETIME: 0 },
  STAG_PRO:   { WEEK: 149, MONTH: 419, THREE_MONTHS: 1099, SIX_MONTHS: 1999, LIFETIME: 4999 },
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const plan = String(body.plan || "").toUpperCase()
    const duration = String(body.duration || "").toUpperCase()

    if (!PRICES[plan] || PRICES[plan][duration] === undefined) {
      return NextResponse.json({ error: "Invalid plan or duration" }, { status: 400 })
    }

    const amountInRupees = PRICES[plan][duration]
    const client = getPhonePeClient()
    const cfg = getPhonePeConfig()

    // Build a merchantOrderId but ensure it stays within PhonePe's 63 char limit.
    // Use a hash when the raw composed id would be too long.
    const rawId = `${user.id}_${plan}_${duration}_${Date.now()}`
    let merchantOrderId = `sub_${rawId}`
    if (merchantOrderId.length > 63) {
      const shortHash = crypto.createHash('sha256').update(rawId).digest('hex').slice(0, 24)
      // keep format readable but short: sub_<hash>_<timestamp>
      merchantOrderId = `sub_${shortHash}_${Date.now()}`
    }
    const amountInPaisa = Math.max(100, Math.round(amountInRupees * 100)) // min 1 INR

    // Redirect back to our subscription callback with context
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
    // Preserve origin if provided by client (e.g., app) so callback can redirect accordingly
    const source = body?.origin ? `&source=${encodeURIComponent(body.origin)}` : ''
    const redirectUrl = `${baseUrl}/api/purchase/subscribe/callback?merchantOrderId=${encodeURIComponent(merchantOrderId)}&plan=${encodeURIComponent(plan)}&duration=${encodeURIComponent(duration)}${source}`

    const paymentRequest = StandardCheckoutPayRequest.builder()
      .merchantOrderId(merchantOrderId)
      .amount(amountInPaisa)
      .redirectUrl(redirectUrl)
      .build()

    const paymentResponse = await client.pay(paymentRequest)
    const url = (paymentResponse as any)?.redirectUrl
    console.log('Initialized subscription payment', { merchantOrderId, amountInPaisa, paymentResponse: paymentResponse && typeof paymentResponse === 'object' ? { redirectUrl: (paymentResponse as any).redirectUrl } : paymentResponse })
    if (!url) {
      console.error('No redirect URL returned from payment provider', { merchantOrderId, paymentResponse })
      return NextResponse.json({ error: "Failed to get PhonePe redirect URL" }, { status: 500 })
    }

    return NextResponse.json({ success: true, redirectUrl: url, merchantOrderId })
  } catch (e) {
    console.error("Failed to initialize subscription payment:", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


