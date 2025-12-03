import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { generateOTP, generateOTPExpiry } from "@/lib/otp"
import { sendOtpEmail } from "@/lib/resend"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    let { fullName, email, phone, password } = await request.json()

    // Normalize phone by removing common separators but keep leading +
    if (typeof phone === 'string') {
      phone = phone.trim().replace(/[^\d+]/g, '')
    }

    if (!fullName || !email || !phone || !password) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 })
    }

    // Validate password strength
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters long" }, { status: 400 })
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: "Please provide a valid email address" }, { status: 400 })
    }

    // Basic phone number validation (after normalization)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/; // E.164 format
    if (!phoneRegex.test(phone)) {
      console.warn('Invalid phone format in send-otp:', phone)
      return NextResponse.json({ error: "Please provide a valid phone number with country code" }, { status: 400 })
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json({ error: "User with this email already exists" }, { status: 400 })
    }

    // Check if there's already a pending signup for this email
    const existingPendingSignup = await prisma.pendingSignup.findUnique({
      where: { email }
    })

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

    if (existingPendingSignup) {
      // Update existing pending signup with new OTP and details
      await prisma.pendingSignup.update({
        where: { email },
        data: {
          emailOtp: otp,
          emailOtpExpires: otpExpiry,
          fullName,
          phone
        }
      })
    } else {
      // Hash the password for temporary storage
      const hashedPassword = await bcrypt.hash(password, 12)
      
      // Create new pending signup record
      console.debug('Creating pending signup for:', { email, phone, fullName })
      await prisma.pendingSignup.create({
        data: {
          email,
          fullName,
          phone,
          password: hashedPassword,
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
