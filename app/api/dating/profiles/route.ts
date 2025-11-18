import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"
import { calculateDistance } from "@/lib/utils"
import { z } from "zod"
import { prisma as _p } from "@/lib/prisma"

const getProfilesSchema = z.object({
  minAge: z.string().optional(),
  maxAge: z.string().optional(),
  maxDistance: z.string().optional(),
  location: z.string().optional(),
  limit: z.string().optional(),
  offset: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const authUser = await getCurrentUser(request)
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: {
        id: true,
        gender: true,
        dateOfBirth: true,
        latitude: true,
        longitude: true,
        location: true,
        photos: true,
      }
    })

    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // User must have at least one photo to use dating
    if (!currentUser.photos || currentUser.photos.length === 0) {
      return NextResponse.json({ 
        error: "Please add at least one photo to your profile to use dating features" 
      }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const validation = getProfilesSchema.safeParse(Object.fromEntries(searchParams))
    
    if (!validation.success) {
      return NextResponse.json({ 
        error: "Invalid parameters", 
        details: validation.error.format() 
      }, { status: 400 })
    }

    const {
      location,
      maxDistance,
      minAge,
      maxAge,
      limit = "20",
      offset = "0"
    } = validation.data

    const maxDist = maxDistance ? parseInt(maxDistance) : 50 // Default 50km
    const minAgeFilter = minAge ? parseInt(minAge) : 18
    const maxAgeFilter = maxAge ? parseInt(maxAge) : 99

    // Determine preferences - for now, we'll show opposite gender (can be enhanced with preferences)
    const oppositeGender = currentUser.gender === 'MALE' ? 'FEMALE' : 
                          currentUser.gender === 'FEMALE' ? 'MALE' : null

    // Get users that the current user has already liked or passed
    const existingLikes = await prisma.datingLike.findMany({
      where: {
        userId: currentUser.id,
      },
      select: {
        likedUserId: true,
      }
    })

    const likedUserIds = new Set(existingLikes.map(like => like.likedUserId))

    // Get users that have blocked the current user or vice versa
    let blockedUserIds = new Set<string>()
    try {
      const blockedUsers = await prisma.datingBlock.findMany({
        where: {
          OR: [
            { blockerId: currentUser.id },
            { blockedId: currentUser.id }
          ]
        },
        select: {
          blockerId: true,
          blockedId: true,
        }
      })

      blockedUserIds = new Set(
        blockedUsers.flatMap(b => {
          const ids: string[] = []
          if (b.blockerId !== currentUser.id) ids.push(b.blockerId)
          if (b.blockedId !== currentUser.id) ids.push(b.blockedId)
          return ids
        })
      )
    } catch (error) {
      // If dating blocks table doesn't exist yet, continue without filtering
      console.warn("Error fetching blocked users:", error)
    }

    // Build where clause
    const whereClause: any = {
      id: { 
        notIn: [
          currentUser.id, // Exclude self
          ...Array.from(likedUserIds), // Exclude already liked/passed
          ...Array.from(blockedUserIds), // Exclude blocked users
        ]
      },
      photos: {
        some: {} // Only include users who have at least one photo
      },
      emailVerified: true, // Only show verified users
    }

    // Filter by gender preference
    if (oppositeGender) {
      whereClause.gender = oppositeGender
    }

    // Filter by location if specified
    if (location) {
      whereClause.location = {
        contains: location,
        mode: 'insensitive'
      }
    }

    // Get profiles
    const profiles = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        image: true,
        dateOfBirth: true,
        location: true,
        latitude: true,
        longitude: true,
        // New profile fields: education/work/lifestyle
        educationCampus: true,
        educationGraduationYear: true,
        workTitle: true,
        workCompany: true,
        drinking: true,
        smoking: true,
        religion: true,
        bio: true,
        characteristics: true,
        prompts: true,
        interests: true,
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
      },
      take: parseInt(limit),
      skip: parseInt(offset)
    })

    // Filter by age and calculate distance
    const profilesWithMetadata = profiles
      .map((profile: any) => {
        // Calculate age from dateOfBirth
        const age = profile.dateOfBirth 
          ? new Date().getFullYear() - new Date(profile.dateOfBirth).getFullYear()
          : undefined

        // Age filter
        if (age !== undefined && (age < minAgeFilter || age > maxAgeFilter)) {
          return null
        }

        // Calculate distance if both users have coordinates
        let distance = undefined
        if (
          currentUser.latitude && currentUser.longitude &&
          profile.latitude && profile.longitude
        ) {
          distance = calculateDistance(
            currentUser.latitude,
            currentUser.longitude,
            profile.latitude,
            profile.longitude
          )

          // Distance filter
          if (distance > maxDist) {
            return null
          }
        }

        return {
          ...profile,
          age,
          distance,
        }
      })
      .filter((p: any) => p !== null) // Remove filtered out profiles

    // Boosting: Put STAG_PRO users first
    try {
      const targetIds = profilesWithMetadata.map((p: any) => p.id)
      if (targetIds.length > 0) {
        const activeProSubs = await prisma.subscription.findMany({
          where: {
            userId: { in: targetIds },
            plan: 'STAG_PRO',
            status: 'ACTIVE',
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
          },
          select: { userId: true }
        })
        const boosted = new Set(activeProSubs.map((s: any) => s.userId))
        profilesWithMetadata.sort((a: any, b: any) => {
          const aBoost = boosted.has(a.id) ? 1 : 0
          const bBoost = boosted.has(b.id) ? 1 : 0
          return bBoost - aBoost
        })
      }
    } catch (e) {
      console.warn("Boosting sort failed:", e)
    }

    return NextResponse.json({ 
      success: true, 
      profiles: profilesWithMetadata,
      total: profilesWithMetadata.length
    })
  } catch (error) {
    console.error("Error fetching dating profiles:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

