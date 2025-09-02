import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import crypto from 'crypto';

// Debug log environment variables
console.log('RESEND_API_KEY exists:', !!process.env.RESEND_API_KEY);
console.log('NEXT_PUBLIC_APP_URL:', process.env.NEXT_PUBLIC_APP_URL);

// Only import and initialize Resend if API key is available
let Resend: any;
let resend: any;

if (process.env.RESEND_API_KEY) {
  try {
    Resend = (await import('resend')).Resend;
    resend = new Resend(process.env.RESEND_API_KEY);
    console.log('Resend initialized successfully');
  } catch (error) {
    console.error('Failed to initialize Resend:', error);
  }
} else {
  console.warn('RESEND_API_KEY is not set in environment variables');
}

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    // 1. Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Don't reveal if user exists or not
      return NextResponse.json(
        { message: 'If an account with that email exists, you will receive a password reset link.' },
        { status: 200 }
      );
    }

    // 2. Generate reset token and expiry (1 hour from now)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now

    // 3. Save token and expiry to user
    await prisma.user.update({
      where: { email },
      data: {
        resetPasswordToken: resetToken,
        resetPasswordExpires: resetTokenExpiry,
      },
    });

    // 4. Send email with reset link if Resend is configured
    if (resend) {
      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/reset-password?token=${resetToken}`;
      
      console.log('Attempting to send password reset email to:', email);
      console.log('Reset URL:', resetUrl);
      
      try {
        const response = await resend.emails.send({
          from: 'Stag-it <noreply@yourdomain.com>', // Update with your verified domain in Resend
          to: email,
          subject: 'Password Reset Request',
          html: `
            <p>You requested a password reset. Click the link below to set a new password:</p>
            <a href="${resetUrl}">Reset Password</a>
            <p>This link will expire in 1 hour.</p>
            <p>If you didn't request this, please ignore this email.</p>
          `,
        });
        
        console.log('Email send response:', JSON.stringify(response, null, 2));
        
        if (response.error) {
          console.error('Resend API error:', response.error);
        } else {
          console.log('Password reset email sent successfully');
        }
      } catch (emailError) {
        console.error('Failed to send password reset email:', emailError);
      }
    } else {
      const errorMessage = 'Resend API key not configured or failed to initialize';
      console.error(errorMessage);
      console.warn('Password reset URL:', resetUrl);
      
      // In development, you might want to log the reset token
      if (process.env.NODE_ENV === 'development') {
        console.warn('Development: Reset token:', resetToken);
      }
    }

    return NextResponse.json(
      { message: 'If an account with that email exists, you will receive a password reset link.' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: 'An error occurred while processing your request.' },
      { status: 500 }
    );
  }
}
