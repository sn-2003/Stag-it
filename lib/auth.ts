import NextAuth, { type NextAuthOptions, type User, type DefaultSession } from "next-auth";
import type { DefaultJWT } from "next-auth/jwt"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

// Extend the built-in session types
declare module "next-auth" {
  interface Session extends DefaultSession {
    user: {
      id: string;
      gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
    } & DefaultSession['user'];
  }
}

// Define custom JWT type
type JWT = DefaultJWT & {
  id: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
}

// Validate environment variables
if (!process.env.NEXTAUTH_SECRET) {
  throw new Error('NEXTAUTH_SECRET is not defined in environment variables');
}

export const authOptions: NextAuthOptions = {
  debug: process.env.NODE_ENV === 'development',
  secret: process.env.NEXTAUTH_SECRET,
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email
          }
        })

        if (!user || !user.password) {
          return null
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isPasswordValid) {
          return null;
        }

        
        return {
          id: user.id,
          email: user.email,
          name: user.fullName || user.name || null,
          image: user.profileImageUrl || user.image || null,
          gender: user.gender || null
        }
      }
    })
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
  jwt: {
    // You can also specify a custom secret for JWT encoding/decoding
    secret: process.env.NEXTAUTH_SECRET,
  },
  pages: {
    signIn: "/auth/login",
    newUser: "/auth/signup",
  },
  callbacks: {
    async jwt({ token, user }) {
      // Initial sign in
      if (user) {
        const typedToken = token as JWT;
        typedToken.id = user.id;
        typedToken.email = user.email;
        typedToken.name = user.name;
        typedToken.gender = (user as any).gender;
        return typedToken;
      }
      return token as JWT;
    },
    async session({ session, token }) {
      const typedToken = token as JWT;
      if (session.user) {
        session.user.id = typedToken.id;
        session.user.email = typedToken.email!;
        session.user.name = typedToken.name;
        session.user.gender = typedToken.gender;
      }
      return session;
    }
  }
}