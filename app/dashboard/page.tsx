import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import DashboardHome from "@/components/dashboard/dashboard-home"

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Get user profile
  const profile = await prisma.user.findUnique({
    where: { id: session.user.id }
  })

  // Get upcoming events
  const events = await prisma.event.findMany({
    where: {
      isActive: true,
      eventDate: {
        gte: new Date()
      }
    },
    include: {
      club: true
    },
    orderBy: {
      eventDate: 'asc'
    },
    take: 6
  })

  // Get verified clubs
  const clubs = await prisma.club.findMany({
    where: {
      verificationStatus: "APPROVED"
    },
    take: 8
  })

  return <DashboardHome user={session.user} profile={profile} events={events} clubs={clubs} />
}
