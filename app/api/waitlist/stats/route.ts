import { NextResponse } from "next/server"
import { getWaitlistStats } from "@/app/actions"

export async function GET() {
  try {
    const stats = await getWaitlistStats()
    return NextResponse.json(stats)
  } catch (error) {
    console.error("Waitlist stats API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}