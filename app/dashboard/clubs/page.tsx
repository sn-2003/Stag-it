import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import ClubsListing from "@/components/clubs/clubs-listing"

interface SearchParams {
  search?: string;
  location?: string;
  genre?: string;
  [key: string]: string | string[] | undefined;
}

export default async function ClubsPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  console.log('ClubsPage: Starting')
  const session = await getServerSession(authOptions)
  console.log('Session:', session ? 'Found' : 'Not found')

  if (!session?.user) {
    console.log('No session, redirecting to login')
    redirect("/auth/login")
  }

  // Build query based on search params
  const whereClause: any = {
    isVerified: true // Only show verified clubs
  }

  // Apply location filter
  const location = Array.isArray(searchParams.location) 
    ? searchParams.location[0] 
    : searchParams.location;

  if (location) {
    whereClause.location = {
      contains: location,
      mode: 'insensitive'
    };
  }

  // Apply search filter
  const search = Array.isArray(searchParams.search) 
    ? searchParams.search[0] 
    : searchParams.search;

  if (search) {
    whereClause.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { location: { contains: search, mode: 'insensitive' } }
    ];
  }

  // Apply genre filter
  const genre = Array.isArray(searchParams.genre) 
    ? searchParams.genre[0] 
    : searchParams.genre;

  if (genre) {
    whereClause.musicGenres = {
      has: genre
    };
  }

  // Fetch clubs with events count
  const clubs = await prisma.club.findMany({
    where: whereClause,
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
      isVerified: true,
      capacity: true,
      createdAt: true,
      _count: {
        select: {
          events: {
            where: {
              eventDate: {
                gte: new Date()
              },
              status: 'PUBLISHED'
            }
          }
        }
      }
    },
    orderBy: [
      { isVerified: 'desc' },
      { name: 'asc' }
    ],
    take: 50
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
        <ClubsListing 
          clubs={clubs} 
          searchParams={{
            search: searchParams.search as string,
            location: searchParams.location as string,
            genre: searchParams.genre as string
          }}
        />
      </div>
    </div>
  )
}
