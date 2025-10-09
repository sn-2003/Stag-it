import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import ProfileForm from "@/components/dashboard/profile-form"

export default async function ProfilePage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Get user profile using email from session
  if (!session.user.email) {
    redirect("/auth/login")
  }

  // Fetch user with preferences
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
      preferences: true,
      photos: true,
    },
  })

  if (!user) {
    redirect("/auth/login")
  }

  // Transform the data to match the ProfileForm props
  const profile = {
    fullName: user.name || "",
    phone: user.phone || "",
    dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : "",
    gender: (user.gender as 'MALE' | 'FEMALE' | 'OTHER' | null) || null,
    location: user.location || "",
    bio: user.bio || "",
    interests: user.interests || [],
    characteristics: (user.characteristics as Record<string, any>) || {},
    prompts: (user.prompts as Record<string, any>) || {},
    photos: user.photos || [],
  }

  const preferences = user.preferences ? {
    preferredMusicGenres: Array.isArray(user.preferences.preferredMusicGenres) 
      ? user.preferences.preferredMusicGenres 
      : [],
    preferredEventTypes: Array.isArray(user.preferences.preferredEventTypes) 
      ? user.preferences.preferredEventTypes 
      : [],
    maxTicketPrice: user.preferences.maxTicketPrice 
      ? Number(user.preferences.maxTicketPrice) 
      : 2000,
    preferredLocations: Array.isArray(user.preferences.preferredLocations) 
      ? user.preferences.preferredLocations 
      : [],
  } : {
    preferredMusicGenres: [],
    preferredEventTypes: [],
    maxTicketPrice: 2000,
    preferredLocations: [],
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-pink-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ProfileForm 
          user={{
            id: user.id,
            name: user.name,
            email: user.email
          }} 
          profile={profile} 
          preferences={preferences} 
        />
      </div>
    </div>
  )
}
