import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Suspense } from "react"
import ClubsListingClient from "@/components/clubs/clubs-listing-client"

export default async function ClubsPage() {
  const session = await getServerSession(authOptions)

  // Optimize database query with pagination and better indexing
  const clubs = await prisma.club.findMany({
    where: {
      // Only show approved clubs to improve performance
      verificationStatus: 'APPROVED',
      isVerified: true
    },
    include: {
      _count: {
        select: {
          events: {
            where: {
              status: 'PUBLISHED',
              eventDate: {
                gte: new Date(),
              },
            },
          },
        },
      },
    },
    orderBy: [
      { isVerified: 'desc' },
      { createdAt: 'desc' },
    ],
    take: 50, // Limit results for better performance
    skip: 0 // Add pagination offset if needed
  })

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    }>
      <ClubsListingClient clubs={clubs as any} user={session?.user || null} />
    </Suspense>
  )
}
