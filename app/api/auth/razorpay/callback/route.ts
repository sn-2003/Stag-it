import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { encrypt } from '@/lib/crypto';
import { z } from 'zod';

const callbackQuerySchema = z.object({
  code: z.string(),
  state: z.string(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = Object.fromEntries(searchParams.entries());

  const validation = callbackQuerySchema.safeParse(query);

  if (!validation.success) {
    return new NextResponse('Invalid request', { status: 400 });
  }

  const { code, state } = validation.data;
  const decodedState = JSON.parse(Buffer.from(state, 'base64').toString('utf-8'));
  const { clubId, userId } = decodedState;

  try {
    const tokenResponse = await fetch('https://auth.razorpay.com/token',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          grant_type: 'authorization_code',
          code,
          client_id: process.env.RAZORPAY_OAUTH_CLIENT_ID!,
          client_secret: process.env.RAZORPAY_OAUTH_CLIENT_SECRET!,
          redirect_uri: `${process.env.NEXTAUTH_URL}/api/auth/razorpay/callback`,
        }),
      }
    );

    if (!tokenResponse.ok) {
      const error = await tokenResponse.json();
      console.error('Razorpay token exchange failed:', error);
      return new NextResponse('Failed to get Razorpay token', { status: 500 });
    }

    const tokenData = await tokenResponse.json();

    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + tokenData.expires_in);

    await prisma.$executeRaw`
      UPDATE "clubs"
      SET 
        razorpay_account_id = ${tokenData.razorpay_account_id},
        razorpay_access_token = ${encrypt(tokenData.access_token)},
        razorpay_refresh_token = ${encrypt(tokenData.refresh_token)},
        razorpay_token_expires_at = ${expiresAt},
        razorpay_oauth_setup_complete = true,
        is_payment_enabled = true,
        updated_at = NOW()
      WHERE id = ${clubId} AND owner_id = ${userId}
    `;

    return NextResponse.redirect(`${process.env.NEXTAUTH_URL}/club/${clubId}/dashboard/settings?razorpay_connected=true`);
  } catch (error) {
    console.error('Razorpay callback error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
