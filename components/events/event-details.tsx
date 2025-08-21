"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Calendar,
  MapPin,
  Clock,
  Music,
  Users,
  Star,
  Phone,
  Mail,
  Globe,
  Instagram,
  ArrowLeft,
  Ticket,
  Share2,
  Heart,
  AlertCircle,
  CheckCircle,
  Info,
  Download,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import EventRegistration from "./event-registration"

interface EventDetailsProps {
  event: any
  existingTicket: any
  userProfile: any
}

export default function EventDetails({ event, existingTicket, userProfile }: EventDetailsProps) {
  const [showRegistration, setShowRegistration] = useState(false)
  const [isLiked, setIsLiked] = useState(false)

  const isEventFull = event.max_capacity && event.current_registrations >= event.max_capacity
  const isEventFull = event.maxCapacity && event.currentRegistrations >= event.maxCapacity
  const availabilityPercentage = event.maxCapacity ? (event.currentRegistrations / event.maxCapacity) * 100 : 0

  const getAvailabilityStatus = () => {
    if (isEventFull) return { color: "text-red-400", text: "Sold Out" }
    if (availabilityPercentage >= 90) return { color: "text-yellow-400", text: "Almost Full" }
    if (availabilityPercentage >= 70) return { color: "text-orange-400", text: "Filling Fast" }
    return { color: "text-green-400", text: "Available" }
  }

  const status = getAvailabilityStatus()

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard/events">
          <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Events
          </Button>
        </Link>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Event Hero */}
          <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm overflow-hidden">
            <div className="relative h-64 md:h-80 bg-gradient-to-br from-purple-500/20 to-pink-500/20">
              {event.image_url ? (
                <Image src={event.image_url || "/placeholder.svg"} alt={event.title} fill className="object-cover" />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <Music className="w-24 h-24 text-purple-400/50" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <div className="flex items-center gap-2 mb-2">
                  {event.clubs.logo_url && (
                    <Image
                      src={event.clubs.logo_url || "/placeholder.svg"}
                      alt={event.clubs.name}
                      width={32}
                      height={32}
                      className="rounded-full"
                    />
                  )}
                  <span className="text-purple-300 font-medium">{event.clubs.name}</span>
                  {event.clubs.is_verified && <Star className="w-4 h-4 text-yellow-400" />}
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{event.title}</h1>
                <div className="flex items-center gap-4 text-white/80">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(event.event_date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{event.start_time}</span>
                  </div>
                </div>
              </div>
              <div className="absolute top-4 right-4 flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsLiked(!isLiked)}
                  className={`bg-black/50 backdrop-blur-sm hover:bg-black/70 p-2 h-auto ${
                    isLiked ? "text-pink-400" : "text-white"
                  }`}
                <strong>Date:</strong> {new Date(event.eventDate).toLocaleDateString()}
                  <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
                </Button>
                <strong>Time:</strong> {event.startTime}
                  size="sm"
                  variant="ghost"
                <strong>Venue:</strong> {event.club.name}, {event.club.location}
                >
                  <Share2 className="w-4 h-4" />
                <strong>Price:</strong> ₹{event.ticketPrice}
              </div>
            </div>
          </Card>

          {/* Event Details */}
          <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">Event Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-300 leading-relaxed">{event.description}</p>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-purple-400" />
                    <div>
                      <p className="text-white font-medium">Date</p>
                      <p className="text-gray-400">{new Date(event.event_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-purple-400" />
                    <div>
                      <p className="text-white font-medium">Time</p>
                      <p className="text-gray-400">
                        {event.start_time}
                        {event.end_time && ` - ${event.end_time}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-purple-400" />
                    <div>
                      <p className="text-white font-medium">Location</p>
                      <p className="text-gray-400">{event.clubs.location}</p>
                      {event.clubs.address && <p className="text-gray-500 text-sm">{event.clubs.address}</p>}
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  {event.music_genre && (
                    <div className="flex items-center gap-3">
                      <Music className="w-5 h-5 text-purple-400" />
                      <div>
                        <p className="text-white font-medium">Music Genre</p>
                        <p className="text-gray-400">{event.music_genre}</p>
                      </div>
                    </div>
                  )}
                  {event.dress_code && (
                    <div className="flex items-center gap-3">
                      <Info className="w-5 h-5 text-purple-400" />
                      <div>
                        <p className="text-white font-medium">Dress Code</p>
                        <p className="text-gray-400">{event.dress_code}</p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-purple-400" />
                    <div>
                      <p className="text-white font-medium">Age Restriction</p>
                      <p className="text-gray-400">{event.age_restriction}+ years</p>
                    </div>
                  </div>
                </div>
              </div>

              {event.clubs.music_genres && event.clubs.music_genres.length > 0 && (
                <div>
                  <p className="text-white font-medium mb-2">Music Genres</p>
                  <div className="flex flex-wrap gap-2">
                    {event.clubs.music_genres.map((genre: string) => (
                      <Badge
                        key={genre}
                        variant="secondary"
                        className="bg-purple-500/20 text-purple-300 hover:bg-purple-500/30"
                      >
                        {genre}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Club Information */}
          <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-pink-400" />
                About {event.clubs.name}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {event.clubs.description && <p className="text-gray-300">{event.clubs.description}</p>}

              <div className="grid md:grid-cols-2 gap-4">
                {event.clubs.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-purple-400" />
                    <span className="text-gray-300">{event.clubs.phone}</span>
                  </div>
                )}
                {event.clubs.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-purple-400" />
                    <span className="text-gray-300">{event.clubs.email}</span>
                  </div>
                )}
                {event.clubs.website_url && (
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-purple-400" />
                    <a
                      href={event.clubs.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pink-400 hover:text-pink-300"
                    >
                      Website
                    </a>
                  </div>
                )}
                {event.clubs.instagram_handle && (
                  <div className="flex items-center gap-2">
                    <Instagram className="w-4 h-4 text-purple-400" />
                    <a
                      href={`https://instagram.com/${event.clubs.instagram_handle}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pink-400 hover:text-pink-300"
                    >
                      @{event.clubs.instagram_handle}
                    </a>
                  </div>
                )}
              </div>

              {event.clubs.menu_pdf_url && (
                <div className="pt-4 border-t border-purple-500/20">
                  <Button
                    variant="outline"
                    className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10 bg-transparent"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    View Menu
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Ticket Information */}
          <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">Ticket Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-pink-400 mb-1">₹{event.ticketPrice}</div>
                <p className="text-gray-400">per person</p>
              </div>

              {event.maxCapacity && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">Availability</span>
                    <span className={status.color}>{status.text}</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-pink-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(availabilityPercentage, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 text-center">
                    {event.currentRegistrations} / {event.maxCapacity} registered
                  </p>
                </div>
              )}

              {existingTicket ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-green-400 bg-green-500/10 p-3 rounded-lg">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">You're registered!</span>
                  </div>
                  <Link href="/dashboard/tickets">
                    <Button className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white">
                      <Ticket className="w-4 h-4 mr-2" />
                      View My Ticket
                    </Button>
                  </Link>
                </div>
              ) : (
                <Button
                  onClick={() => setShowRegistration(true)}
                  disabled={isEventFull}
                  className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Ticket className="w-4 h-4 mr-2" />
                  {isEventFull ? "Sold Out" : "Register Now"}
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Quick Info */}
          <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">Quick Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Event Type</span>
                <span className="text-white capitalize">{event.eventType.replace("_", " ").toLowerCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Duration</span>
                <span className="text-white">{event.endTime ? "Multiple hours" : "Check with organizer"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Age Limit</span>
                <span className="text-white">{event.ageRestriction}+</span>
              </div>
              {event.club.capacity && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Venue Capacity</span>
                  <span className="text-white">{event.club.capacity} people</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Registration Modal */}
      {showRegistration && (
        <EventRegistration event={event} userProfile={userProfile} onClose={() => setShowRegistration(false)} />
      )}
    </div>
  )
}
