import { notFound } from 'next/navigation';
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { MapPin, Phone, Mail, Globe, Instagram, Calendar, Users } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

interface EventClub {
  id: string;
  name: string;
  location: string;
}

interface Event {
  id: string;
  eventDate: Date;
  title: string;
  description: string | null;
  status: string;
  imageUrl?: string | null;
  startTime?: string;
  club: EventClub;
}

export default async function ClubDetailsPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    return <div>Please sign in to view this page</div>;
  }

  const club = await prisma.club.findUnique({
    where: { id: params.id },
    include: {
      events: {
        where: {
          eventDate: {
            gte: new Date()
          },
          status: 'PUBLISHED'
        },
        orderBy: {
          eventDate: 'asc'
        },
        take: 5,
        include: {
          club: {
            select: {
              id: true,
              name: true,
              location: true
            }
          }
        }
      },
      _count: {
        select: {
          events: true
        }
      }
    }
  })

  if (!club) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-pink-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <Link href="/dashboard" className="text-purple-400 hover:text-purple-300 flex items-center gap-2 mb-6 inline-block">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <path d="m15 18-6-6 6-6" />
            </svg>
            Back to Dashboard
          </Link>
          
          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-full md:w-1/3">
              <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm overflow-hidden">
                <div className="relative h-48 bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                  {club.coverImageUrl ? (
                    <Image
                      src={club.coverImageUrl}
                      alt={club.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Users className="w-16 h-16 text-purple-400/50" />
                    </div>
                  )}
                  {club.isVerified && (
                    <div className="absolute top-2 right-2 bg-green-500 rounded-full p-1">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                  )}
                </div>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-4">
                    {club.logoUrl && (
                      <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-purple-500/50">
                        <Image
                          src={club.logoUrl}
                          alt={club.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div>
                      <h1 className="text-xl font-bold text-white">{club.name}</h1>
                      <div className="flex items-center gap-1 text-sm text-gray-400">
                        <MapPin className="w-3 h-3" />
                        <span>{club.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 mt-4">
                    {club.phone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-4 h-4 text-purple-400" />
                        <a href={`tel:${club.phone}`} className="text-gray-300 hover:text-white">
                          {club.phone}
                        </a>
                      </div>
                    )}
                    {club.email && (
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="w-4 h-4 text-purple-400" />
                        <a href={`mailto:${club.email}`} className="text-gray-300 hover:text-white">
                          {club.email}
                        </a>
                      </div>
                    )}
                    {club.websiteUrl && (
                      <div className="flex items-center gap-2 text-sm">
                        <Globe className="w-4 h-4 text-purple-400" />
                        <a 
                          href={club.websiteUrl.startsWith('http') ? club.websiteUrl : `https://${club.websiteUrl}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-gray-300 hover:text-white"
                        >
                          {club.websiteUrl.replace(/^https?:\/\//, '')}
                        </a>
                      </div>
                    )}
                    <div className="flex gap-3 pt-2">
                      {club.instagramHandle && (
                        <a 
                          href={`https://instagram.com/${club.instagramHandle.replace('@', '')}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-gray-400 hover:text-pink-500 transition-colors"
                          aria-label="Instagram"
                        >
                          <Instagram className="w-5 h-5" />
                        </a>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="w-full md:w-2/3 space-y-6">
              <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
                <CardContent className="p-6">
                  <h2 className="text-xl font-semibold text-white mb-4">About</h2>
                  {club.description ? (
                    <p className="text-gray-300 whitespace-pre-line">{club.description}</p>
                  ) : (
                    <p className="text-gray-400 italic">No description available.</p>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold text-white">Upcoming Events</h2>
                    <Link href={`/dashboard/events?club=${club.id}`}>
                      <Button variant="outline" size="sm" className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent">
                        View All
                      </Button>
                    </Link>
                  </div>
                  
                  {club.events.length > 0 ? (
                    <div className="space-y-4">
                      {club.events.map((event: Event) => (
                        <Link 
                          key={event.id} 
                          href={`/dashboard/events/${event.id}`}
                          className="block group"
                        >
                          <div className="p-0 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/5 group-hover:border-purple-500/30 overflow-hidden">
                            <div className="flex flex-col sm:flex-row">
                              <div className="relative w-full sm:w-32 h-32 bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                                {event.imageUrl && typeof event.imageUrl === 'string' ? (
                                  <Image
                                    src={event.imageUrl || ''}
                                    alt={event.title}
                                    fill
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="flex items-center justify-center h-full">
                                    <Calendar className="w-12 h-12 text-purple-400/50" />
                                  </div>
                                )}
                              </div>
                              <div className="p-4 flex-1">
                                <div className="flex flex-col h-full">
                                  <h3 className="font-medium text-white group-hover:text-purple-300 transition-colors text-lg">
                                    {event.title}
                                  </h3>
                                  <div className="flex items-center gap-2 text-xs text-gray-400 mt-1">
                                    <Calendar className="w-3 h-3" />
                                    <span>{new Date(event.eventDate).toLocaleDateString()}</span>
                                    <span>•</span>
                                    <span>{event.startTime}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="p-4 flex items-center">
                                <Button size="sm" className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white">
                                  View
                                </Button>
                              </div>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <Calendar className="w-8 h-8 mx-auto text-gray-500 mb-2" />
                      <p className="text-gray-400">No upcoming events scheduled</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
