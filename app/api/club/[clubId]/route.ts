import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function PUT(
  request: NextRequest,
  { params }: { params: { clubId: string } }
) {
  return handleClubUpdate(request, params.clubId);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { clubId: string } }
) {
  return handleClubUpdate(request, params.clubId);
}

async function handleClubUpdate(
  request: NextRequest,
  clubId: string
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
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

    const updateData = await request.json()

    const updatedClub = await prisma.club.update({
      where: { id: clubId },
      data: updateData
    })

    return NextResponse.json(updatedClub)
  } catch (error) {
    console.error("Error updating club:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}