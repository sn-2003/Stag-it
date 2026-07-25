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
  collegeOnly: z.string().optional(),
  collegeName: z.string().optional(),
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
        isStudent: true,
        educationCampus: true,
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
      collegeOnly,
      collegeName,
      maxDistance,
      minAge,
      maxAge,
      limit = "20",
      offset = "0"
    } = validation.data

    const maxDist = maxDistance ? parseInt(maxDistance) : 50 // Default 50km
    const minAgeFilter = minAge ? parseInt(minAge) : 18
    const maxAgeFilter = maxAge ? parseInt(maxAge) : 99
    const userCollegeName = currentUser.educationCampus?.trim()
    const collegeOnlyEnabled = collegeOnly === "true" && Boolean(currentUser.isStudent && userCollegeName)

    // Determine preferences - for now, we'll show opposite gender (can be enhanced with preferences)
    const oppositeGender = currentUser.gender === 'MALE' ? 'FEMALE' : 
                          currentUser.gender === 'FEMALE' ? 'MALE' : null

    // Build blocked users set (users who have blocked the current user or vice versa)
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
        blockedUsers.flatMap((b: any) => {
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

    // Build where clause using relation-based exclusion for processed users.
    // This ensures the DB excludes any user that the current user has
    // previously liked or passed (there exists a DatingLike with
    // userId = currentUser.id and likedUserId = candidate.id).
    const whereClause: any = {
      NOT: [
        { id: currentUser.id },
        { datingLikedBy: { some: { userId: currentUser.id } } },
      ],
      photos: {
        some: {} // Only include users who have at least one photo
      },
      photoVerified: true, // Only show photo-verified users
    }

    // If there are blocked IDs, add them as an exclusion clause too
    if (blockedUserIds.size > 0) {
      whereClause.NOT.push({ id: { in: Array.from(blockedUserIds) } })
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

    if (collegeOnlyEnabled) {
      whereClause.isStudent = true
      whereClause.educationCampus = {
        equals: userCollegeName,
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
        isStudent: true,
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

