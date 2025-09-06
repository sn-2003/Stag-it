import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { z } from "zod"

// GET /api/club/[clubId]/gallery/[imageId] - Get a specific gallery image
export async function GET(
  request: Request,
  { params }: { params: { clubId: string; imageId: string } }
) {
  try {
    const galleryImage = await prisma.clubGalleryImage.findUnique({
      where: { id: params.imageId, clubId: params.clubId },
    })

    if (!galleryImage) {
      return NextResponse.json(
        { error: 'Gallery image not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(galleryImage)
  } catch (error) {
    console.error('Error fetching gallery image:', error)
    return NextResponse.json(
      { error: 'Failed to fetch gallery image' },
      { status: 500 }
    )
  }
}

// PATCH /api/club/[clubId]/gallery/[imageId] - Update a gallery image
export async function PATCH(
  request: Request,
  { params }: { params: { clubId: string; imageId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify the user is the club owner
    const club = await prisma.club.findUnique({
      where: { id: params.clubId },
      select: { ownerId: true }
    })

    if (!club) {
      return NextResponse.json(
        { error: 'Club not found' },
        { status: 404 }
      )
    }

    if (club.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Unauthorized: Only the club owner can update gallery images' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const schema = z.object({
      caption: z.string().optional(),
      isFeatured: z.boolean().optional(),
      order: z.number().int().optional()
    })

    const validation = schema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid data', details: validation.error.format() },
        { status: 400 }
      )
    }

    // If setting this as featured, unfeature any other featured images
    if (validation.data.isFeatured === true) {
      await prisma.clubGalleryImage.updateMany({
        where: { 
          clubId: params.clubId,
          isFeatured: true,
          id: { not: params.imageId }
        },
        data: { isFeatured: false }
      })
    }

    const updatedImage = await prisma.clubGalleryImage.update({
      where: { id: params.imageId, clubId: params.clubId },
      data: validation.data
    })

    return NextResponse.json(updatedImage)
  } catch (error) {
    console.error('Error updating gallery image:', error)
    return NextResponse.json(
      { error: 'Failed to update gallery image' },
      { status: 500 }
    )
  }
}

// DELETE /api/club/[clubId]/gallery/[imageId] - Delete a gallery image
export async function DELETE(
  request: Request,
  { params }: { params: { clubId: string; imageId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify the user is the club owner
    const club = await prisma.club.findUnique({
      where: { id: params.clubId },
      select: { ownerId: true }
    })

    if (!club) {
      return NextResponse.json(
        { error: 'Club not found' },
        { status: 404 }
      )
    }

    if (club.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Unauthorized: Only the club owner can delete gallery images' },
        { status: 403 }
      )
    }

    // Get the image first to get the file path
    const image = await prisma.clubGalleryImage.findUnique({
      where: { id: params.imageId, clubId: params.clubId },
      select: { imageUrl: true }
    })

    if (!image) {
      return NextResponse.json(
        { error: 'Image not found' },
        { status: 404 }
      )
    }

    // Delete the image record
    await prisma.clubGalleryImage.delete({
      where: { id: params.imageId, clubId: params.clubId }
    })

    // Extract the file path from the URL
    const url = new URL(image.imageUrl)
    const pathParts = url.pathname.split('/')
    const bucket = pathParts[1] // The bucket name is the first part of the path
    const filePath = pathParts.slice(2).join('/') // The rest is the file path

    // Delete the file from storage
    try {
      await fetch(`${process.env.NEXTAUTH_URL}/api/upload/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bucket,
          path: filePath
        })
      })
    } catch (error) {
      console.error('Failed to delete file from storage:', error)
      // Continue even if file deletion fails
    }

    return new Response(null, { status: 204 })
  } catch (error) {
    console.error('Error deleting gallery image:', error)
    return NextResponse.json(
      { error: 'Failed to delete gallery image' },
      { status: 500 }
    )
  }
}
