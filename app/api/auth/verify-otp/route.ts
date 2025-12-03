import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { verifyOTP } from "@/lib/otp"
import { createWelcomeNotification } from "@/lib/notifications"
import { sendWelcomeEmail } from "@/lib/resend"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    const { email, otp } = await request.json()

    if (!email || !otp) {
      return NextResponse.json({ error: "Email and OTP are required" }, { status: 400 })
    }

    // Find pending signup with the provided email
    const pendingSignup = await prisma.pendingSignup.findUnique({
      where: { email }
    })

    if (!pendingSignup) {
      return NextResponse.json({ error: "No pending signup found for this email" }, { status: 404 })
    }

    // Verify OTP
    if (!pendingSignup.emailOtp || !pendingSignup.emailOtpExpires) {
      return NextResponse.json({ error: "No OTP found for this email" }, { status: 400 })
    }

    const isOtpValid = verifyOTP(otp, pendingSignup.emailOtp, pendingSignup.emailOtpExpires)
    
    if (!isOtpValid) {
      return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 })
    }

    // Password validation is already done in send-otp endpoint

    // Create the actual user account after successful OTP verification
    // Normalize phone before persisting to users table (ensure consistent storage)
    const normalizedPhone = typeof pendingSignup.phone === 'string' ? pendingSignup.phone.trim().replace(/[^\d+]/g, '') : pendingSignup.phone
    console.debug('verify-otp creating user with phone:', normalizedPhone)
    const newUser = await prisma.user.create({
      data: {
        email: pendingSignup.email,
        fullName: pendingSignup.fullName,
        name: pendingSignup.fullName,
        phone: normalizedPhone as any,
        password: pendingSignup.password, // Already hashed
        emailVerified: true
      }
    })

    // Create welcome notification and send welcome email (best-effort)
    try {
      await createWelcomeNotification(newUser.id, newUser.fullName || 'User')
    } catch (notificationError) {
      console.error("Failed to create welcome notification:", notificationError)
    }

    try {
      await sendWelcomeEmail(newUser.email, newUser.fullName || undefined)
    } catch (emailErr) {
      console.error('Failed to send welcome email (non-fatal):', emailErr)
    }

    // Delete the pending signup record after successful verification
    await prisma.pendingSignup.delete({
      where: { email }
    })

    return NextResponse.json({
      success: true,
      message: "Email verified successfully. Account created!",
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.fullName,
        emailVerified: newUser.emailVerified
      }
    })
  } catch (error) {
    console.error("Verify OTP error:", error)
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 })
  }
}
