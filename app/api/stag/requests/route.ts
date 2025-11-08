import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { createMatchRequestNotification } from "@/lib/notifications"
import { calculateDistance } from "@/lib/utils"

const createRequestSchema = z.object({
  preferredClubId: z.string().optional(),
  preferredEventId: z.string().optional(),
  note: z.string().max(200).optional(),
  location: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
})

const getRequestsSchema = z.object({
  location: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  maxDistance: z.string().optional(),
  minAge: z.string().optional(),
  maxAge: z.string().optional(),
  clubId: z.string().optional(),
  eventId: z.string().optional(),
  limit: z.string().optional(),
  offset: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const authUser = await getCurrentUser(request)
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Fetch full user data
    const currentUser = await prisma.user.findUnique({
      where: { id: authUser.id }
    })

    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check age requirement (18+)
    if (currentUser.dateOfBirth) {
      const age = new Date().getFullYear() - new Date(currentUser.dateOfBirth).getFullYear()
      if (age < 18) {
        return NextResponse.json({ error: "Must be 18+ to use matchmaking" }, { status: 403 })
      }
    }

    const body = await request.json()
    const validation = createRequestSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json({ 
        error: "Invalid data", 
        details: validation.error.format() 
      }, { status: 400 })
    }

    const { preferredClubId, preferredEventId, note, location, latitude, longitude } = validation.data

    // Validate preferredClubId if provided
    let validPreferredClubId = null
    if (preferredClubId && preferredClubId !== "none" && preferredClubId !== "") {
      const club = await prisma.club.findUnique({
        where: { id: preferredClubId }
      })
      if (club) {
        validPreferredClubId = preferredClubId
      } else {
        return NextResponse.json({ error: "Invalid preferred club ID" }, { status: 400 })
      }
    }

    // Validate preferredEventId if provided
    let validPreferredEventId = null
    if (preferredEventId && preferredEventId !== "none" && preferredEventId !== "") {
      const event = await prisma.event.findUnique({
        where: { id: preferredEventId }
      })
      if (event) {
        validPreferredEventId = preferredEventId
      } else {
        return NextResponse.json({ error: "Invalid preferred event ID" }, { status: 400 })
      }
    }

    // No daily request limit enforced (removed limit to allow unlimited creations per day)

    // Check if user has an active request
    const existingRequest = await prisma.stagRequest.findFirst({
      where: {
        userId: currentUser.id,
        isActive: true,
        expiresAt: { gt: new Date() }
      }
    })

    if (existingRequest) {
      const timeRemaining = Math.ceil((new Date(existingRequest.expiresAt).getTime() - new Date().getTime()) / (1000 * 60 * 60))
      return NextResponse.json({ 
        error: `You already have an active request. It expires in ${timeRemaining} hours. You can delete it in "My Requests" to create a new one.` 
      }, { status: 400 })
    }

    // Create new request (expires in 24 hours)
    const expiresAt = new Date()
    expiresAt.setHours(expiresAt.getHours() + 24)

    const stagRequest = await prisma.stagRequest.create({
      data: {
        userId: currentUser.id,
        preferredClubId: validPreferredClubId,
        preferredEventId: validPreferredEventId,
        note,
        location,
        latitude,
        longitude,
        expiresAt,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            dateOfBirth: true
          }
        },
        preferredClub: {
          select: {
            id: true,
            name: true,
            location: true
          }
        }
      }
    })

    // Note: daily limit tracking has been removed; no upsert performed

    // Create notification for match request
    try {
      await createMatchRequestNotification(
        currentUser.id, 
        stagRequest.user.name || 'User', 
        'Stag Matching', 
        stagRequest.id
      )
    } catch (notificationError) {
      console.error("Failed to create match request notification:", notificationError)
      // Don't fail the request creation if notification fails
    }

    // After creating the request, return the freshly fetched list of the
    // user's requests so clients can update UI immediately without an extra
    // round-trip. We reuse the same transformation used by the
    // /api/stag/my-requests endpoint.
    const requests = await prisma.stagRequest.findMany({
      where: { userId: currentUser.id },
      include: {
        user: {
          select: {
            preferences: {
              select: {
                preferredMusicGenres: true,
                preferredEventTypes: true
              }
            }
          }
        },
        preferredClub: {
          select: {
            id: true,
            name: true,
            location: true
          }
        },
        matches: {
          where: { status: 'MATCHED' },
          include: {
            girl: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        },
        _count: {
          select: {
            matches: {
              where: { status: 'PENDING' }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    const transformedRequests = requests.map((request: any) => ({
      ...request,
      preferences: request.user?.preferences || null
    }))

    return NextResponse.json({ success: true, request: stagRequest, requests: transformedRequests })
  } catch (error) {
    console.error("Error creating stag request:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const authUser = await getCurrentUser(request)
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Fetch full user data with settings
    const currentUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      include: {
        stagSettings: true
      }
    })

    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check if matchmaking is enabled
    if (!currentUser.stagSettings?.isMatchmakingEnabled) {
      return NextResponse.json({ error: "Matchmaking is not enabled. Please enable it in settings." }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const validation = getRequestsSchema.safeParse(Object.fromEntries(searchParams))
    
    if (!validation.success) {
      return NextResponse.json({ 
        error: "Invalid parameters", 
        details: validation.error.format() 
      }, { status: 400 })
    }

    const {
      location,
      latitude,
      longitude,
      maxDistance,
      minAge,
      maxAge,
      clubId,
      eventId,
      limit = "20",
      offset = "0"
    } = validation.data

    // Get user settings for filtering
    const settings = currentUser.stagSettings
    const userLat = latitude ? parseFloat(latitude) : null
    const userLng = longitude ? parseFloat(longitude) : null
    const maxDist = maxDistance ? parseInt(maxDistance) : settings?.maxDistance || 10
    const minAgeFilter = minAge ? parseInt(minAge) : settings?.minAge || 18
    const maxAgeFilter = maxAge ? parseInt(maxAge) : settings?.maxAge || 35

    // Determine opposite gender for filtering
    const oppositeGender = currentUser.gender === 'MALE' ? 'FEMALE' : 'MALE';

    // Build where clause
    const whereClause: any = {
      isActive: true,
      expiresAt: { gt: new Date() },
  // Exclude requests that the current user has already matched with (either
  // pending or matched). This ensures the current user won't see requests
  // they've already liked/matched with even if downstream logic or caching
  // would otherwise return them.
  matches: { none: { OR: [ { girlUserId: currentUser.id }, { boyUserId: currentUser.id } ] } },
      userId: { 
        notIn: [
          currentUser.id, // Exclude self
          ...(settings?.blockedUserIds || []) // Exclude blocked users
        ]
      },
      user: {
        gender: oppositeGender,
        photos: {
          some: {} // Only include users who have at least one photo
        }
      }
    }

    // Filter by location if specified
    if (location) {
      whereClause.location = {
        contains: location,
        mode: 'insensitive'
      }
    }

    // Filter by club if specified
    if (clubId) {
      whereClause.preferredClubId = clubId
    } else if (settings?.allowedClubIds && settings.allowedClubIds.length > 0) {
      whereClause.OR = [
        { preferredClubId: { in: settings.allowedClubIds } },
        { preferredClubId: null }
      ]
    }

    // Filter by event if specified
    if (eventId) {
      whereClause.preferredEventId = eventId
    }

    // Get requests with user info
    const requests = await prisma.stagRequest.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            dateOfBirth: true,
            location: true,
            latitude: true,
            longitude: true,
            bio: true,
            characteristics: true,
            prompts: true,
            preferences: {
              select: {
                preferredMusicGenres: true,
                preferredEventTypes: true
              }
            },
            photos: {
              select: {
                id: true,
                url: true,
                order: true
              },
              orderBy: {
                order: 'asc'
              }
            }
          }
        },
        preferredClub: {
          select: {
            id: true,
            name: true,
            location: true
          }
        },
        preferredEvent: {
          select: {
            id: true,
            title: true,
            eventDate: true,
            club: {
              select: {
                id: true,
                name: true,
                location: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset)
    })

    // Filter by age only (location is already handled in database query)
    const filteredRequests = requests.filter((req: any) => {
      // Age filter
      if (req.user.dateOfBirth) {
        const age = new Date().getFullYear() - new Date(req.user.dateOfBirth).getFullYear()
        if (age < minAgeFilter || age > maxAgeFilter) {
          return false
        }
      }

      return true
    })

    // Check which requests have already been matched by this user
    const existingMatches = await prisma.stagMatch.findMany({
      where: {
        OR: [
          { girlUserId: currentUser.id },
          { boyUserId: currentUser.id }
        ],
        requestId: { in: filteredRequests.map((r: any) => r.id) }
      },
      select: { requestId: true }
    })

    const matchedRequestIds = new Set(existingMatches.map((m: any) => m.requestId))

    // Filter out already matched requests for the current user (they shouldn't
    // see requests they've already matched with). We'll still attach metadata
    // so clients can decide how to render.
    const availableRequests = filteredRequests.filter((req: any) => !matchedRequestIds.has(req.id))

    // Compute matched counts for the filtered requests (number of MATCHED stagMatches per request)
    const matchedCounts: Record<string, number> = {}
    await Promise.all(filteredRequests.map(async (r: any) => {
      const c = await prisma.stagMatch.count({ where: { requestId: r.id, status: 'MATCHED' } })
      matchedCounts[r.id] = c
    }))

    // Calculate age for each request
    const requestsWithMetadata = availableRequests.map((req: any) => {
      const age = req.user.dateOfBirth 
        ? new Date().getFullYear() - new Date(req.user.dateOfBirth).getFullYear()
        : null

      // Calculate distance if both users have coordinates
      let distance = undefined
      if (
        currentUser.latitude && currentUser.longitude &&
        req.user.latitude && req.user.longitude
      ) {
        distance = calculateDistance(
          currentUser.latitude,
          currentUser.longitude,
          req.user.latitude,
          req.user.longitude
        )
      }

      return {
        ...req,
        userAge: age,
        distance,
        // Whether the current user has a MATCHED relationship with this request
        hasMatched: Boolean(matchedRequestIds.has(req.id)),
        // How many users have matched this request (useful for badges)
        matchedCount: matchedCounts[req.id] || 0,
      }
    })

    return NextResponse.json({ 
      success: true, 
      requests: requestsWithMetadata,
      total: availableRequests.length
    })
  } catch (error) {
    console.error("Error fetching stag requests:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
