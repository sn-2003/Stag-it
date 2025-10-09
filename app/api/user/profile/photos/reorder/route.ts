import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { photos } = await request.json()

    if (!Array.isArray(photos)) {
      return NextResponse.json({ error: "Invalid photos data" }, { status: 400 })
    }

    // Validate photo data structure
    for (const photo of photos) {
      if (!photo.id || typeof photo.order !== 'number') {
        return NextResponse.json({ error: "Invalid photo data structure" }, { status: 400 })
      }
    }

    // Update photo orders in the database
    const updatePromises = photos.map(photo =>
      prisma.userPhoto.update({
        where: {
          id: photo.id,
          userId: session.user.id, // Ensure user can only update their own photos
        },
        data: {
          order: photo.order,
        },
      })
    )

    await Promise.all(updatePromises)

    return NextResponse.json({ success: true, message: "Photo order updated successfully" })
  } catch (error) {
    console.error("Error updating photo order:", error)
    return NextResponse.json(
      { error: "Failed to update photo order" },
      { status: 500 }
    )
  }
}
