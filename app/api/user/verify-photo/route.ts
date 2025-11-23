import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth-helper"
import { prisma } from "@/lib/prisma"
import { createClient } from "@supabase/supabase-js"
import { verifyPhotoWithProfilePhotos, validateVerificationPhoto } from "@/lib/face-verification"

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)

    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const data = await request.formData()
    const fileEntry = data.get("file")

    if (!fileEntry) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Check if user already has an approved verification
    const existingUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { photoVerified: true, photoVerificationStatus: true }
    })

    if (existingUser?.photoVerified && existingUser?.photoVerificationStatus === 'APPROVED') {
      return NextResponse.json({ 
        error: "You are already verified",
        alreadyVerified: true 
      }, { status: 400 })
    }

    // Handle file upload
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

    const fileName = `verification-${user.id}-${Date.now()}.${fileExt}`
    const filePath = `verification-photos/${fileName}`

    const { error: uploadError, data: uploadData } = await supabase.storage
      .from('user-avatars')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (uploadError) {
      console.error('Supabase upload error:', uploadError)
      return NextResponse.json(
        { error: "Failed to upload verification photo" },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('user-avatars')
      .getPublicUrl(filePath)

    const photoUrl = urlData.publicUrl

    // Validate the verification photo
    const validation = await validateVerificationPhoto(photoUrl)
    if (!validation.valid) {
      return NextResponse.json({
        error: "Verification photo validation failed",
        details: validation.issues
      }, { status: 400 })
    }

    // Get user's profile photos for comparison
    const profilePhotos = await prisma.userPhoto.findMany({
      where: { userId: user.id },
      orderBy: { order: 'asc' },
      take: 5 // Use up to 5 profile photos for comparison
    })

    if (profilePhotos.length === 0) {
      return NextResponse.json({
        error: "No profile photos found",
        message: "Please upload at least one profile photo before verifying. We need profile photos to compare your verification selfie with."
      }, { status: 400 })
    }

    const profilePhotoUrls = profilePhotos.map(p => p.url)

    // Perform face verification
    let verificationResult
    try {
      verificationResult = await verifyPhotoWithProfilePhotos(photoUrl, profilePhotoUrls)
    } catch (error: any) {
      console.error('Face verification error:', error)
      // If verification service fails, mark as pending for manual review
      verificationResult = {
        verified: false,
        confidence: 50,
        reason: "Automated verification temporarily unavailable. Your photo will be reviewed manually.",
        details: {
          facesDetected: 1,
          profilePhotosMatched: 0,
        }
      }
    }

    const now = new Date()
    let status: 'APPROVED' | 'REJECTED' | 'PENDING' = 'PENDING'
    let verified = false
    let message = ""

    // Determine status based on verification result
    if (verificationResult.verified && verificationResult.confidence >= 85) {
      // High confidence match - auto approve
      status = 'APPROVED'
      verified = true
      message = `Verification successful! Your photo matches your profile with ${verificationResult.confidence.toFixed(1)}% confidence.`
    } else if (verificationResult.confidence >= 70 && verificationResult.confidence < 85) {
      // Medium confidence - requires manual review
      status = 'PENDING'
      verified = false
      message = "Verification photo submitted. We're reviewing it to ensure it matches your profile photos. You'll be notified once reviewed."
    } else {
      // Low confidence or no match - reject
      status = 'REJECTED'
      verified = false
      message = verificationResult.reason || "Verification failed. The photo doesn't match your profile photos. Please try again with a clear selfie."
    }

    // Update user with verification photo and status
    await prisma.user.update({
      where: { id: user.id },
      data: {
        photoVerificationPhotoUrl: photoUrl,
        photoVerificationStatus: status,
        photoVerified: verified,
        photoVerificationSubmittedAt: now,
        photoVerificationReviewedAt: verified ? now : null,
      }
    })

    return NextResponse.json({
      success: verified || status === 'PENDING',
      message,
      photoUrl,
      status,
      verified,
      confidence: verificationResult.confidence,
      details: verificationResult.details,
      reason: verificationResult.reason
    })

  } catch (error: any) {
    console.error("Error submitting verification photo:", error)
    return NextResponse.json(
      { error: error.message || "Failed to submit verification photo" },
      { status: 500 }
    )
  }
}

// GET endpoint to check verification status
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)

    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        photoVerified: true,
        photoVerificationStatus: true,
        photoVerificationPhotoUrl: true,
        photoVerificationSubmittedAt: true,
        photoVerificationReviewedAt: true,
      }
    })

    if (!userData) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({
      verified: userData.photoVerified || false,
      status: userData.photoVerificationStatus || null,
      photoUrl: userData.photoVerificationPhotoUrl || null,
      submittedAt: userData.photoVerificationSubmittedAt || null,
      reviewedAt: userData.photoVerificationReviewedAt || null,
    })

  } catch (error: any) {
    console.error("Error fetching verification status:", error)
    return NextResponse.json(
      { error: error.message || "Failed to fetch verification status" },
      { status: 500 }
    )
  }
}

