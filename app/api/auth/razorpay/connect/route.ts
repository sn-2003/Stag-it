import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
    const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const clubId = searchParams.get('clubId');

  if (!clubId) {
    return new NextResponse('Club ID is required', { status: 400 });
  }

  const state = JSON.stringify({ clubId, userId: session.user.id });
  const encodedState = Buffer.from(state).toString('base64');

  const authUrl = new URL('https://auth.razorpay.com/authorize');
  authUrl.searchParams.set('client_id', process.env.RAZORPAY_OAUTH_CLIENT_ID!);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('redirect_uri', `${process.env.NEXTAUTH_URL}/api/auth/razorpay/callback`);
  authUrl.searchParams.set('scope', 'read_write');
  authUrl.searchParams.set('state', encodedState);

  return NextResponse.redirect(authUrl.toString());
}
