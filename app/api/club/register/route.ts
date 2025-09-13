import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { type NextRequest, NextResponse } from "next/server"


export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, clubData } = body

    // Validate required fields
    if (!email || !password || !clubData) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!clubData.name || !clubData.location || !clubData.address || !clubData.phone) {
      return NextResponse.json({ error: "Missing required club fields: name, location, address, phone" }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 })
    }

    // Validate phone number format (E.164 format)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/
    if (!phoneRegex.test(clubData.phone)) {
      return NextResponse.json({ error: "Please provide a valid phone number with country code" }, { status: 400 })
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json({ error: "User with this email already exists" }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create user and club in a transaction
    const [user, club] = await prisma.$transaction([
      prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          fullName: clubData.name,
          name: clubData.name,
          phone: clubData.phone, // Store phone number with user
          isClubOwner: true,
        }
      }),
      prisma.club.create({
        data: {
          ...clubData,
          owner: {
            connect: {
              email: email
            }
          },
          verificationStatus: "PENDING",
        }
      })
    ])

    return NextResponse.json({
      success: true,
      user,
      club,
    })
  } catch (error) {
    console.error("Registration error:", error)
    if (error instanceof Error) {
      console.error("Error details:", error.message)
      console.error("Error stack:", error.stack)
    }
    return NextResponse.json({ 
      error: "Registration failed",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 })
  }
}
