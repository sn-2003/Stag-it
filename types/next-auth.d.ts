import NextAuth from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      gender?: 'MALE' | 'FEMALE' | 'OTHER' | null
    }
  }

  interface User {
    id: string
    email: string
    name?: string | null
    image?: string | null
    gender?: 'MALE' | 'FEMALE' | 'OTHER' | null
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    gender?: 'MALE' | 'FEMALE' | 'OTHER' | null
  }
}