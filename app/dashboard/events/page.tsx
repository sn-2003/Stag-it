import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import EventsListing from "@/components/events/events-listing"

export default async function EventsPage({
  searchParams,
}: {
  searchParams: { category?: string; search?: string; location?: string }
}) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Build query based on search params
  const whereClause: any = {
    isActive: true,
    eventDate: {
      gte: new Date()
    }
  }

  // Apply filters
  if (searchParams.search) {
    whereClause.OR = [
      { title: { contains: searchParams.search, mode: 'insensitive' } },
      { description: { contains: searchParams.search, mode: 'insensitive' } }
    ]
  }

  if (searchParams.category && searchParams.category !== "all") {
    whereClause.eventType = searchParams.category.toUpperCase().replace("-", "_")
  }

  const events = await prisma.event.findMany({
    where: whereClause,
    include: {
      club: true
    },
    orderBy: {
      eventDate: 'asc'
    }
  })

  // Get user preferences for personalized recommendations
  const preferences = await prisma.userPreference.findUnique({
    where: { userId: session.user.id }
  })

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-pink-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10">
        <EventsListing events={events} preferences={preferences} searchParams={searchParams} />
      </div>
    </div>
  )
}
