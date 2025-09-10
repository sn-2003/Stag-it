import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const clubs = await prisma.club.findMany({
      select: {
        id: true,
        name: true,
        location: true
      },
      orderBy: {
        name: 'asc'
      }
    })

    return NextResponse.json(clubs)
  } catch (error) {
    console.error("Error fetching clubs:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
