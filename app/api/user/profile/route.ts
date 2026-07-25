import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { getCurrentUser } from "@/lib/auth-helper"

// Define validation schemas
const profileSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").max(100),
  phone: z.string().min(10, "Phone number must be at least 10 characters").optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  location: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  bio: z.preprocess((val) => val === "" ? undefined : val, z.string().max(500).optional()),
  interests: z.array(z.string()).optional(),
  characteristics: z.record(z.any()).optional(),
  prompts: z.record(z.any()).optional(),
  // New structured fields
  isStudent: z.boolean().optional(),
  educationCampus: z.string().optional(),
  educationGraduationYear: z.number().int().positive().optional(),
  workTitle: z.string().optional(),
  workCompany: z.string().optional(),
  // lifestyle enums: stored as strings 'NEVER' | 'OCCASIONALLY' | 'OFTEN'
  drinking: z.enum(['NEVER', 'OCCASIONALLY', 'OFTEN']).optional(),
  smoking: z.enum(['NEVER', 'OCCASIONALLY', 'OFTEN']).optional(),
  religion: z.string().optional(),
})

const preferencesSchema = z.object({
  preferredMusicGenres: z.array(z.string()).optional(),
  preferredEventTypes: z.array(z.string()).optional(),
  maxTicketPrice: z.number().min(0).optional(),
  preferredLocations: z.array(z.string()).optional(),
})

// GET /api/user/profile - Get current user's profile
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    
    if (!user) {
      return NextResponse.json(
        { error: "You must be logged in to view your profile" },
        { status: 401 }
      );
    }

    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        fullName: true,
        phone: true,
        dateOfBirth: true,
        gender: true,
        location: true,
        latitude: true,
        longitude: true,
        bio: true,
        interests: true,
        characteristics: true,
        // new top-level fields
        isStudent: true,
        educationCampus: true,
        educationGraduationYear: true,
        workTitle: true,
        workCompany: true,
        drinking: true,
        smoking: true,
        religion: true,
        prompts: true,
        onboardingCompleted: true,
        onboardingCompletedAt: true,
        emailVerified: true,
        photoVerified: true,
        photoVerificationStatus: true,
        photoVerificationPhotoUrl: true,
        photoVerificationSubmittedAt: true,
        photoVerificationReviewedAt: true,
        photos: {
          select: {
            id: true,
            url: true,
            order: true,
            userId: true,
          },
          orderBy: {
            order: 'asc'
          }
        },
        preferences: {
          select: {
            preferredMusicGenres: true,
            preferredEventTypes: true,
            maxTicketPrice: true,
            preferredLocations: true,
          },
        },
      },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Debug: log onboarding flag + photo count so client can diagnose routing issues
    try {
      console.log('GET /api/user/profile - onboardingCompleted=', profile.onboardingCompleted, 'photoCount=', (profile.photos || []).length)
    } catch (e) {
      // ignore
    }

    // Return data in format expected by mobile app
    return NextResponse.json({
      id: profile.id,
      name: profile.name,
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone,
      dateOfBirth: profile.dateOfBirth?.toISOString().split('T')[0],
      gender: profile.gender,
      location: profile.location,
      latitude: profile.latitude,
      longitude: profile.longitude,
      bio: profile.bio,
      interests: profile.interests,
      characteristics: profile.characteristics,
        // new fields
        educationCampus: profile.educationCampus,
        isStudent: profile.isStudent,
        educationGraduationYear: profile.educationGraduationYear,
        workTitle: profile.workTitle,
        workCompany: profile.workCompany,
        drinking: profile.drinking,
        smoking: profile.smoking,
        religion: profile.religion,
      prompts: profile.prompts,
      emailVerified: profile.emailVerified,
      photoVerified: profile.photoVerified || false,
      photoVerificationStatus: profile.photoVerificationStatus || null,
      photos: profile.photos || [],
      preferences: profile.preferences || {},
      onboardingCompleted: profile.onboardingCompleted || false,
      onboardingCompletedAt: profile.onboardingCompletedAt || null,
      // Keep the nested format for backward compatibility
      profile: {
        fullName: profile.fullName,
        phone: profile.phone,
        dateOfBirth: profile.dateOfBirth?.toISOString().split('T')[0],
        gender: profile.gender,
        location: profile.location,
        latitude: profile.latitude,
        longitude: profile.longitude,
        bio: profile.bio,
        interests: profile.interests,
        characteristics: profile.characteristics,
          // new fields in nested profile object
          isStudent: profile.isStudent,
          educationCampus: profile.educationCampus,
          educationGraduationYear: profile.educationGraduationYear,
          workTitle: profile.workTitle,
          workCompany: profile.workCompany,
          drinking: profile.drinking,
          smoking: profile.smoking,
          religion: profile.religion,
        prompts: profile.prompts,
      }
    });
  } catch (error) {
    console.error("Error fetching profile:", error);
    return NextResponse.json(
      { error: "An error occurred while fetching your profile. Please try again." },
      { status: 500 }
    );
  }
}

// PUT /api/user/profile - Update current user's profile
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "You must be logged in to update your profile" },
        { status: 401 }
      )
    }

    const body = await request.json()
    
    if (!body.profile || !body.preferences) {
      return NextResponse.json(
        { error: "Profile and preferences data are required" },
        { status: 400 }
      )
    }

    // Validate request data
    const profileData = profileSchema.safeParse(body.profile)
    const preferencesData = preferencesSchema.safeParse(body.preferences)

    if (!profileData.success) {
      return NextResponse.json(
        { error: "Invalid profile data", details: profileData.error.format() },
        { status: 400 }
      )
    }

    if (!preferencesData.success) {
      return NextResponse.json(
        { error: "Invalid preferences data", details: preferencesData.error.format() },
        { status: 400 }
      )
    }

    // Update user profile in a transaction
    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          name: profileData.data.fullName,
          fullName: profileData.data.fullName,
          phone: profileData.data.phone || null,
          dateOfBirth: profileData.data.dateOfBirth ? new Date(profileData.data.dateOfBirth) : null,
          gender: profileData.data.gender,
          location: profileData.data.location || null,
          latitude: profileData.data.latitude || null,
          longitude: profileData.data.longitude || null,
          bio: profileData.data.bio || null,
          interests: profileData.data.interests || [],
          characteristics: profileData.data.characteristics,
          prompts: profileData.data.prompts,
          // new top-level fields
          isStudent: profileData.data.isStudent ?? undefined,
          educationCampus: profileData.data.isStudent === false ? null : profileData.data.educationCampus ?? undefined,
          educationGraduationYear: profileData.data.isStudent === false ? null : profileData.data.educationGraduationYear ?? undefined,
          workTitle: profileData.data.workTitle ?? null,
          workCompany: profileData.data.workCompany ?? null,
          drinking: profileData.data.drinking ?? null,
          smoking: profileData.data.smoking ?? null,
          religion: profileData.data.religion ?? null,
        },
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          fullName: true,
          phone: true,
          dateOfBirth: true,
          gender: true,
          location: true,
          latitude: true,
          longitude: true,
          bio: true,
          interests: true,
          characteristics: true,
          prompts: true,
          // include new fields in response
          isStudent: true,
          educationCampus: true,
          educationGraduationYear: true,
          workTitle: true,
          workCompany: true,
          drinking: true,
          smoking: true,
          religion: true,
        },
      }),
      prisma.userPreference.upsert({
        where: { userId: user.id },
        update: preferencesData.data,
        create: {
          userId: user.id,
          ...preferencesData.data,
        },
      }),
    ])

    // If the user has provided the minimal required onboarding fields and
    // also has at least one uploaded photo, mark onboarding as completed.
    // Photos are uploaded separately; check count in photos table.
    try {
      const photoCount = await prisma.userPhoto.count({ where: { userId: user.id } })
      const hasRequiredFields = Boolean(profileData.data.fullName && profileData.data.dateOfBirth && profileData.data.gender)
      if (hasRequiredFields && photoCount >= 1) {
        // set onboarding flags and enable stag matchmaking in user's settings
        const [finalUser] = await prisma.$transaction([
          prisma.user.update({
            where: { id: user.id },
            data: {
              onboardingCompleted: true,
              onboardingCompletedAt: new Date(),
            },
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              fullName: true,
              phone: true,
              dateOfBirth: true,
              gender: true,
              location: true,
              latitude: true,
              longitude: true,
              bio: true,
              interests: true,
              characteristics: true,
              prompts: true,
              // include new fields in response
              isStudent: true,
              educationCampus: true,
              educationGraduationYear: true,
              workTitle: true,
              workCompany: true,
              drinking: true,
              smoking: true,
              religion: true,
              onboardingCompleted: true,
              onboardingCompletedAt: true,
            },
          }),
          prisma.stagUserSettings.upsert({
            where: { userId: user.id },
            update: { isMatchmakingEnabled: true },
            create: { userId: user.id, isMatchmakingEnabled: true },
          })
        ])

        return NextResponse.json({
          success: true,
          user: finalUser,
          message: "Profile updated successfully",
        })
      }
    } catch (flagErr) {
      console.error('Error while setting onboarding flags:', flagErr)
      // proceed to return updated user even if flagging failed
    }

    return NextResponse.json({
      success: true,
      user: updatedUser,
      message: "Profile updated successfully",
    })
  } catch (error) {
    console.error("Error updating profile:", error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.format() },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "An error occurred while updating your profile. Please try again." },
      { status: 500 }
    )
  }
}
