import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

export async function PUT(
  request: Request,
  { params }: { params: { clubId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const clubId = params.clubId
    const { razorpayKeyId, razorpayKeySecret, razorpayWebhookSecret, isPaymentEnabled } = await request.json()

    // Verify the user is the owner of the club
    const club = await prisma.club.findUnique({
      where: { id: clubId, ownerId: session.user.id },
      select: { id: true }
    })

    if (!club) {
      return new NextResponse("Club not found or you don't have permission", { status: 404 })
    }

    // Get existing club data
    const existingClub = await prisma.club.findUnique({
      where: { id: clubId },
    })

    if (!existingClub) {
      return new NextResponse("Club not found", { status: 404 })
    }

    // Prepare update data using raw SQL-style field names
    // Build the SQL query dynamically based on provided fields
    const updates: string[] = []
    const params: any[] = []
    let paramIndex = 1
    
    // Add fields to update if they're provided
    if (razorpayKeyId) {
      updates.push(`"razorpay_key_id" = $${paramIndex}`)
      params.push(razorpayKeyId)
      paramIndex++
    }
    
    if (razorpayKeySecret && razorpayKeySecret !== '********') {
      updates.push(`"razorpay_key_secret" = $${paramIndex}`)
      params.push(razorpayKeySecret)
      paramIndex++
    }
    
    if (razorpayWebhookSecret && razorpayWebhookSecret !== '********') {
      updates.push(`"razorpay_webhook_secret" = $${paramIndex}`)
      params.push(razorpayWebhookSecret)
      paramIndex++
    }
    
    updates.push(`"is_payment_enabled" = $${paramIndex}`)
    params.push(Boolean(isPaymentEnabled))
    
    // Add the WHERE clause with clubId
    const whereClause = ` WHERE "id" = $${paramIndex + 1}`
    params.push(clubId)
    
    // Update the club using raw SQL to bypass TypeScript type checking
    const query = `
      UPDATE "Club" 
      SET ${updates.join(', ')}${whereClause}
      RETURNING "id", "razorpay_key_id" as "razorpayKeyId", "is_payment_enabled" as "isPaymentEnabled"
    `
    
    const result = await prisma.$queryRawUnsafe(query, ...params)
    const updatedClub = Array.isArray(result) ? result[0] : result

    return NextResponse.json(updatedClub)
  } catch (error) {
    console.error("Error updating payment integration:", error)
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred"
    return new NextResponse(
      JSON.stringify({
        error: "Failed to update payment integration",
        details: errorMessage
      }), 
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
