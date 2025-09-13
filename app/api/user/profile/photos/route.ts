import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createClient } from "@supabase/supabase-js"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const data = await request.formData()
    const file: File | null = data.get("file") as unknown as File

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    const fileExt = file.name.split('.').pop()
    const fileName = `${session.user.id}-${Date.now()}.${fileExt}`
    const filePath = `profile-photos/${fileName}`

    const { error: uploadError } = await supabase.storage
      .from('user-avatars')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (uploadError) {
      console.error('Supabase upload error:', uploadError)
      return NextResponse.json({ error: 'Failed to upload photo to storage' }, { status: 500 })
    }

    const { data: { publicUrl } } = supabase.storage
      .from('user-avatars')
      .getPublicUrl(filePath)

    const userPhotosCount = await prisma.userPhoto.count({ where: { userId: session.user.id } })

    const newPhoto = await prisma.userPhoto.create({
      data: {
        userId: session.user.id,
        url: publicUrl,
        order: userPhotosCount + 1,
      },
    })

    return NextResponse.json(newPhoto, { status: 201 })

  } catch (error) {
    console.error("Error uploading photo:", error)
    return NextResponse.json({ error: "An error occurred while uploading the photo." }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { photoId } = await request.json()

    if (!photoId) {
      return NextResponse.json({ error: "Photo ID is required" }, { status: 400 })
    }

    const photo = await prisma.userPhoto.findUnique({
      where: { id: photoId },
    })

    if (!photo || photo.userId !== session.user.id) {
      return NextResponse.json({ error: "Photo not found or you do not have permission to delete it" }, { status: 404 })
    }

    // Delete from Supabase Storage
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const filePath = photo.url.split('/').pop() // Get filename from URL
    if (filePath) {
      const { error: deleteError } = await supabase.storage
        .from('user-avatars')
        .remove([`profile-photos/${filePath}`])

      if (deleteError) {
        console.error('Supabase delete error:', deleteError)
        // We don't return an error here because the DB record is still deleted
      }
    }

    // Delete from database
    await prisma.userPhoto.delete({ where: { id: photoId } })

    // Reorder remaining photos
    const remainingPhotos = await prisma.userPhoto.findMany({
      where: { userId: session.user.id },
      orderBy: { order: 'asc' }
    })

    // Update orders sequentially
    for (let i = 0; i < remainingPhotos.length; i++) {
      await prisma.userPhoto.update({
        where: { id: remainingPhotos[i].id },
        data: { order: i + 1 }
      })
    }

    return NextResponse.json({ success: true, message: "Photo deleted successfully" })

  } catch (error) {
    console.error("Error deleting photo:", error)
    return NextResponse.json({ error: "An error occurred while deleting the photo." }, { status: 500 })
  }
}
