import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import EventsListing from "@/components/events/events-listing"

interface SearchParams {
  category?: string;
  search?: string;
  location?: string;
  [key: string]: string | string[] | undefined;
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Build query based on search params
  const whereClause: any = {
    isActive: true
    // Removed date filter to show all events
  }

  // Apply filters
  const search = Array.isArray(searchParams.search) 
    ? searchParams.search[0] 
    : searchParams.search;

  if (search) {
    whereClause.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } }
    ];
  }

  const category = Array.isArray(searchParams.category) 
    ? searchParams.category[0] 
    : searchParams.category;

  if (category && category !== "all") {
    whereClause.eventType = category.toUpperCase().replace("-", "_");
  }

  // Fetch events with required fields and club relation
  const events = await prisma.event.findMany({
    where: whereClause,
    select: {
      id: true,
      title: true,
      description: true,
      eventDate: true,
      startTime: true,
      endTime: true,
      maxCapacity: true,
      currentRegistrations: true,
      eventType: true,
      ageRestriction: true,
      imageUrl: true,
      ticketTypes: {
        select: {
          id: true,
          name: true,
          price: true,
          maxQuantity: true,
          soldCount: true
        },
        orderBy: {
          price: 'asc'
        }
      },
      club: {
        select: {
          id: true,
          name: true,
          logoUrl: true,
          location: true,
          musicGenres: true,
          isVerified: true
        }
      },
      _count: {
        select: {
          tickets: true
        }
      }
    },
    orderBy: {
      eventDate: 'asc'
    },
    take: 20
  });

  // Transform the data to match the EventsListing component's expected format
  const formattedEvents = events.map((event) => {
    // Safely handle date conversions
    const safeDate = (date: Date | string | null | undefined) => {
      if (!date) return undefined;
      try {
        const d = new Date(date);
        return isNaN(d.getTime()) ? undefined : d.toISOString();
      } catch {
        return undefined;
      }
    };

    // Convert Decimal to number for ticketPrice
    // Get the minimum ticket price from ticket types
    const ticketPrice = event.ticketTypes && event.ticketTypes.length > 0
      ? Math.min(...event.ticketTypes.map(tt => 
          typeof tt.price === 'object' && 'toNumber' in tt.price 
            ? tt.price.toNumber() 
            : Number(tt.price)
        ))
      : 0;

    // Map to the expected Event type
    return {
      id: event.id,
      title: event.title,
      description: event.description,
      eventDate: safeDate(event.eventDate) || new Date().toISOString(),
      startTime: safeDate(event.startTime) || new Date().toISOString(),
      endTime: safeDate(event.endTime),
      ticketPrice: ticketPrice,
      maxCapacity: event.maxCapacity || 0,
      currentRegistrations: event.currentRegistrations || 0,
      eventType: event.eventType || 'OTHER',
      ageRestriction: event.ageRestriction || 18, // Default to 18+ if not specified
      imageUrl: event.imageUrl || undefined,
      ticketTypes: event.ticketTypes.map(tt => ({
        id: tt.id,
        name: tt.name,
        price: typeof tt.price === 'object' && 'toNumber' in tt.price 
          ? tt.price.toNumber() 
          : Number(tt.price),
        maxQuantity: tt.maxQuantity,
        soldCount: tt.soldCount
      })),
      club: {
        id: event.club.id,
        name: event.club.name,
        logoUrl: event.club.logoUrl || undefined, // Ensure logoUrl is either string or undefined
        location: event.club.location,
        musicGenres: Array.isArray(event.club.musicGenres) ? event.club.musicGenres : [],
        isVerified: event.club.isVerified || false
      }
    };
  });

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
        <EventsListing 
          events={formattedEvents} 
          preferences={preferences || {}} 
          searchParams={{
            category: searchParams.category as string,
            search: searchParams.search as string,
            location: searchParams.location as string
          }}
        />
      </div>
    </div>
  )
}
