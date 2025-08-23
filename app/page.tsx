import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import DashboardHome from "@/components/dashboard/dashboard-home"

export default async function HomePage() {
  const session = await getServerSession(authOptions)

  let profile = null
  if (session?.user) {
    profile = await prisma.user.findUnique({
      where: { id: session.user.id }
    })
  }

  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      eventDate: {
        gte: new Date()
      }
    },
    include: {
      ticketTypes: {
        orderBy: {
          price: 'asc'
        }
      },
      club: true
    },
    orderBy: {
      eventDate: 'asc'
    },
    take: 6
  })

  const clubs = await prisma.club.findMany({
    where: {
      isVerified: true
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: 8
  })

  return <DashboardHome user={session?.user} profile={profile} events={events} clubs={clubs} />
}
