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

import type { Metadata } from 'next';

interface PageProps {
  searchParams: { [key: string]: string | string[] | undefined }
  params: { slug: string }
}

export default async function EventsPage({ searchParams }: PageProps) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Build query based on search params
  const whereClause: any = {
    isActive: true,
    // Removed date filter to show all events
  }

  // Helper function to safely get string value from searchParams
  const getStringParam = (param: string | string[] | undefined): string | undefined => {
    if (!param) return undefined;
    return Array.isArray(param) ? param[0] : param;
  };

  // Apply location filter
  const location = getStringParam(searchParams.location);
  if (location) {
    if (location.includes('&')) {
      // Handle combined locations like 'Raipur & Bhilai'
      const locations = location.split('&').map(loc => loc.trim());
      whereClause.OR = locations.map(loc => ({
        club: {
          location: {
            contains: loc,
            mode: 'insensitive'
          }
        }
      }));
    } else {
      whereClause.club = {
        location: {
          contains: location,
          mode: 'insensitive'
        }
      };
    }
  }

  // Apply search filter
  const search = getStringParam(searchParams.search);
  if (search) {
    whereClause.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } }
    ];
  }

  // Apply category filter
  const category = getStringParam(searchParams.category);

  if (category && category !== "all") {
    whereClause.categories = {
      some: {
        category: {
          name: {
            equals: category,
            mode: 'insensitive'
          }
        }
      }
    }
    
    // Merge with existing club filter if location is also specified
    if (location) {
      whereClause.AND = [
        { club: whereClause.club },
        { categories: whereClause.categories }
      ]
      delete whereClause.club
      delete whereClause.categories
    }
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
      categories: {
        select: {
          category: {
            select: {
              id: true,
              name: true
            }
          }
        }
      },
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
  const formattedEvents = events.map((event: any) => {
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

    // Extract categories
    const categories = event.categories?.map((cat: any) => ({
      id: cat.category.id,
      name: cat.category.name
    })) || [];

    // Get the first category name for display
    const category = categories.length > 0 ? categories[0].name : 'General';

    // Get the first music genre from the club's music genres
    const musicGenre = event.club.musicGenres?.[0] || 'Music';

    // Calculate available tickets
    const availableTickets = event.maxCapacity 
      ? event.maxCapacity - (event.currentRegistrations || 0)
      : null;

    // Get the minimum ticket price from ticket types
    const ticketPrice = event.ticketTypes?.length > 0
      ? Math.min(...event.ticketTypes.map((tt: any) => 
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
      ticketPrice,
      maxCapacity: event.maxCapacity || 0,
      availableTickets,
      currentRegistrations: event.currentRegistrations || 0,
      eventType: event.eventType || 'OTHER',
      ageRestriction: event.ageRestriction || 18,
      imageUrl: event.imageUrl || '/placeholder.jpg',
      musicGenre,
      category,
      categories,
      ticketTypes: event.ticketTypes?.map((tt: any) => ({
        id: tt.id,
        name: tt.name,
        price: typeof tt.price === 'object' && 'toNumber' in tt.price 
          ? tt.price.toNumber() 
          : Number(tt.price),
        maxQuantity: tt.maxQuantity,
        soldCount: tt.soldCount
      })) || [],
      club: {
        id: event.club.id,
        name: event.club.name,
        logoUrl: event.club.logoUrl || undefined,
        location: event.club.location,
        musicGenres: Array.isArray(event.club.musicGenres) ? event.club.musicGenres : [],
        isVerified: event.club.isVerified || false
      }
    };
  });

  // Get user preferences for personalized recommendations if user is authenticated
  const preferences = session?.user?.id 
    ? await prisma.userPreference.findUnique({
        where: { userId: session.user.id }
      })
    : null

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
          user={session.user}
          searchParams={{
            category: getStringParam(searchParams.category),
            search: getStringParam(searchParams.search),
            location: getStringParam(searchParams.location)
          }}
        />
      </div>
    </div>
  )
}