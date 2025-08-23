"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Calendar,
  MapPin,
  Search,
  Filter,
  Star,
  Clock,
  Music,
  Ticket,
  ArrowLeft,
  Users,
  Heart,
  Share2,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface Event {
  id: string
  title: string
  description: string | null
  eventDate: string | Date  // Can be either string or Date
  startTime: string | Date  // Can be either string or Date
  endTime?: string | Date | null  // Can be either string, Date, or null
  ticketPrice: number
  maxCapacity?: number | null
  currentRegistrations: number
  eventType: string
  musicGenre?: string | null
  dressCode?: string | null
  ageRestriction: number
  imageUrl?: string | null
  ticketTypes?: Array<{
    id: string
    name: string
    price: number
    maxQuantity?: number | null
    soldCount: number
  }>
  club: {
    id: string
    name: string
    logoUrl?: string
    location: string
    musicGenres?: string[]
    isVerified: boolean
  }
}

interface EventsListingProps {
  events: Event[]
  preferences: any
  searchParams?: { category?: string; search?: string; location?: string }
}

const eventCategories = [
  { id: "all", name: "All Events", icon: "🎉" },
  { id: "party", name: "Party", icon: "🎊" },
  { id: "live-music", name: "Live Music", icon: "🎵" },
  { id: "theme-night", name: "Theme Night", icon: "🎭" },
  { id: "college-fest", name: "College Fest", icon: "🎓" },
  { id: "rooftop", name: "Rooftop", icon: "🏢" },
  { id: "pool-party", name: "Pool Party", icon: "🏊" },
  { id: "ladies-night", name: "Ladies Night", icon: "💃" },
  { id: "couple-entry", name: "Couple Entry", icon: "💑" },
]

export default function EventsListing({ events, preferences, searchParams = {} }: EventsListingProps) {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState(searchParams.search || "")
  const [selectedCategory, setSelectedCategory] = useState(searchParams.category || "all")
  const [showFilters, setShowFilters] = useState(false)

  const handleSearch = () => {
    const params = new URLSearchParams()
    if (searchQuery) params.set("search", searchQuery)
    if (selectedCategory !== "all") params.set("category", selectedCategory)
    router.push(`/dashboard/events?${params.toString()}`)
  }

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category)
    const params = new URLSearchParams()
    if (searchQuery) params.set("search", searchQuery)
    if (category !== "all") params.set("category", category)
    router.push(`/dashboard/events?${params.toString()}`)
  }

  const getAvailabilityColor = (current: number, max?: number) => {
    if (!max) return "text-green-400"
    const percentage = (current / max) * 100
    if (percentage >= 90) return "text-red-400"
    if (percentage >= 70) return "text-yellow-400"
    return "text-green-400"
  }

  const isRecommended = (event: Event) => {
    if (!preferences) return false
    const matchesGenre = preferences.preferredMusicGenres?.includes(event.musicGenre)
    const matchesPrice = event.ticketPrice <= (preferences.maxTicketPrice || 2000)
    return matchesGenre || matchesPrice
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
            Discover Events
          </h1>
          <p className="text-gray-400">Find your next party experience</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="mb-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              type="text"
              placeholder="Search events..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              className="pl-10 bg-white/10 border-purple-500/50 text-white placeholder:text-gray-400 h-12 rounded-lg backdrop-blur-sm focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20"
            />
          </div>
          <Button
            onClick={handleSearch}
            className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white px-6"
          >
            <Search className="w-4 h-4 mr-2" />
            Search
          </Button>
          <Button
            onClick={() => setShowFilters(!showFilters)}
            variant="outline"
            className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent"
          >
            <Filter className="w-4 h-4 mr-2" />
            Filters
          </Button>
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap gap-2">
          {eventCategories.map((category) => (
            <button
              key={category.id}
              onClick={() => handleCategoryChange(category.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 flex items-center gap-2 ${
                selectedCategory === category.id
                  ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg"
                  : "bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white"
              }`}
            >
              <span>{category.icon}</span>
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      <div className="mb-6">
        <p className="text-gray-400">
          Found {events.length} event{events.length !== 1 ? "s" : ""}
          {selectedCategory !== "all" && ` in ${eventCategories.find((c) => c.id === selectedCategory)?.name}`}
        </p>
      </div>

      {/* Events grid */}
      {events.length === 0 ? (
        <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
          <CardContent className="p-12 text-center">
            <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No events found</h3>
            <p className="text-gray-400 mb-6">Try adjusting your search criteria or check back later</p>
            <Button
              onClick={() => {
                setSearchQuery("")
                setSelectedCategory("all")
                router.push("/dashboard/events")
              }}
              variant="outline"
              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10"
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <Card
              key={event.id}
              className="bg-white/5 border-purple-500/20 backdrop-blur-sm hover:bg-white/10 transition-all duration-300 group overflow-hidden relative"
            >
              {/* Recommended badge */}
              {isRecommended(event) && (
                <div className="absolute top-4 left-4 z-10 bg-gradient-to-r from-pink-500 to-purple-600 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                  <Heart className="w-3 h-3" />
                  Recommended
                </div>
              )}

              <div className="relative h-48 bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                {event.imageUrl ? (
                  <Image
                    src={event.imageUrl || "/placeholder.svg"}
                    alt={event.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Music className="w-16 h-16 text-purple-400/50" />
                  </div>
                )}
                <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
                  <span className="text-pink-400 font-semibold">
                    {event.ticketTypes && event.ticketTypes.length > 0
                      ? `From ₹${Math.min(...event.ticketTypes.map(tt => tt.price))}`
                      : `₹${event.ticketPrice}`
                    }
                  </span>
                </div>
                <div className="absolute bottom-4 right-4">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="bg-black/50 backdrop-blur-sm hover:bg-black/70 text-white p-2 h-auto"
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-2">
                  {event.club.logoUrl && (
                    <Image
                      src={event.club.logoUrl || "/placeholder.svg"}
                      alt={event.club.name}
                      width={24}
                      height={24}
                      className="rounded-full"
                    />
                  )}
                  <span className="text-sm text-purple-400 font-medium">{event.club.name}</span>
                  {event.club.isVerified && <Star className="w-4 h-4 text-yellow-400" />}
                </div>

                <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-pink-300 transition-colors duration-300">
                  {event.title}
                </h3>

                <p className="text-gray-400 text-sm mb-4 line-clamp-2">{event.description}</p>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(event.eventDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <Clock className="w-4 h-4" />
                    <span>
                      {event.startTime instanceof Date ? event.startTime.toLocaleTimeString() : event.startTime}
                      {event.endTime && ` - ${
                        event.endTime instanceof Date ? event.endTime.toLocaleTimeString() : event.endTime
                      }`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <MapPin className="w-4 h-4" />
                    <span>{event.club.location}</span>
                  </div>
                  {event.musicGenre && (
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Music className="w-4 h-4" />
                      <span>{event.musicGenre}</span>
                    </div>
                  )}
                  {event.maxCapacity && (
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span className={getAvailabilityColor(event.currentRegistrations, event.maxCapacity)}>
                        {event.currentRegistrations}/{event.maxCapacity} registered
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Link href={`/dashboard/events/${event.id}`} className="flex-1">
                    <Button className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white transition-all duration-300 transform hover:scale-105">
                      <Ticket className="w-4 h-4 mr-2" />
                      View Details
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
