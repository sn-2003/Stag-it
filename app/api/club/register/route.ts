import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { type NextRequest, NextResponse } from "next/server"


export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, clubData } = body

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
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          fullName: clubData.name,
          name: clubData.name,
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
