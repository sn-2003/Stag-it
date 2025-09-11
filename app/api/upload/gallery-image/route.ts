import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { uploadFile, getPublicUrl, generateFilePath, validateImageFile, STORAGE_BUCKETS } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const clubId = formData.get('clubId') as string

    if (!file || !clubId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Verify the user is the club owner
    const club = await prisma.club.findUnique({
      where: { id: clubId, ownerId: session.user.id }
    })

    if (!club) {
      return NextResponse.json({ error: "Club not found or unauthorized" }, { status: 404 })
    }

    // Validate the file
    validateImageFile(file)

    // Generate file path
    const timestamp = Date.now()
    const filePath = generateFilePath('gallery', `${clubId}/${timestamp}_${file.name}`, session.user.id)

    // Upload to Supabase
    await uploadFile(STORAGE_BUCKETS.CLUB_LOGOS, filePath, file, { upsert: true })
    
    // Get public URL
    const publicUrl = getPublicUrl(STORAGE_BUCKETS.CLUB_LOGOS, filePath)

    return NextResponse.json({ 
      success: true, 
      url: publicUrl,
      filePath
    })

  } catch (error: any) {
    console.error("Error uploading gallery image:", error)
    return NextResponse.json(
      { error: error.message || "Failed to upload image" },
      { status: 500 }
    )
  }
}
