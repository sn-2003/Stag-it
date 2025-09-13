import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const location = searchParams.get('location')

    const whereClause = location ? {
      location: {
        contains: location,
        mode: 'insensitive' as const
      }
    } : {}

    const clubs = await prisma.club.findMany({
      where: whereClause,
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
