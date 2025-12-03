import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    let { fullName, email, password, phone } = await request.json()

    // Normalize phone input
    if (typeof phone === 'string') phone = phone.trim().replace(/[^\d+]/g, '')

    if (!fullName || !email || !password || !phone) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 })
    }

    // Basic phone number validation
    const phoneRegex = /^\+?[1-9]\d{1,14}$/; // E.164 format
    if (!phoneRegex.test(phone)) {
      console.warn('Invalid phone format in signup:', phone)
      return NextResponse.json({ error: "Please provide a valid phone number with country code" }, { status: 400 })
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json({ error: "User with this email already exists" }, { status: 400 })
    }

    // Check if phone number already exists
    const existingPhone = await prisma.user.findFirst({
      where: { phone }
    })

    if (existingPhone) {
      return NextResponse.json({ error: "User with this phone number already exists" }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create user (persist normalized phone)
    console.debug('Creating user via signup route with phone:', phone)
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        fullName,
        name: fullName,
        phone,
      }
    })

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
      },
    })
  } catch (error) {
    console.error("Sign up error:", error)
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 })
  }
}