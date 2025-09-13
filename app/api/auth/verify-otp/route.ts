import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { verifyOTP } from "@/lib/otp"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    const { email, otp, password } = await request.json()

    if (!email || !otp || !password) {
      return NextResponse.json({ error: "Email, OTP, and password are required" }, { status: 400 })
    }

    // Find user with the provided email
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check if user is already verified
    if (user.emailVerified) {
      return NextResponse.json({ error: "Email already verified" }, { status: 400 })
    }

    // Verify OTP
    if (!user.emailOtp || !user.emailOtpExpires) {
      return NextResponse.json({ error: "No OTP found for this user" }, { status: 400 })
    }

    const isOtpValid = verifyOTP(otp, user.emailOtp, user.emailOtpExpires)
    
    if (!isOtpValid) {
      return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 })
    }

    // Validate password strength
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters long" }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Update user with password and mark as verified
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        emailVerified: true,
        emailOtp: null, // Clear OTP after successful verification
        emailOtpExpires: null // Clear OTP expiry
      }
    })

    return NextResponse.json({
      success: true,
      message: "Email verified successfully. Account created!",
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        fullName: updatedUser.fullName,
        emailVerified: updatedUser.emailVerified
      }
    })
  } catch (error) {
    console.error("Verify OTP error:", error)
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 })
  }
}
