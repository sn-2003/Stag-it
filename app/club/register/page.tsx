import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ClubRegistrationForm } from "@/components/club/club-registration-form"

export default async function ClubRegisterPage() {
  const session = await getServerSession(authOptions)

  if (session?.user) {
    // Check if user already has a club
    const existingClub = await prisma.club.findFirst({
      where: { ownerId: session.user.id }
    })

    if (existingClub) {
      redirect("/club")
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent mb-4">
              Register Your Club
            </h1>
            <p className="text-gray-400">Join Stag-It and start hosting amazing events for party-goers</p>
          </div>
          <ClubRegistrationForm />
        </div>
      </div>
    </div>
  )
}
