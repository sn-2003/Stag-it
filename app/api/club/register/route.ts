import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { type NextRequest, NextResponse } from "next/server"


export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, clubData } = body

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
    const result = await prisma.$transaction(async (tx: typeof prisma) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          fullName: clubData.name,
          name: clubData.name,
          phone: clubData.phone, // Store phone number with user
          isClubOwner: true,
        }
      })

      const club = await tx.club.create({
        data: {
          ...clubData,
          ownerId: user.id,
          verificationStatus: "PENDING",
        }
      })

      return { user, club }
    })

    return NextResponse.json({
      success: true,
      user: result.user,
      club: result.club,
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json({ error: "Registration failed" }, { status: 500 })
  }
}
