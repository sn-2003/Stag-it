import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function DELETE(
  request: NextRequest,
  { params }: { params: { requestId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify ownership
    const stagRequest = await prisma.stagRequest.findFirst({
      where: {
        id: params.requestId,
        userId: session.user.id
      }
    })

    if (!stagRequest) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 })
    }

    // Delete the request
    await prisma.stagRequest.update({
      where: { id: params.requestId },
      data: { isActive: false }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting stag request:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { requestId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { action } = await request.json()

    if (action === "accept") {
      // Only girls can accept requests
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { gender: true }
      })

      if (!user || user.gender !== 'FEMALE') {
        return NextResponse.json({ error: "Only female users can accept requests" }, { status: 403 })
      }

      // Get the request
      const stagRequest = await prisma.stagRequest.findUnique({
        where: { id: params.requestId },
        include: {
          user: {
            select: { id: true, gender: true }
          }
        }
      })

      if (!stagRequest || !stagRequest.isActive || stagRequest.expiresAt < new Date()) {
        return NextResponse.json({ error: "Request not found or expired" }, { status: 404 })
      }

      // Check if already matched
      const existingMatch = await prisma.stagMatch.findFirst({
        where: {
          requestId: params.requestId,
          girlUserId: session.user.id
        }
      })

      if (existingMatch) {
        return NextResponse.json({ error: "Already matched with this request" }, { status: 400 })
      }

      // Create match
      const match = await prisma.stagMatch.create({
        data: {
          requestId: params.requestId,
          girlUserId: session.user.id,
          boyUserId: stagRequest.userId,
          status: 'MATCHED'
        },
        include: {
          girl: {
            select: {
              id: true,
              name: true,
              image: true
            }
          },
          boy: {
            select: {
              id: true,
              name: true,
              image: true
            }
          },
          request: {
            include: {
              preferredClub: {
                select: {
                  id: true,
                  name: true,
                  location: true
                }
              }
            }
          }
        }
      })

      // Deactivate the request since it's been matched
      await prisma.stagRequest.update({
        where: { id: params.requestId },
        data: { isActive: false }
      })

      return NextResponse.json({ success: true, match })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error processing stag request action:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}