import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateToken } from '@/lib/jwt-helper'

type GoogleTokenInfo = {
  aud?: string
  sub?: string
  email?: string
  email_verified?: string
  name?: string
  picture?: string
}

const getAllowedAudiences = () =>
  [
    process.env.GOOGLE_ANDROID_CLIENT_ID,
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_IOS_CLIENT_ID,
  ].filter(Boolean) as string[]

export async function POST(request: Request) {
  try {
    const { idToken } = (await request.json()) as { idToken?: string }

    if (!idToken) {
      return NextResponse.json({ error: 'idToken is required' }, { status: 400 })
    }

    const tokenInfoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    )

    if (!tokenInfoRes.ok) {
      return NextResponse.json({ error: 'Invalid Google token' }, { status: 401 })
    }

    const tokenInfo = (await tokenInfoRes.json()) as GoogleTokenInfo
    const allowedAudiences = getAllowedAudiences()

    if (allowedAudiences.length === 0) {
      return NextResponse.json(
        { error: 'Google OAuth is not configured' },
        { status: 500 }
      )
    }

    if (!tokenInfo.aud || !allowedAudiences.includes(tokenInfo.aud)) {
      return NextResponse.json(
        { error: 'Invalid Google token audience' },
        { status: 401 }
      )
    }

    if (tokenInfo.email_verified !== 'true') {
      return NextResponse.json(
        { error: 'Google account email is not verified' },
        { status: 401 }
      )
    }

    const email = tokenInfo.email?.toLowerCase()
    const providerAccountId = tokenInfo.sub

    if (!email || !providerAccountId) {
      return NextResponse.json(
        { error: 'Google token missing required fields' },
        { status: 401 }
      )
    }

    let user = await prisma.user.findUnique({ where: { email } })
    let isNewUser = false

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: tokenInfo.name || null,
          fullName: tokenInfo.name || null,
          image: tokenInfo.picture || null,
          emailVerified: true,
        },
      })
      isNewUser = true
    } else {
      if (user.password) {
        const linked = await prisma.account.findFirst({
          where: { userId: user.id, provider: 'google' },
          select: { id: true },
        })

        if (!linked) {
          return NextResponse.json(
            {
              error:
                'This email is registered with password. Please sign in using email and password.',
            },
            { status: 403 }
          )
        }
      }

      const updates: Record<string, any> = {}
      if (!user.name && tokenInfo.name) updates.name = tokenInfo.name
      if (!user.fullName && tokenInfo.name) updates.fullName = tokenInfo.name
      if (!user.image && tokenInfo.picture) updates.image = tokenInfo.picture
      if (!user.emailVerified) updates.emailVerified = true

      if (Object.keys(updates).length > 0) {
        user = await prisma.user.update({ where: { id: user.id }, data: updates })
      }
    }

    const existingAccount = await prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: 'google',
          providerAccountId,
        },
      },
      select: { id: true, userId: true },
    })

    if (existingAccount && existingAccount.userId !== user.id) {
      return NextResponse.json(
        { error: 'Google account already linked to another user' },
        { status: 403 }
      )
    }

    await prisma.account.upsert({
      where: {
        provider_providerAccountId: {
          provider: 'google',
          providerAccountId,
        },
      },
      update: {
        userId: user.id,
        id_token: idToken,
        token_type: 'Bearer',
      },
      create: {
        userId: user.id,
        type: 'oauth',
        provider: 'google',
        providerAccountId,
        id_token: idToken,
        token_type: 'Bearer',
      },
    })

    const token = generateToken({
      id: user.id,
      email: user.email,
      name: user.name || user.fullName || null,
    })

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name || user.fullName || null,
        image: user.image || null,
      },
      isNewUser,
    })
  } catch (error) {
    console.error('Mobile Google login error:', error)
    return NextResponse.json(
      { error: 'An error occurred during Google login. Please try again.' },
      { status: 500 }
    )
  }
}
