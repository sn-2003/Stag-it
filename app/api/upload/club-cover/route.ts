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

    // Get the club owned by this user
    const club = await prisma.club.findFirst({
      where: { ownerId: session.user.id }
    })

    if (!club) {
      return NextResponse.json({ error: "Club not found" }, { status: 404 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Validate the file
    validateImageFile(file)

    // Delete old cover image if it exists
    if (club.coverImageUrl) {
      try {
        const oldPath = club.coverImageUrl.split('/').pop()
        if (oldPath) {
          await deleteFile(STORAGE_BUCKETS.CLUB_LOGOS, `covers/${session.user.id}/${oldPath}`)
        }
      } catch (error) {
        console.warn("Failed to delete old cover image:", error)
      }
    }

    // Generate new file path
    const filePath = generateFilePath('covers', file.name, session.user.id)

    // Upload to Supabase
    await uploadFile(STORAGE_BUCKETS.CLUB_LOGOS, filePath, file, { upsert: true })

    // Get public URL
    const publicUrl = getPublicUrl(STORAGE_BUCKETS.CLUB_LOGOS, filePath)

    // Update club with new cover image URL
    const updatedClub = await prisma.club.update({
      where: { id: club.id },
      data: { coverImageUrl: publicUrl }
    })

    return NextResponse.json({
      success: true,
      coverImageUrl: publicUrl,
      club: updatedClub
    })
  } catch (error) {
    console.error("Error uploading club cover image:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 500 }
    )
  }
}