import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect, notFound } from "next/navigation"
import EventDetails from "@/components/events/event-details"

export default async function EventDetailsPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Get event details with club information
  const event = await prisma.event.findUnique({
    where: { id: params.id },
    include: {
      club: true
    }
  })

  if (!event) {
    notFound()
  }

  // Check if user already has a ticket for this event
  const existingTicket = await prisma.ticket.findFirst({
    where: {
      userId: session.user.id,
      eventId: event.id
    }
  })

  // Get user profile for registration form
  const profile = await prisma.user.findUnique({
    where: { id: session.user.id }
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
        <EventDetails event={event} existingTicket={existingTicket} userProfile={profile} />
      </div>
    </div>
  )
}
