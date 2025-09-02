import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

// Validate the payment link URL
const paymentLinkSchema = z.string().url().startsWith('https://rzp.io/i/')

// Helper function to execute raw SQL queries
async function executeQuery(query: string, params: any[] = []) {
  try {
    // @ts-ignore - Using $queryRawUnsafe to bypass type checking
    const result = await prisma.$queryRawUnsafe(query, ...params)
    return result
  } catch (error) {
    console.error("Database query error:", error)
    throw error
  }
}

export async function GET(
  request: Request,
  { params }: { params: { clubId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    // Check if club exists and user has permission
    const clubCheck = await prisma.club.findFirst({
      where: { 
        id: params.clubId,
        ownerId: session.user.id 
      },
      select: { id: true }
    })

    if (!clubCheck) {
      return new NextResponse("Club not found or access denied", { status: 404 })
    }

    // Fetch payment settings using raw SQL
    const query = `
      SELECT 
        razorpay_payment_link, 
        is_payment_enabled 
      FROM "Club" 
      WHERE id = $1
    `
    
    const result = await executeQuery(query, [params.clubId])
    const paymentSettings = Array.isArray(result) ? result[0] : result

    return NextResponse.json({
      paymentLink: paymentSettings?.razorpay_payment_link || '',
      isPaymentEnabled: paymentSettings?.is_payment_enabled || false
    })
  } catch (error) {
    console.error("Error fetching payment settings:", error)
    return new NextResponse("Internal error", { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { clubId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { paymentLink: razorpay_payment_link, isPaymentEnabled: is_payment_enabled } = await request.json()
    
    // Validate payment link format if provided
    if (razorpay_payment_link && razorpay_payment_link !== '') {
      try {
        paymentLinkSchema.parse(razorpay_payment_link)
      } catch (error) {
        return new NextResponse("Invalid payment link format. Must be a valid Razorpay payment link (starts with https://rzp.io/i/)", { 
          status: 400 
        })
      }
    }

    // Verify the user is the owner of the club
    const club = await prisma.club.findUnique({
      where: { 
        id: params.clubId,
        ownerId: session.user.id 
      },
      select: { id: true }
    })

    if (!club) {
      return new NextResponse("Club not found or you don't have permission", { status: 404 })
    }

    // Update the club with the new payment settings using raw SQL
    const query = `
      UPDATE "Club" 
      SET 
        razorpay_payment_link = $1,
        is_payment_enabled = $2,
        "updatedAt" = NOW()
      WHERE id = $3
      RETURNING razorpay_payment_link, is_payment_enabled
    `
    
    const result = await executeQuery(query, [
      razorpay_payment_link || null,
      is_payment_enabled ?? false,
      params.clubId
    ])
    
    const updatedClub = Array.isArray(result) ? result[0] : result

    return NextResponse.json({
      success: true,
      data: {
        paymentLink: updatedClub.razorpay_payment_link || '',
        isPaymentEnabled: updatedClub.is_payment_enabled || false
      }
    })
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
