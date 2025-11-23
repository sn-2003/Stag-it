/**
 * Face Verification Service
 * Compares verification photo with user's profile photos using AWS Rekognition
 * Falls back to alternative methods if AWS is not configured
 */

interface VerificationResult {
  verified: boolean
  confidence: number
  reason?: string
  details?: {
    facesDetected: number
    profilePhotosMatched: number
    similarityScore?: number
  }
}

/**
 * Verify that the verification photo matches the user's profile photos
 * @param verificationPhotoUrl - URL of the verification photo
 * @param profilePhotoUrls - Array of URLs of user's profile photos
 * @returns Verification result with confidence score
 */
export async function verifyPhotoWithProfilePhotos(
  verificationPhotoUrl: string,
  profilePhotoUrls: string[]
): Promise<VerificationResult> {
  // If no profile photos, cannot verify
  if (!profilePhotoUrls || profilePhotoUrls.length === 0) {
    return {
      verified: false,
      confidence: 0,
      reason: "No profile photos available for comparison",
      details: {
        facesDetected: 0,
        profilePhotosMatched: 0,
      }
    }
  }

  // Try AWS Rekognition first (most reliable)
  if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
    try {
      return await verifyWithAWSRekognition(verificationPhotoUrl, profilePhotoUrls)
    } catch (error) {
      console.error('AWS Rekognition verification failed:', error)
      // Fall through to alternative method
    }
  }

  // Fallback: Use a simpler heuristic-based approach
  // In production, you might want to use a different service or library
  return await verifyWithHeuristic(verificationPhotoUrl, profilePhotoUrls)
}

/**
 * Verify using AWS Rekognition (most accurate)
 */
async function verifyWithAWSRekognition(
  verificationPhotoUrl: string,
  profilePhotoUrls: string[]
): Promise<VerificationResult> {
  // Dynamically import AWS SDK (optional dependency)
  let AWS
  try {
    AWS = require('aws-sdk')
  } catch (error) {
    throw new Error('AWS SDK not installed. Run: npm install aws-sdk')
  }
  
  const rekognition = new AWS.Rekognition({
    region: process.env.AWS_REGION || 'us-east-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  })

  // Download images and convert to buffers
  const verificationBuffer = await downloadImageAsBuffer(verificationPhotoUrl)
  
  // Detect faces in verification photo
  const detectFacesResult = await rekognition.detectFaces({
    Image: { Bytes: verificationBuffer },
    Attributes: ['ALL']
  }).promise()

  if (!detectFacesResult.FaceDetails || detectFacesResult.FaceDetails.length === 0) {
    return {
      verified: false,
      confidence: 0,
      reason: "No face detected in verification photo",
      details: {
        facesDetected: 0,
        profilePhotosMatched: 0,
      }
    }
  }

  if (detectFacesResult.FaceDetails.length > 1) {
    return {
      verified: false,
      confidence: 0,
      reason: "Multiple faces detected in verification photo. Please use a photo with only your face.",
      details: {
        facesDetected: detectFacesResult.FaceDetails.length,
        profilePhotosMatched: 0,
      }
    }
  }

  // Compare with each profile photo
  let maxSimilarity = 0
  let matchedPhotos = 0
  const minSimilarityThreshold = 85 // AWS Rekognition returns 0-100

  for (const profilePhotoUrl of profilePhotoUrls) {
    try {
      const profileBuffer = await downloadImageAsBuffer(profilePhotoUrl)
      
      const compareResult = await rekognition.compareFaces({
        SourceImage: { Bytes: verificationBuffer },
        TargetImage: { Bytes: profileBuffer },
        SimilarityThreshold: minSimilarityThreshold,
      }).promise()

      if (compareResult.FaceMatches && compareResult.FaceMatches.length > 0) {
        const similarity = compareResult.FaceMatches[0].Similarity || 0
        maxSimilarity = Math.max(maxSimilarity, similarity)
        if (similarity >= minSimilarityThreshold) {
          matchedPhotos++
        }
      }
    } catch (error) {
      console.error(`Error comparing with profile photo ${profilePhotoUrl}:`, error)
      // Continue with other photos
    }
  }

  // Require at least one match with high confidence
  const verified = maxSimilarity >= minSimilarityThreshold && matchedPhotos > 0

  return {
    verified,
    confidence: maxSimilarity,
    reason: verified 
      ? `Face matches ${matchedPhotos} profile photo(s) with ${maxSimilarity.toFixed(1)}% similarity`
      : `Face similarity (${maxSimilarity.toFixed(1)}%) below threshold (${minSimilarityThreshold}%)`,
    details: {
      facesDetected: 1,
      profilePhotosMatched: matchedPhotos,
      similarityScore: maxSimilarity,
    }
  }
}

/**
 * Fallback heuristic verification (basic checks)
 * This is a simplified version - in production, use a proper face recognition library
 */
async function verifyWithHeuristic(
  verificationPhotoUrl: string,
  profilePhotoUrls: string[]
): Promise<VerificationResult> {
  // Basic validation: ensure photo exists and is accessible
  try {
    const response = await fetch(verificationPhotoUrl, { method: 'HEAD' })
    if (!response.ok) {
      return {
        verified: false,
        confidence: 0,
        reason: "Verification photo is not accessible",
        details: {
          facesDetected: 0,
          profilePhotosMatched: 0,
        }
      }
    }
  } catch (error) {
    return {
      verified: false,
      confidence: 0,
      reason: "Could not access verification photo",
      details: {
        facesDetected: 0,
        profilePhotosMatched: 0,
      }
    }
  }

  // For heuristic approach, we'll do basic checks:
  // 1. Photo exists and is valid
  // 2. User has profile photos (already checked)
  // 3. In a real implementation, you'd use a face recognition library here
  
  // For now, we'll use a more lenient approach that requires manual review
  // or integrate with a free service like Face++ API, or use a library
  
  // Option: Use face-api.js server-side or another library
  // For now, return pending status requiring manual review
  return {
    verified: false,
    confidence: 50, // Medium confidence - requires review
    reason: "Automated verification not fully configured. Please use AWS Rekognition or another face recognition service for automatic verification.",
    details: {
      facesDetected: 1, // Assume face is present
      profilePhotosMatched: 0,
    }
  }
}

/**
 * Download image from URL and convert to buffer
 */
async function downloadImageAsBuffer(imageUrl: string): Promise<Buffer> {
  const response = await fetch(imageUrl)
  if (!response.ok) {
    throw new Error(`Failed to download image: ${response.statusText}`)
  }
  const arrayBuffer = await response.arrayBuffer()
  return Buffer.from(arrayBuffer)
}

/**
 * Check if verification photo meets basic quality requirements
 */
export async function validateVerificationPhoto(photoUrl: string): Promise<{
  valid: boolean
  issues: string[]
}> {
  const issues: string[] = []

  try {
    // Check if image is accessible
    const response = await fetch(photoUrl, { method: 'HEAD' })
    if (!response.ok) {
      issues.push("Photo is not accessible")
      return { valid: false, issues }
    }

    // Additional checks can be added here:
    // - Image dimensions (minimum size)
    // - File size limits
    // - Format validation
    // - Face detection (basic)

    return { valid: issues.length === 0, issues }
  } catch (error) {
    issues.push("Could not validate photo")
    return { valid: false, issues }
  }
}

