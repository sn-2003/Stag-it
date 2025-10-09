import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { deleteFile, STORAGE_BUCKETS } from "@/lib/supabase"

const ALLOWED_BUCKETS = [
  STORAGE_BUCKETS.CLUB_LOGOS,
  // Add other allowed buckets here
] as const

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { bucket, path } = await request.json()

    if (!bucket || !path) {
      return NextResponse.json(
        { error: "Bucket and path are required" },
        { status: 400 }
      )
    }

    // Validate bucket is allowed
    if (!ALLOWED_BUCKETS.includes(bucket as any)) {
      return NextResponse.json(
        { error: "Invalid bucket" },
        { status: 400 }
      )
    }

    // Additional validation - ensure the path belongs to the user
    // This is a basic check, you might want to enhance it
    if (!path.includes(session.user.id)) {
      return NextResponse.json(
        { error: "Unauthorized to delete this file" },
        { status: 403 }
      )
    }

    // Delete the file
    await deleteFile(bucket, path)

    return NextResponse.json({ success: true })

  } catch (error: any) {
    console.error("Error deleting file:", error)
    return NextResponse.json(
      { error: error.message || "Failed to delete file" },
      { status: 500 }
    )
  }
}
