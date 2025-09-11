import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { uploadFile, deleteFile, getPublicUrl, generateFilePath, validateImageFile, STORAGE_BUCKETS } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const eventId = formData.get('eventId') as string

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!eventId) {
      return NextResponse.json({ error: "Event ID required" }, { status: 400 })
    }

    // Verify event ownership
    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        club: {
          ownerId: session.user.id
        }
      },
      include: { club: true }
    })

    if (!event) {
      return NextResponse.json({ error: "Event not found or unauthorized" }, { status: 404 })
    }

    // Validate the file
    validateImageFile(file)

    // Delete old event image if it exists
    if (event.imageUrl) {
      try {
        const oldPath = event.imageUrl.split('/').pop()
        if (oldPath) {
          await deleteFile(STORAGE_BUCKETS.EVENT_IMAGES, `events/${session.user.id}/${oldPath}`)
        }
      } catch (error) {
        console.warn("Failed to delete old event image:", error)
      }
    }

    // Generate new file path
    const filePath = generateFilePath('events', file.name, session.user.id)

    // Upload to Supabase
    await uploadFile(STORAGE_BUCKETS.EVENT_IMAGES, filePath, file, { upsert: true })

    // Get public URL
    const publicUrl = getPublicUrl(STORAGE_BUCKETS.EVENT_IMAGES, filePath)

    // Update event with new image URL
    const updatedEvent = await prisma.event.update({
      where: { id: eventId },
      data: { imageUrl: publicUrl }
    })

    return NextResponse.json({
      success: true,
      imageUrl: publicUrl,
      event: updatedEvent
    })
  } catch (error) {
    console.error("Error uploading event image:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 500 }
    )
  }
}