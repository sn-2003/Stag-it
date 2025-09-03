import { NextResponse } from "next/server";

// Initialize Resend client
const getResendClient = async () => {
  if (!process.env.RESEND_API_KEY) {
    console.warn('RESEND_API_KEY is not set in environment variables');
    return null;
  }

  try {
    const { Resend } = await import('resend');
    return new Resend(process.env.RESEND_API_KEY);
  } catch (error) {
    console.error('Failed to initialize Resend:', error);
    return null;
  }
};

const resendPromise = getResendClient();

export async function POST(request: Request) {
  const resend = await resendPromise;
  
  try {
    const { email, name } = await request.json();

    if (!resend) {
      console.warn('Welcome email not sent - Resend client not initialized');
      return NextResponse.json(
        { message: 'Welcome email service is not configured' },
        { status: 200 }
      );
    }

    const appName = 'Stag-it';
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://stag-it.vercel.app';
    
    // Define the response type from Resend
    interface ResendResponse {
      data?: { id: string };
      error?: Error;
    }

    const response = await resend.emails.send({

      from: `Welcome to ${appName} <welcome@${appUrl.replace(/^https?:\/\//, '')}>`,
      to: email,
      subject: `Welcome to ${appName}!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #4f46e5; padding: 20px; text-align: center; color: white;">
            <h1>Welcome to ${appName}!</h1>
          </div>
          <div style="padding: 20px; background-color: #f9fafb;">
            <p>Hello ${name || 'there'},</p>
            <p>Thank you for joining ${appName}! We're excited to have you on board.</p>
            
            <p>Here's what you can do next:</p>
            <ul>
              <li>Complete your profile</li>
              <li>Explore upcoming events</li>
              <li>Connect with other users</li>
            </ul>
            
            <p>If you have any questions, feel free to reply to this email.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${appUrl}" style="
                display: inline-block;
                padding: 12px 24px;
                background-color: #4f46e5;
                color: white;
                text-decoration: none;
                border-radius: 4px;
                font-weight: bold;
              ">Get Started</a>
            </div>
            
            <p>Best regards,<br>The ${appName} Team</p>
          </div>
          <div style="text-align: center; padding: 20px; font-size: 12px; color: #6b7280;">
            <p>© ${new Date().getFullYear()} ${appName}. All rights reserved.</p>
            <p>If you didn't create an account with us, please ignore this email.</p>
          </div>
        </div>
      `,
    });

    const resendResponse = response as ResendResponse;
    if (resendResponse.error) {
      console.error('Failed to send welcome email:', resendResponse.error);
      return NextResponse.json(
        { error: 'Failed to send welcome email' },
        { status: 500 }
      );
    }

    console.log('Welcome email sent to:', email);
    return NextResponse.json(
      { message: 'Welcome email sent successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return NextResponse.json(
      { error: 'An error occurred while sending welcome email' },
      { status: 500 }
    );
  }
}
