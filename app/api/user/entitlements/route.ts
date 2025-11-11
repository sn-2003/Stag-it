import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { getUserEntitlements } from "@/lib/entitlements"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const ent = await getUserEntitlements(user.id)
    return NextResponse.json({ success: true, entitlements: ent })
  } catch (e) {
    console.error("Failed to fetch entitlements", e)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}


