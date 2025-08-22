import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ClubDashboard } from "@/components/club/club-dashboard"

export default async function ClubDashboardPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/club/login")
  }

  // Check if user has a club profile
  const club = await prisma.club.findFirst({
    where: { ownerId: session.user.id }
  })

  if (!club) {
    redirect("/club/register")
  }

  return <ClubDashboard club={club} />
}