import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { z } from "zod"

// GET /api/club/[clubId]/gallery - Get all gallery images for a club
export async function GET(
  request: Request,
  { params }: { params: { clubId: string } }
) {
  try {
    const galleryImages = await prisma.clubGalleryImage.findMany({
      where: { clubId: params.clubId },
      orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }, { createdAt: 'desc' }],
    })

    return NextResponse.json(galleryImages)
  } catch (error) {
    console.error('Error fetching gallery images:', error)
    return NextResponse.json(
      { error: 'Failed to fetch gallery images' },
      { status: 500 }
    )
  }
}

// POST /api/club/[clubId]/gallery - Add a new image to the club gallery
export async function POST(
  request: Request,
  { params }: { params: { clubId: string } }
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
        { error: 'Unauthorized: Only the club owner can add gallery images' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const schema = z.object({
      imageUrl: z.string().url('Valid image URL is required'),
      caption: z.string().optional(),
      isFeatured: z.boolean().optional().default(false),
      order: z.number().int().optional().default(0)
    })

    const validation = schema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid data', details: validation.error.format() },
        { status: 400 }
      )
    }

    const galleryImage = await prisma.clubGalleryImage.create({
      data: {
        clubId: params.clubId,
        imageUrl: validation.data.imageUrl,
        caption: validation.data.caption,
        isFeatured: validation.data.isFeatured,
        order: validation.data.order
      }
    })

    return NextResponse.json(galleryImage, { status: 201 })
  } catch (error) {
    console.error('Error adding gallery image:', error)
    return NextResponse.json(
      { error: 'Failed to add gallery image' },
      { status: 500 }
    )
  }
}
