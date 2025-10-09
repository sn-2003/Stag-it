import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const settingsSchema = z.object({
  isMatchmakingEnabled: z.boolean(),
  maxDistance: z.number().min(1).max(100),
  minAge: z.number().min(18).max(100),
  maxAge: z.number().min(18).max(100),
  hideFullName: z.boolean(),
  hideContact: z.boolean(),
  hideLocation: z.boolean(),
  allowedClubIds: z.array(z.string()).optional(),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const settings = await prisma.stagUserSettings.findUnique({
      where: { userId: session.user.id }
    })

    return NextResponse.json({ 
      success: true, 
      settings: settings || {
        isMatchmakingEnabled: false,
        maxDistance: 10,
        minAge: 18,
        maxAge: 35,
        hideFullName: true,
        hideContact: true,
        hideLocation: true,
        allowedClubIds: [],
        blockedUserIds: []
      }
    })
  } catch (error) {
    console.error("Error fetching stag settings:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const validation = settingsSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json({ 
        error: "Invalid data", 
        details: validation.error.format() 
      }, { status: 400 })
    }

    const data = validation.data

    // Validate age range
    if (data.minAge >= data.maxAge) {
      return NextResponse.json({ 
        error: "Minimum age must be less than maximum age" 
      }, { status: 400 })
    }

    const settings = await prisma.stagUserSettings.upsert({
      where: { userId: session.user.id },
      update: data,
      create: {
        userId: session.user.id,
        ...data
      }
    })

    return NextResponse.json({ success: true, settings })
  } catch (error) {
    console.error("Error updating stag settings:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}