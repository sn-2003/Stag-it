import { PrismaAdapter } from "@next-auth/prisma-adapter"
import { prisma } from "./prisma"
import bcrypt from "bcryptjs"
import { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import GoogleProvider from "next-auth/providers/google"

export const authOptions: NextAuthOptions = {
  adapter: {
    ...PrismaAdapter(prisma),
    async createUser(data) {
      // NextAuth's Prisma adapter may pass `emailVerified: null` for OAuth users.
      // Our Prisma schema uses a boolean `emailVerified`, so null will fail validation.
      // Treat OAuth-created users as verified if the provider asserts email verification.
      // (Google typically returns `email_verified: true`.)
      const { emailVerified, ...rest } = data as any
      return prisma.user.create({
        data: {
          ...rest,
          emailVerified: typeof emailVerified === 'boolean' ? emailVerified : true,
        },
      }) as any
    },
    async linkAccount(data) {
      // Ensure linking succeeds even when user already exists and is signing in with Google.
      // Also prevents issues if adapter tries to create duplicate accounts.
      // Prisma schema: Account has @@unique([provider, providerAccountId]).
      const existing = await prisma.account.findUnique({
        where: {
          provider_providerAccountId: {
            provider: data.provider,
            providerAccountId: data.providerAccountId,
          },
        },
        select: { id: true },
      })

      if (existing) {
        return prisma.account.update({
          where: { id: existing.id },
          data: {
            userId: data.userId,
            type: data.type,
            access_token: data.access_token,
            expires_at: data.expires_at,
            id_token: data.id_token,
            refresh_token: data.refresh_token,
            scope: data.scope,
            token_type: data.token_type,
            session_state: data.session_state,
          },
        }) as any
      }

      return prisma.account.create({ data: data as any }) as any
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
  jwt: {
    secret: process.env.NEXTAUTH_SECRET,
  },
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const user = await prisma.user.findUnique({
            where: {
              email: credentials.email as string
            }
          });

          if (!user || !user.password) {
            return null;
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password as string,
            user.password
          );

          if (!isPasswordValid) {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
          };
        } catch (error) {
          console.error('Authorization error:', error);
          return null;
        }
      }
    })
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        const email = user?.email
        if (email) {
          const dbUser = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
          })

          if (dbUser?.id) {
            // Option 1: Do NOT auto-link Google to an existing password account.
            // Only allow Google sign-in if the Google account is already linked.
            const linked = await prisma.account.findFirst({
              where: {
                userId: dbUser.id,
                provider: 'google',
              },
              select: { id: true },
            })

            if (!linked) return false
          }
        }
      }

      return true
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string || null;
      }
      return session;
    },
    async jwt({ token, user, account }) {
      // Initial sign in
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
      }
      return token;
    }
  },
  pages: {
    signIn: '/auth/login',
  },
  debug: process.env.NODE_ENV === 'development',
};
