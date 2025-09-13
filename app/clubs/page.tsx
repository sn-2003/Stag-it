import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Suspense } from "react"
import ClubsListingClient from "@/components/clubs/clubs-listing-client"
import { unstable_cache } from 'next/cache'

// Cached function to fetch clubs with optimized performance
const getCachedClubs = unstable_cache(
  async (page: number = 1, limit: number = 20) => {
    const skip = (page - 1) * limit
    
    const [clubs, totalCount] = await Promise.all([
      prisma.club.findMany({
        where: {
          verificationStatus: 'APPROVED',
          isVerified: true
        },
        select: {
          id: true,
          name: true,
          description: true,
          location: true,
          address: true,
          phone: true,
          email: true,
          websiteUrl: true,
          instagramHandle: true,
          logoUrl: true,
          coverImageUrl: true,
          musicGenres: true,
          capacity: true,
          isVerified: true,
          createdAt: true,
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
        take: limit,
        skip: skip
      }),
      prisma.club.count({
        where: {
          verificationStatus: 'APPROVED',
          isVerified: true
        }
      })
    ])
    
    return { clubs, totalCount, totalPages: Math.ceil(totalCount / limit) }
  },
  ['clubs-listing'],
  {
    revalidate: 300, // Cache for 5 minutes
    tags: ['clubs']
  }
)

export default async function ClubsPage({
  searchParams
}: {
  searchParams: Promise<{ page?: string; limit?: string }>
}) {
  const session = await getServerSession(authOptions)
  const resolvedSearchParams = await searchParams
  const page = parseInt(resolvedSearchParams.page || '1')
  const limit = parseInt(resolvedSearchParams.limit || '20')

  // Get cached clubs data
  const { clubs, totalCount, totalPages } = await getCachedClubs(page, limit)

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    }>
      <ClubsListingClient 
        clubs={clubs as any} 
        user={session?.user || null} 
        pagination={{
          currentPage: page,
          totalPages,
          totalCount,
          limit
        }}
      />
    </Suspense>
  )
}
