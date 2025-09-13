import { notFound } from 'next/navigation';
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import type { Club, Prisma } from "@prisma/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Phone, Mail, Globe, Instagram, Calendar, Users, Shield, ArrowLeft, Image as ImageIcon, Map } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { GallerySection } from "@/components/club/gallery-section"

interface ClubWithEvents extends Club {
  events: Array<{
    id: string;
    title: string;
    eventDate: Date;
    startTime: string;
    imageUrl: string | null;
    club: {
      id: string;
      name: string;
      location: string;
    };
  }>;
  _count: {
    events: number;
  };
  mapLink: string | null;
}

export default async function ClubDetailsPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)

  const [club, galleryImages] = await Promise.all([
    prisma.club.findUnique({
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
          take: 6,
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
    }),
    prisma.clubGalleryImage.findMany({
      where: { clubId: params.id },
      orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }, { createdAt: 'desc' }],
    })
  ])

  if (!club) {
    notFound();
  }

  // Type assertion to include our extended type
  const clubWithMapLink = club as ClubWithEvents;

  const isOwner = session?.user?.id === club.ownerId;
  const hasGallery = galleryImages.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white">
      {/* Background effects to match site vibe */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-black to-black" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-pink-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob" />
        <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-blue-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back */}
        <div className="mb-4">
          <Link href="/clubs">
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-300 hover:text-white hover:bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 transition-all duration-300 hover:scale-105"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Clubs
            </Button>
          </Link>
        </div>

        {/* Hero */}
        <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
          <div className="relative h-64 md:h-80">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-pink-500/20" />
            {club.coverImageUrl ? (
              <Image src={club.coverImageUrl} alt={club.name} fill className="object-cover" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
              <div className="flex items-start gap-4">
                {club.logoUrl ? (
                  <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-2xl overflow-hidden border border-white/20 backdrop-blur-sm bg-black/40">
                    <Image src={club.logoUrl} alt={club.name} fill className="object-cover" />
                  </div>
                ) : (
                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
                    <Users className="w-8 h-8 text-purple-300" />
                  </div>
                )}
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-3 mb-1">
                    <h1 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                      {club.name}
                    </h1>
                    {club.isVerified && (
                      <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 rounded-full flex items-center gap-1">
                        <Shield className="w-3 h-3" /> Verified
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-gray-300">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 flex-shrink-0" />
                      <span>{club.location}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick actions */}
              <div className="mt-4 flex flex-wrap gap-2">
                {club.phone && (
                  <a href={`tel:${club.phone}`} className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 text-sm transition-colors inline-flex items-center gap-2">
                    <Phone className="w-4 h-4 text-purple-300" /> Call
                  </a>
                )}
                {club.email && (
                  <a href={`mailto:${club.email}`} className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 text-sm transition-colors inline-flex items-center gap-2">
                    <Mail className="w-4 h-4 text-purple-300" /> Email
                  </a>
                )}
                {club.websiteUrl && (
                  <a
                    href={club.websiteUrl.startsWith('http') ? club.websiteUrl : `https://${club.websiteUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 text-sm transition-colors inline-flex items-center gap-2"
                  >
                    <Globe className="w-4 h-4 text-purple-300" /> Website
                  </a>
                )}
                {club.instagramHandle && (
                  <a
                    href={`https://instagram.com/${club.instagramHandle.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 text-sm transition-colors inline-flex items-center gap-2"
                  >
                    <Instagram className="w-4 h-4 text-pink-300" /> Instagram
                  </a>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Main Content */}
        <div className="mt-12 space-y-8">
          {/* Top Section: About and Venue Info - Side by Side on Desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* About Section - Full width on mobile, 2/3 on desktop */}
            <div className="lg:col-span-2">
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-white">About</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  {club.description ? (
                    <p className="text-gray-300 leading-relaxed whitespace-pre-line">{club.description}</p>
                  ) : (
                    <p className="text-gray-400 italic">No description available.</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Venue Information - Full width on mobile, 1/3 on desktop */}
            <div>
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white">Venue Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-purple-300 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-gray-300">{club.address}</p>
                      {(clubWithMapLink.mapLink || club.address) && (
                        <a 
                          href={clubWithMapLink.mapLink || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(club.address)}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 mt-1 text-sm"
                        >
                          <Map className="w-3.5 h-3.5" />
                          <span>{clubWithMapLink.mapLink ? 'View on Map' : 'Get Directions'}</span>
                        </a>
                      )}
                    </div>
                  </div>
                  {club.phone && (
                    <a href={`tel:${club.phone}`} className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors">
                      <Phone className="w-4 h-4 text-purple-300" />
                      <span>{club.phone}</span>
                    </a>
                  )}
                  {club.email && (
                    <a href={`mailto:${club.email}`} className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors">
                      <Mail className="w-4 h-4 text-purple-300" />
                      <span>{club.email}</span>
                    </a>
                  )}
                  {club.websiteUrl && (
                    <a
                      href={club.websiteUrl.startsWith('http') ? club.websiteUrl : `https://${club.websiteUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors"
                    >
                      <Globe className="w-4 h-4 text-purple-300" />
                      <span>{club.websiteUrl.replace(/^https?:\/\//, '')}</span>
                    </a>
                  )}
                  {club.instagramHandle && (
                    <a
                      href={club.instagramHandle.startsWith('http') ? club.instagramHandle : `https://instagram.com/${club.instagramHandle.replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 text-gray-300 hover:text-white transition-colors group"
                      title={club.instagramHandle.startsWith('@') ? club.instagramHandle : `@${club.instagramHandle.replace(/^.*\//, '').replace('@', '')}`}
                    >
                      <Instagram className="w-4 h-4 text-pink-300 flex-shrink-0" />
                      <span className="text-pink-400">
                        {club.instagramHandle.includes('instagram.com/') 
                          ? club.instagramHandle.split('instagram.com/')[1].split('/')[0].split('?')[0].replace('@', '') 
                          : club.instagramHandle.replace('@', '')}
                      </span>
                    </a>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Bottom Section: Gallery and Upcoming Events - Side by Side on Desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Gallery Section */}
            <div>
              <GallerySection 
                images={galleryImages.map(img => ({
                  ...img,
                  createdAt: img.createdAt.toISOString(),
                  updatedAt: img.updatedAt.toISOString()
                }))} 
                clubId={club.id} 
                isOwner={isOwner} 
              />
            </div>

            {/* Upcoming Events */}
            <div>
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden h-full">
                <CardHeader className="pb-2 flex items-center justify-between">
                  <CardTitle className="text-white">Upcoming Events</CardTitle>
                  <Link href={`/events?club=${club.id}`}>
                    <Button variant="outline" size="sm" className="border-purple-500/50 text-purple-300 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent rounded-xl">
                      View All
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent>
                  {club.events.length > 0 ? (
                    <div className="grid gap-4">
                      {club.events.map((event: {
                        id: string;
                        title: string;
                        imageUrl: string | null;
                        eventDate: string | Date;
                        startTime: string;
                        club: {
                          name: string;
                        };
                      }) => (
                        <Link key={event.id} href={`/events/${event.id}`} className="group">
                          <Card className="group bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden hover:bg-black/60 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/25">
                            <div className="relative h-40 bg-gradient-to-br from-purple-500/20 to-pink-500/20 overflow-hidden">
                              {event.imageUrl && typeof event.imageUrl === 'string' ? (
                                <Image src={event.imageUrl} alt={event.title} fill className="object-cover group-hover:scale-110 transition-transform duration-700" />
                              ) : (
                                <div className="flex items-center justify-center h-full">
                                  <Calendar className="w-12 h-12 text-purple-400/50" />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                              <div className="absolute bottom-3 left-3 right-3">
                                <h3 className="text-white font-semibold group-hover:text-purple-300 transition-colors text-lg line-clamp-1">{event.title}</h3>
                                <div className="mt-1 flex items-center gap-2 text-xs text-gray-300">
                                  <Calendar className="w-3 h-3" />
                                  <span>{new Date(event.eventDate).toLocaleDateString()}</span>
                                  <span>•</span>
                                  <span>{event.startTime}</span>
                                </div>
                              </div>
                            </div>
                            <CardContent className="p-4 flex items-center justify-between">
                              <div className="flex items-center gap-2 text-sm text-gray-300">
                                {event.club.name}
                              </div>
                              <Button size="sm" className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg">
                                View
                              </Button>
                            </CardContent>
                          </Card>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10">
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
