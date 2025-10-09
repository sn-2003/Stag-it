"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  DollarSign, 
  Music, 
  Star,
  Share2,
  Heart,
  ArrowLeft,
  Ticket,
  Pencil,
  Trash2
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import EventRegistration from "./event-registration-new"
import EditEventForm from "./edit-event-form"
import { toast } from "sonner"
import { useSession } from "next-auth/react"

interface Club {
  id: string
  name: string
  logoUrl?: string
  location: string
  phone?: string
  musicGenres?: string[]
  isVerified: boolean
  ownerId: string;
}

interface Ticket {
  id: string
  userId: string
  eventId: string
  ticketNumber: string
  qrCodeData: string
  purchaseDate: Date | string
  ticketStatus: string
  entryTime: Date | string | null
  amountPaid: number  // Already converted from Decimal
  paymentMethod: string
  usedAt: Date | string | null
  createdAt: Date | string
  updatedAt: Date | string
}

interface UserProfile {
  id: string
  name?: string | null
  email?: string | null
  phone?: string | null
  // Add other profile fields as needed
}

interface EventBase {
  id: string
  title: string
  description: string | null
  eventDate: string | Date
  startTime: string | Date
  endTime?: string | Date | null
  ticketPrice: number  // Already converted from Decimal
  maxCapacity?: number | null
  currentRegistrations: number
  eventType: string
  ageRestriction: number
  imageUrl?: string | null
  ticketTypes?: Array<{
    id: string
    name: string
    description?: string | null
    price: number
    maxQuantity?: number | null
    soldCount: number
  }>
  club: Club
  isAcceptingResponses?: boolean
  // Add other event fields as needed
}

type Event = EventBase;

interface ClubWithOwner extends Omit<Club, 'ownerId'> {
  ownerId: string;
}

interface EventWithClub extends Omit<Event, 'club' | 'eventDate'> {
  club: ClubWithOwner;
  eventDate: string | Date;
}

interface EventDetailsProps {
  event: Event
  existingTicket: Ticket | null
  userProfile: UserProfile | null
}

export default function EventDetails({ event: initialEvent, existingTicket, userProfile }: EventDetailsProps) {
  const [showRegistration, setShowRegistration] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [event, setEvent] = useState<EventWithClub>(initialEvent as EventWithClub)
  const { data: session } = useSession()
  const router = useRouter()

  const isOwner = session?.user?.id === event.club.ownerId

  const handleUpdateEvent = (updatedEvent: Event) => {
    setEvent(prev => ({
      ...prev,
      ...updatedEvent,
      eventDate: typeof updatedEvent.eventDate === 'string' ? new Date(updatedEvent.eventDate) : updatedEvent.eventDate,
      startTime: typeof updatedEvent.startTime === 'string' ? new Date(updatedEvent.startTime) : updatedEvent.startTime,
      endTime: updatedEvent.endTime ? (typeof updatedEvent.endTime === 'string' ? new Date(updatedEvent.endTime) : updatedEvent.endTime) : null,
      club: prev.club
    }))
    setIsEditing(false)
  }

  const handleDeleteEvent = async () => {
    if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete event')
      }

      toast.success('Event deleted successfully')
      router.push('/dashboard/events')
    } catch (error) {
      console.error('Error deleting event:', error)
      toast.error('Failed to delete event. Please try again.')
    }
  }

  const formatDate = (date: string | Date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  }

  const formatTime = (time: string | Date) => {
    if (time instanceof Date) {
      return time.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }
    
    // Handle time strings (HH:MM:SS)
    const [hours, minutes] = time.split(':');
    const date = new Date();
    date.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0);
    
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }

  const isEventPast = new Date(event.eventDate) < new Date()
  const isEventToday = new Date(event.eventDate).toDateString() === new Date().toDateString()

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <Link href="/dashboard/events" className="flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Events
        </Link>
        
        {isOwner && !isEditing && (
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1"
            >
              <Pencil className="w-4 h-4" />
              Edit
            </Button>
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={handleDeleteEvent}
              className="flex items-center gap-1"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {isEditing ? (
        <Card className="p-6 bg-white/5 border-purple-500/20 backdrop-blur-sm mb-8">
          <EditEventForm 
            event={{
              ...event,
              eventDate: event.eventDate instanceof Date ? event.eventDate.toISOString() : event.eventDate,
              startTime: event.startTime,
              endTime: event.endTime || null
            }}
            onCancel={() => setIsEditing(false)} 
            onSuccess={handleUpdateEvent}
          />
        </Card>
      ) : (
        <div>
          {/* Event Header */}
          <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm mb-8 overflow-hidden">
            <div className="relative h-64 md:h-80">
              {event.imageUrl && (
                <Image
                  src={event.imageUrl}
                  alt={event.title}
                  fill
                  className="object-cover"
                />
              )}
              {/* Event Info Overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <div className="flex items-center gap-2 mb-2">
                  {event.club.logoUrl && (
                    <Image
                      src={event.club.logoUrl}
                      alt={event.club.name}
                      width={32}
                      height={32}
                      className="rounded-full"
                    />
                  )}
                  <span className="text-purple-400 font-medium">{event.club.name}</span>
                  {event.club.isVerified && <Star className="w-4 h-4 text-yellow-400" />}
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{event.title}</h1>
                <div className="flex flex-wrap items-center gap-4 text-gray-300">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>{formatDate(event.eventDate)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>{formatTime(event.startTime)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4" />
                    <span className="text-green-400 font-semibold">
                      {event.ticketTypes && event.ticketTypes.length > 0 
                        ? `From ₹${Math.min(...event.ticketTypes.map(tt => tt.price))}`
                        : `₹${event.ticketPrice}`
                      }
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="absolute top-4 right-4 flex gap-2">
                <Button size="sm" variant="ghost" className="bg-black/50 backdrop-blur-sm hover:bg-black/70 text-white">
                  <Heart className="w-4 h-4" />
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="bg-black/50 backdrop-blur-sm hover:bg-black/70 text-white"
                  onClick={async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    // Ensure we're in a browser environment
                    if (typeof window === 'undefined') return;
                    
                    const shareData = {
                      title: event.title,
                      text: `Check out ${event.title} at ${event.club.name} on ${formatDate(event.eventDate)}`,
                      url: window.location.href,
                    };

                    // Function to handle copying to clipboard
                    const copyToClipboard = async (text: string) => {
                      try {
                        // Try modern clipboard API first
                        if (navigator.clipboard) {
                          await navigator.clipboard.writeText(text);
                          return true;
                        }
                        
                        // Fallback for older browsers
                        const textArea = document.createElement('textarea');
                        textArea.value = text;
                        textArea.style.position = 'fixed';
                        textArea.style.left = '0';
                        textArea.style.top = '0';
                        textArea.style.opacity = '0';
                        document.body.appendChild(textArea);
                        textArea.focus();
                        textArea.select();
                        
                        try {
                          const successful = document.execCommand('copy');
                          if (!successful) throw new Error('Copy command failed');
                          return true;
                        } finally {
                          document.body.removeChild(textArea);
                        }
                      } catch (err) {
                        console.error('Failed to copy:', err);
                        return false;
                      }
                    };

                    try {
                      // Try Web Share API first (mobile)
                      if (navigator.share) {
                        await navigator.share(shareData);
                      } else {
                        // Fallback to clipboard copy
                        const success = await copyToClipboard(shareData.url);
                        if (success) {
                          toast.success('Link copied to clipboard!');
                        } else {
                          // If clipboard fails, show the URL for manual copy
                          toast(
                            <div className="flex flex-col space-y-2">
                              <span>Could not copy automatically. Please copy this link:</span>
                              <div className="flex items-center bg-gray-800 p-2 rounded">
                                <code className="text-sm break-all">{shareData.url}</code>
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  className="ml-2"
                                  onClick={() => copyToClipboard(shareData.url).then(success => {
                                    if (success) {
                                      toast.success('Link copied!');
                                    }
                                  })}
                                >
                                  Copy
                                </Button>
                              </div>
                            </div>,
                            { duration: 10000 }
                          );
                        }
                      }
                    } catch (err: unknown) {
                      // Only show error if it's not a user cancellation
                      if (!(err instanceof Error) || err.name !== 'AbortError') {
                        console.error('Error sharing:', err);
                        toast.error('Failed to share. Please try again.');
                      }
                    }
                  }}
                  aria-label="Share event"
                  title="Share this event"
                >
                  <Share2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="md:col-span-2 space-y-6">
              {/* Description */}
              <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white">About This Event</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 leading-relaxed">{event.description}</p>
                </CardContent>
              </Card>

              {/* Event Details */}
              <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white">Event Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3">
                      <Calendar className="w-5 h-5 text-purple-400" />
                      <div>
                        <p className="text-sm text-gray-400">Date</p>
                        <p className="text-white font-medium">{formatDate(event.eventDate)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Clock className="w-5 h-5 text-purple-400" />
                      <div>
                        <p className="text-sm text-gray-400">Time</p>
                        <p className="text-white font-medium">{formatTime(event.startTime)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-purple-400" />
                      <div>
                        <p className="text-sm text-gray-400">Venue</p>
                        <p className="text-white font-medium">{event.club.name}</p>
                        <p className="text-sm text-gray-400">{event.club.location}</p>
                      </div>
                    </div>
                    
                  </div>

                  {event.club.musicGenres && event.club.musicGenres.length > 0 && (
                    <div className="flex items-center gap-3">
                      <Music className="w-5 h-5 text-purple-400" />
                      <div>
                        <p className="text-sm text-gray-400">Music Genres</p>
                        <p className="text-white font-medium">
                          {event.club.musicGenres.join(', ')}
                        </p>
                      </div>
                    </div>
                  )}

                  {event.ageRestriction && (
                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                      <h4 className="text-white font-medium mb-2">Age Restriction</h4>
                      <p className="text-gray-300">{event.ageRestriction}+ only</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Ticket Card */}
              <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Ticket className="w-5 h-5 text-purple-400" />
                    Ticket Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {event.ticketTypes && event.ticketTypes.length > 0 ? (
                    <div className="space-y-3">
                      <h4 className="text-white font-medium">Ticket Types</h4>
                      {event.ticketTypes.map((ticketType) => (
                        <div key={ticketType.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                          <div>
                            <p className="text-white font-medium">{ticketType.name}</p>
                            {ticketType.description && (
                              <p className="text-gray-400 text-sm">{ticketType.description}</p>
                            )}
                            {ticketType.maxQuantity && (
                              <p className="text-gray-500 text-xs">
                                {ticketType.soldCount}/{ticketType.maxQuantity} sold
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-green-400 font-bold">₹{ticketType.price}</p>
                            {ticketType.maxQuantity && ticketType.soldCount >= ticketType.maxQuantity && (
                              <p className="text-red-400 text-xs">Sold Out</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center">
                      <p className="text-3xl font-bold text-green-400">₹{event.ticketPrice}</p>
                      <p className="text-gray-400">per person</p>
                    </div>
                  )}

                  {existingTicket ? (
                    <div className="space-y-3">
                      <Badge className="w-full justify-center bg-green-500/20 text-green-400 border-green-500/30 py-2">
                        ✓ You have a ticket
                      </Badge>
                      <Link href="/dashboard/tickets">
                        <Button className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700">
                          View My Ticket
                        </Button>
                      </Link>
                    </div>
                  ) : isEventPast ? (
                    <Badge className="w-full justify-center bg-gray-500/20 text-gray-400 border-gray-500/30 py-2">
                      Event has ended
                    </Badge>
                  ) : (
                    <div className="space-y-3">
                      {isEventToday && (
                        <Badge className="w-full justify-center bg-red-500/20 text-red-400 border-red-500/30 py-2">
                          Event is today!
                        </Badge>
                      )}
                      <Button
                        onClick={() => setShowRegistration(true)}
                        className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white transition-all duration-300 transform hover:scale-105"
                      >
                        <Ticket className="w-4 h-4 mr-2" />
                        Get Ticket
                      </Button>
                    </div>
                  )}

                  <div className="text-xs text-gray-400 text-center">
                    <p>• Tickets are non-refundable</p>
                    <p>• Valid ID required at entry</p>
                    <p>• No outside food or drinks</p>
                  </div>
                </CardContent>
              </Card>

              {/* Club Info */}
              <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-white">Venue Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    {event.club.logoUrl && (
                      <Image
                        src={event.club.logoUrl}
                        alt={event.club.name}
                        width={48}
                        height={48}
                        className="rounded-full"
                      />
                    )}
                    <div>
                      <h4 className="text-white font-medium">{event.club.name}</h4>
                      {event.club.isVerified && (
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-yellow-400" />
                          <span className="text-xs text-yellow-400">Verified</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-300">
                      <MapPin className="w-4 h-4" />
                      <span>{event.club.location}</span>
                    </div>
                    {event.club.phone && (
                      <a 
                        href={`tel:${event.club.phone.replace(/\D/g, '')}`} 
                        className="flex items-center gap-2 text-gray-300 hover:text-white"
                      >
                        <span>📞</span>
                        <span>{event.club.phone}</span>
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Registration Modal */}
          {showRegistration && (
            <EventRegistration
              event={event}
              userProfile={userProfile}
              onClose={() => setShowRegistration(false)}
            />
          )}
        </div>
      )}
    </div>
  )
}