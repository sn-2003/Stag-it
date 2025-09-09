import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import EventsListing from "@/components/events/events-listing"

export default async function EventsPage() {
  const session = await getServerSession(authOptions)

  const events = await prisma.event.findMany({
    where: {
      status: 'PUBLISHED',
    },
    include: {
      club: true,
      ticketTypes: true,
    },
    orderBy: {
      eventDate: 'asc',
    },
  })

  return <EventsListing events={events as any} user={session?.user || null} />
}
