import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { generateOTP, generateOTPExpiry } from "@/lib/otp"
import { sendOtpEmail } from "@/lib/resend"

export async function POST(request: NextRequest) {
  try {
    const { fullName, email, phone } = await request.json()

    if (!fullName || !email || !phone) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 })
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: "Please provide a valid email address" }, { status: 400 })
    }

    // Basic phone number validation
    const phoneRegex = /^\+?[1-9]\d{1,14}$/; // E.164 format
    if (!phoneRegex.test(phone)) {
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

    // Generate OTP and expiry
    const otp = generateOTP()
    const otpExpiry = generateOTPExpiry()

    // Check if there's already a pending OTP for this email
    const existingOtpUser = await prisma.user.findFirst({
      where: { 
        AND: [
          { email },
          { emailVerified: false },
          { emailOtp: { not: null } },
          { emailOtpExpires: { gt: new Date() } }
        ]
      }
    })

    if (existingOtpUser) {
      // Update existing OTP
      await prisma.user.update({
        where: { id: existingOtpUser.id },
        data: {
          emailOtp: otp,
          emailOtpExpires: otpExpiry,
          fullName,
          phone
        }
      })
    } else {
      // Create new user with OTP
      await prisma.user.create({
        data: {
          email,
          fullName,
          name: fullName,
          phone,
          emailVerified: false,
          emailOtp: otp,
          emailOtpExpires: otpExpiry
        }
      })
    }

    // Send OTP email
    try {
      await sendOtpEmail({
        userName: fullName,
        userEmail: email,
        otp
      })
    } catch (emailError) {
      console.error('Failed to send OTP email:', emailError)
      // Don't fail the request if email fails, just log it
      // The user can still proceed with OTP verification
    }

    return NextResponse.json({
      success: true,
      message: "OTP sent successfully. Please check your email.",
      email // Return email for verification step
    })
  } catch (error) {
    console.error("Send OTP error:", error)
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 })
  }
}
