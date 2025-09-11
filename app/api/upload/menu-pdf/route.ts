import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { uploadFile, deleteFile, getPublicUrl, generateFilePath, STORAGE_BUCKETS } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const clubId = formData.get('clubId') as string

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!clubId) {
      return NextResponse.json({ error: "Club ID required" }, { status: 400 })
    }

    // Verify club ownership
    const club = await prisma.club.findFirst({
      where: {
        id: clubId,
        ownerId: session.user.id
      }
    })

    if (!club) {
      return NextResponse.json({ error: "Club not found or unauthorized" }, { status: 404 })
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: "Only PDF files are allowed" }, { status: 400 })
    }

    // Validate file size (10MB max for PDFs)
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json({ error: "File too large. Maximum size is 10MB" }, { status: 400 })
    }

    // Delete old menu PDF if it exists
    if (club.menuPdfUrl) {
      try {
        const oldPath = club.menuPdfUrl.split('/').pop()
        if (oldPath) {
          await deleteFile(STORAGE_BUCKETS.CLUB_LOGOS, `menus/${session.user.id}/${oldPath}`)
        }
      } catch (error) {
        console.warn("Failed to delete old menu PDF:", error)
      }
    }

    // Generate new file path
    const filePath = generateFilePath('menus', file.name, session.user.id)

    // Upload to Supabase
    await uploadFile(STORAGE_BUCKETS.CLUB_LOGOS, filePath, file, { upsert: true })

    // Get public URL
    const publicUrl = getPublicUrl(STORAGE_BUCKETS.CLUB_LOGOS, filePath)

    // Update club with new menu PDF URL
    const updatedClub = await prisma.club.update({
      where: { id: clubId },
      data: { menuPdfUrl: publicUrl }
    })

    return NextResponse.json({
      success: true,
      pdfUrl: publicUrl,
      club: updatedClub
    })
  } catch (error) {
    console.error("Error uploading menu PDF:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 500 }
    )
  }
}