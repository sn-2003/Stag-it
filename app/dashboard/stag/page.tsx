import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { StagMatchmaking } from "@/components/stag/stag-matchmaking"

export default async function StagPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Get user profile to check gender
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      gender: true,
      dateOfBirth: true,
      stagSettings: true
    }
  })

  if (!user) {
    redirect("/auth/login")
  }

  // Check if user has set their gender
  if (!user.gender) {
    redirect("/dashboard/profile?message=Please set your gender to use matchmaking")
  }

  // Check age requirement
  if (user.dateOfBirth) {
    const age = new Date().getFullYear() - new Date(user.dateOfBirth).getFullYear()
    if (age < 18) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Age Restriction</h1>
            <p className="text-gray-400">You must be 18+ to use the matchmaking feature.</p>
          </div>
        </div>
      )
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-pink-900/20 via-black to-purple-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Suspense fallback={
          <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
          </div>
        }>
          <StagMatchmaking session={session} />
        </Suspense>
      </div>
    </div>
  )
}