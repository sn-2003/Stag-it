import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { createClient } from "@supabase/supabase-js"
import { getCurrentUser } from "@/lib/auth-helper"

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);

    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const data = await request.formData()

    // Debug: log form keys to help diagnose missing file
    try {
      const keys = Array.from((data as any).keys ? (data as any).keys() : [])
      console.log('Profile photo upload form keys:', keys)
    } catch (e) {
      // ignore logging errors
    }

    const fileEntry = data.get("file")

    if (!fileEntry) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // `fileEntry` may be a File (browser) or a Blob-like object (React Native).
    // Be defensive: try to read `name` first, otherwise infer extension from MIME type.
    const file: File | Blob = fileEntry as unknown as File | Blob

    let fileExt = 'jpg'
    const originalName = (file as any)?.name
    if (originalName && typeof originalName === 'string') {
      const parts = originalName.split('.')
      if (parts.length > 1) fileExt = parts.pop() as string
    } else if ((file as any)?.type) {
      const mime = (file as any).type as string
      const maybeExt = mime.split('/').pop()
      if (maybeExt) fileExt = maybeExt === 'jpeg' ? 'jpg' : maybeExt
    }

    const fileName = `${user.id}-${Date.now()}.${fileExt}`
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

    const getUrlRes = await supabase.storage
      .from('user-avatars')
      .getPublicUrl(filePath)

    // supabase client may return { data: { publicUrl } } or other shape; log for debugging
    console.log('Supabase getPublicUrl response:', JSON.stringify(getUrlRes))

    let publicUrl: string | undefined = (getUrlRes as any)?.data?.publicUrl || (getUrlRes as any)?.publicUrl

    // If publicUrl is not available (private bucket), create a signed URL as fallback
    if (!publicUrl) {
      try {
        const signedRes = await supabase.storage
          .from('user-avatars')
          .createSignedUrl(filePath, 60 * 60) // 1 hour
        console.log('Supabase createSignedUrl response:', JSON.stringify(signedRes))
        publicUrl = (signedRes as any)?.data?.signedUrl || (signedRes as any)?.signed_url
      } catch (e) {
        console.error('Error creating signed URL:', e)
      }
    }

    const userPhotosCount = await prisma.userPhoto.count({ where: { userId: user.id } })

    const newPhoto = await prisma.userPhoto.create({
      data: {
        userId: user.id,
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
    const user = await getCurrentUser(request);

    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { photoId, url } = body || {}

    if (!photoId && !url) {
      return NextResponse.json({ error: "Photo ID or URL is required" }, { status: 400 })
    }

    let photo = null as any
    if (photoId) {
      photo = await prisma.userPhoto.findUnique({ where: { id: photoId } })
    } else if (url) {
      // find by url if an id wasn't provided (client fallback)
      photo = await prisma.userPhoto.findFirst({ where: { url } })
    }

    if (!photo || photo.userId !== user.id) {
      return NextResponse.json({ error: "Photo not found or you do not have permission to delete it" }, { status: 404 })
    }

    // Prevent deleting the last remaining photo for the user
    const userPhotosCount = await prisma.userPhoto.count({ where: { userId: user.id } })
    if (userPhotosCount <= 1) {
      return NextResponse.json({ error: "You must have at least one profile photo." }, { status: 400 })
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
      where: { userId: user.id },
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
