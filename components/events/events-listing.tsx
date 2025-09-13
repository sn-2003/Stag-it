"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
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
  TrendingUp,
  Sparkles,
  SlidersHorizontal,
  Grid3X3,
  List
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useLocation } from "@/hooks/use-location"
import { LocationSelector } from "@/components/ui/location-selector"

export interface Event {
  id: string
  title: string
  description: string | null
  eventDate: string | Date
  startTime: string | Date
  endTime?: string | Date | null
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

interface User {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface EventsListingProps {
  events: Event[]
  preferences?: any
  user: User | null
  searchParams?: { category?: string; search?: string; location?: string }
}

const eventCategories = [
  { id: "all", name: "All Events", icon: "🎉", color: "from-purple-500 to-pink-500" },
  { id: "party", name: "Party", icon: "🎊", color: "from-pink-500 to-rose-500" },
  { id: "live-music", name: "Live Music", icon: "🎵", color: "from-blue-500 to-cyan-500" },
  { id: "theme-night", name: "Theme Night", icon: "🎭", color: "from-purple-500 to-violet-500" },
  { id: "college-fest", name: "College Fest", icon: "🎓", color: "from-green-500 to-emerald-500" },
  { id: "rooftop", name: "Rooftop", icon: "🏢", color: "from-orange-500 to-amber-500" },
  { id: "pool-party", name: "Pool Party", icon: "🏊", color: "from-cyan-500 to-blue-500" },
  { id: "ladies-night", name: "Ladies Night", icon: "💃", color: "from-pink-500 to-purple-500" },
  { id: "couple-entry", name: "Couple Entry", icon: "💑", color: "from-red-500 to-pink-500" },
]

const musicGenres = [
  "Electronic", "Hip Hop", "Bollywood", "Rock", "Pop", "Jazz", "Classical", "Reggae"
]

const priceRanges = [
  { label: "Free", min: 0, max: 0 },
  { label: "Under ₹500", min: 0, max: 500 },
  { label: "₹500 - ₹1000", min: 500, max: 1000 },
  { label: "₹1000 - ₹2000", min: 1000, max: 2000 },
  { label: "Above ₹2000", min: 2000, max: Infinity },
]

export default function EventsListing({ 
  events, 
  preferences = {},
  user = null,
  searchParams = { category: '', search: '', location: '' } 
}: EventsListingProps) {
  const router = useRouter()
  const { selectedLocation, updateLocation } = useLocation()
  
  // Sync location from searchParams
  useEffect(() => {
    if (typeof searchParams.location === 'string' && searchParams.location) {
      updateLocation(searchParams.location)
    }
  }, [searchParams.location, updateLocation])
  const [searchQuery, setSearchQuery] = useState(typeof searchParams.search === 'string' ? searchParams.search : '')
  const [selectedCategory, setSelectedCategory] = useState(
    typeof searchParams.category === 'string' && searchParams.category ? searchParams.category : 'all'
  )
  const [showFilters, setShowFilters] = useState(false)
  const [selectedGenres, setSelectedGenres] = useState<string[]>([])
  const [selectedPriceRange, setSelectedPriceRange] = useState<string>("")
  const [dateFilter, setDateFilter] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("date")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")

  const applyFilters = () => {
    return events.filter(event => {
      // Search filter
      const matchesSearch = !searchQuery || 
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.club.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.description?.toLowerCase().includes(searchQuery.toLowerCase())

      // Location filter
      const matchesLocation = !selectedLocation || 
        (selectedLocation.includes('&') 
          ? selectedLocation.split('&').some(loc => 
              event.club.location.toLowerCase().includes(loc.trim().toLowerCase())
            )
          : event.club.location.toLowerCase().includes(selectedLocation.toLowerCase()))

      // Category filter
      const matchesCategory = selectedCategory === "all" || 
        event.eventType.toLowerCase() === selectedCategory.toLowerCase()

      // Genre filter
      const matchesGenre = selectedGenres.length === 0 || 
        selectedGenres.some(genre => 
          event.musicGenre?.toLowerCase().includes(genre.toLowerCase()) ||
          event.club.musicGenres?.some(clubGenre => 
            clubGenre.toLowerCase().includes(genre.toLowerCase())
          )
        )

      // Price filter
      const eventPrice = event.ticketTypes && event.ticketTypes.length > 0 
        ? Math.min(...event.ticketTypes.map(tt => tt.price))
        : event.ticketPrice
      
      let matchesPrice = true
      if (selectedPriceRange) {
        const range = priceRanges.find(r => r.label === selectedPriceRange)
        if (range) {
          matchesPrice = eventPrice >= range.min && eventPrice <= range.max
        }
      }

      // Date filter
      const eventDate = new Date(event.eventDate)
      const now = new Date()
      let matchesDate = true
      
      if (dateFilter === "today") {
        matchesDate = eventDate.toDateString() === now.toDateString()
      } else if (dateFilter === "thisWeek") {
        const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
        matchesDate = eventDate >= now && eventDate <= weekFromNow
      } else if (dateFilter === "thisMonth") {
        const monthFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        matchesDate = eventDate >= now && eventDate <= monthFromNow
      }

      return matchesSearch && matchesLocation && matchesCategory && matchesGenre && matchesPrice && matchesDate
    })
  }

  const sortEvents = (filteredEvents: Event[]) => {
    return [...filteredEvents].sort((a, b) => {
      switch (sortBy) {
        case "price":
          const priceA = a.ticketTypes && a.ticketTypes.length > 0 
            ? Math.min(...a.ticketTypes.map(tt => tt.price))
            : a.ticketPrice
          const priceB = b.ticketTypes && b.ticketTypes.length > 0 
            ? Math.min(...b.ticketTypes.map(tt => tt.price))
            : b.ticketPrice
          return priceA - priceB
        case "popularity":
          return b.currentRegistrations - a.currentRegistrations
        case "name":
          return a.title.localeCompare(b.title)
        case "date":
        default:
          return new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
      }
    })
  }

  const filteredAndSortedEvents = sortEvents(applyFilters())

  const handleSearch = () => {
    const params = new URLSearchParams()
    if (searchQuery) params.set("search", searchQuery)
    if (selectedCategory !== "all") params.set("category", selectedCategory)
    if (selectedLocation) params.set("location", selectedLocation)
    router.push(`/events?${params.toString()}`)
  }

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category)
    const params = new URLSearchParams()
    if (searchQuery) params.set("search", searchQuery)
    if (category !== "all") params.set("category", category)
    if (selectedLocation) params.set("location", selectedLocation)
    router.push(`/events?${params.toString()}`)
  }

  const handleLocationChange = (location: string) => {
    updateLocation(location)
    const params = new URLSearchParams()
    if (searchQuery) params.set("search", searchQuery)
    if (selectedCategory !== "all") params.set("category", selectedCategory)
    if (location) params.set("location", location)
    router.push(`/events?${params.toString()}`)
  }

  const clearAllFilters = () => {
    setSearchQuery("")
    setSelectedCategory("all")
    setSelectedGenres([])
    setSelectedPriceRange("")
    setDateFilter("all")
    setSortBy("date")
    updateLocation("")
    router.push("/events")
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

  const getMinPrice = (event: Event) => {
    if (event.ticketTypes && event.ticketTypes.length > 0) {
      return Math.min(...event.ticketTypes.map(tt => tt.price))
    }
    return event.ticketPrice
  }

  const isEventEnded = (event: Event) => {
    const now = new Date()
    // Create a new date object for the event date
    const eventDate = new Date(event.eventDate)
    
    // If the event date is in the past, it's definitely ended
    if (eventDate < now) return true
    
    // If we have an end time, check if the current time is after the end time
    if (event.endTime) {
      const [hours, minutes] = String(event.endTime).split(':').map(Number)
      const endDateTime = new Date(eventDate)
      endDateTime.setHours(hours, minutes, 0, 0)
      return now > endDateTime
    }
    
    // If no end time, check if the current date is after the event date
    const endOfDay = new Date(eventDate)
    endOfDay.setHours(23, 59, 59, 999)
    return now > endOfDay
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white">
      {/* Advanced Background Effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-black to-black" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-pink-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob" />
        <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-blue-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Enhanced Header */}
        <div className="mb-8">
          {/* Back Button */}
          <div className="mb-4">
            <Link href={user ? "/dashboard" : "/"}>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-300 hover:text-white hover:bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 transition-all duration-300 hover:scale-105"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to {user ? 'Dashboard' : 'Home'}
              </Button>
            </Link>
          </div>

          

          {/* Enhanced Search */}
          <div className="mb-6">
            {/* Location Selector */}
            <div className="mb-4">
              <LocationSelector
                selectedLocation={selectedLocation}
                onLocationChange={handleLocationChange}
                className="max-w-xs mx-auto"
              />
            </div>
            
            <div className="relative max-w-2xl mx-auto">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl blur-lg opacity-0 hover:opacity-100 transition-all duration-300" />
              <div className="relative flex items-center bg-black/40 backdrop-blur-xl border border-white/20 rounded-2xl p-2">
                <Search className="absolute left-6 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Search events, clubs, or genres..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-14 pr-4 py-4 bg-transparent border-none text-white placeholder:text-gray-400 text-lg focus:ring-0 focus:outline-none"
                />
                <Button
                  onClick={handleSearch}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-3 rounded-xl transition-all duration-300 hover:scale-105"
                >
                  Search
                </Button>
              </div>
            </div>
          </div>

          {/* Category Filters - Hidden but kept in code */}
          <div style={{ display: 'none' }}>
            <div className="relative mb-6">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-slate-950 to-transparent z-10 pointer-events-none" />
                <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-slate-950 to-transparent z-10 pointer-events-none" />
                <div className="overflow-x-auto scrollbar-hide pb-3">
                  <div className="inline-flex space-x-3 min-w-max px-4">
                    {eventCategories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => handleCategoryChange(category.id)}
                      className={`px-5 py-2.5 rounded-2xl text-sm font-medium whitespace-nowrap transition-all duration-300 flex items-center gap-2 backdrop-blur-sm ${
                        selectedCategory === category.id
                          ? `bg-gradient-to-r ${category.color} text-white shadow-lg`
                          : "bg-black/40 text-gray-300 hover:bg-white/20 hover:text-white border border-white/10"
                      }`}
                    >
                      <span className="text-lg">{category.icon}</span>
                      {category.name}
                    </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filters and View Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <Button
                onClick={() => setShowFilters(!showFilters)}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 transition-all duration-300 hover:scale-105"
              >
                <SlidersHorizontal className="w-4 h-4 mr-2" />
                Advanced Filters
              </Button>
              {selectedLocation && (
                <div className="flex items-center gap-2 px-3 py-2 bg-purple-500/20 border border-purple-500/30 rounded-xl text-purple-300 text-sm">
                  <MapPin className="w-4 h-4" />
                  <span>{selectedLocation}</span>
                </div>
              )}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-black/40 backdrop-blur-xl border border-white/20 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-purple-400"
              >
                <option value="date">Sort by Date</option>
                <option value="price">Sort by Price</option>
                <option value="popularity">Sort by Popularity</option>
                <option value="name">Sort by Name</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-gray-400 text-sm">
                {filteredAndSortedEvents.length} event{filteredAndSortedEvents.length !== 1 ? "s" : ""} found
              </span>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => setViewMode("grid")}
                  variant={viewMode === "grid" ? "default" : "outline"}
                  size="sm"
                  className="p-2 rounded-lg transition-all duration-300"
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  onClick={() => setViewMode("list")}
                  variant={viewMode === "list" ? "default" : "outline"}
                  size="sm"
                  className="p-2 rounded-lg transition-all duration-300"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Advanced Filters Panel */}
          {showFilters && (
            <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden mb-6 animate-slide-up">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Genre Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Music Genre</label>
                    <div className="space-y-2 max-h-32 overflow-y-auto custom-scrollbar">
                      {musicGenres.map((genre) => (
                        <label key={genre} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedGenres.includes(genre)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedGenres([...selectedGenres, genre])
                              } else {
                                setSelectedGenres(selectedGenres.filter(g => g !== genre))
                              }
                            }}
                            className="rounded border-gray-600 text-purple-600 focus:ring-purple-600 focus:ring-offset-0"
                          />
                          <span className="text-sm text-gray-300">{genre}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Price Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Price Range</label>
                    <select
                      value={selectedPriceRange}
                      onChange={(e) => setSelectedPriceRange(e.target.value)}
                      className="w-full bg-black/40 border border-white/20 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-purple-400"
                    >
                      <option value="">All Prices</option>
                      {priceRanges.map((range) => (
                        <option key={range.label} value={range.label}>
                          {range.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Date Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Date</label>
                    <select
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className="w-full bg-black/40 border border-white/20 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-purple-400"
                    >
                      <option value="all">All Dates</option>
                      <option value="today">Today</option>
                      <option value="thisWeek">This Week</option>
                      <option value="thisMonth">This Month</option>
                    </select>
                  </div>

                  {/* Clear Filters */}
                  <div className="flex items-end">
                    <Button
                      onClick={clearAllFilters}
                      variant="outline"
                      className="w-full border-white/20 text-white hover:bg-white/10 rounded-lg transition-all duration-300"
                    >
                      Clear All Filters
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Events Display */}
        {filteredAndSortedEvents.length === 0 ? (
          <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
            <CardContent className="p-12 text-center">
              <div className="w-24 h-24 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Calendar className="w-12 h-12 text-purple-400" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-3">No events found</h3>
              <p className="text-gray-400 text-lg mb-8">Try adjusting your search criteria or check back later for new events</p>
              <Button
                onClick={clearAllFilters}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-purple-500/25"
              >
                <Filter className="w-4 h-4 mr-2" />
                Clear All Filters
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className={viewMode === "grid" 
            ? "grid md:grid-cols-2 lg:grid-cols-3 gap-6" 
            : "space-y-4"
          }>
            {filteredAndSortedEvents.map((event) => (
              <Card
                key={event.id}
                className={`group bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden hover:bg-black/60 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/25 ${
                  viewMode === "list" ? "flex flex-row" : ""
                }`}
              >
                {/* Event status badges */}
                {isEventEnded(event) ? (
                  <div className="absolute top-4 left-4 z-10 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 backdrop-blur-sm">
                    <Clock className="w-3 h-3" />
                    Ended
                  </div>
                ) : isRecommended(event) && (
                  <div className="absolute top-4 left-4 z-10 bg-gradient-to-r from-pink-500 to-purple-600 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 backdrop-blur-sm">
                    <Heart className="w-3 h-3" />
                    Recommended
                  </div>
                )}
                <div className={`relative bg-gradient-to-br from-purple-500/20 to-pink-500/20 overflow-hidden ${
                  viewMode === "list" ? "w-48 h-32" : "h-48"
                }`}>
                  {event.imageUrl ? (
                    <Image
                      src={event.imageUrl || "/placeholder.svg"}
                      alt={event.title}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Music className="w-16 h-16 text-purple-400/50" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  
                  <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
                    <span className="text-pink-400 font-semibold text-sm">
                      {getMinPrice(event) === 0 ? 'Free' : `From ₹${getMinPrice(event)}`}
                    </span>
                  </div>

                  <div className="absolute bottom-4 right-4">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="bg-black/50 backdrop-blur-sm hover:bg-black/70 text-white p-2 h-auto rounded-lg transition-all duration-300"
                      onClick={async (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        
                        // Fetch the event image if available
                        const files: File[] = [];
                        if (event.imageUrl) {
                          try {
                            const response = await fetch(event.imageUrl);
                            const blob = await response.blob();
                            const file = new File([blob], 'event-image.jpg', { type: blob.type });
                            files.push(file);
                          } catch (error) {
                            console.error('Error fetching event image:', error);
                          }
                        }

                        const shareData: any = {
                          title: event.title,
                          text: `Check out ${event.title} at ${event.club.name} on ${new Date(event.eventDate).toLocaleDateString()}`,
                          url: `${window.location.origin}/events/${event.id}`,
                        };
                        
                        // Add files to share data if available (some browsers support this)
                        if (files.length > 0 && navigator.canShare && navigator.canShare({ files })) {
                          shareData.files = files;
                        }

                        // Function to copy text to clipboard
                        const copyToClipboard = async (text: string) => {
                          try {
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
                              return successful;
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
                              alert('Link copied to clipboard!');
                            } else {
                              alert('Could not copy automatically. Please copy this link: ' + shareData.url);
                            }
                          }
                        } catch (err) {
                          console.error('Error sharing:', err);
                          // If sharing fails, try to copy to clipboard
                          await copyToClipboard(shareData.url);
                          alert('Link copied to clipboard!');
                        }
                      }}
                      title="Share this event"
                      aria-label="Share this event"
                    >
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="absolute bottom-4 left-4 flex items-center gap-2">
                    {event.club.logoUrl ? (
                      <Image
                        src={event.club.logoUrl || "/placeholder.svg"}
                        alt={event.club.name}
                        width={24}
                        height={24}
                        className="rounded-full border border-white/20"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-purple-500/20 border border-white/20 flex items-center justify-center">
                        <Star className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <span className="text-white text-sm font-medium">{event.club.name}</span>
                    {event.club.isVerified && <Star className="w-4 h-4 text-yellow-400 fill-current" />}
                  </div>
                </div>

                <CardContent className="p-6 flex-1">
                  <h3 className={`font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors duration-300 line-clamp-2 ${
                    viewMode === "list" ? "text-lg" : "text-xl"
                  }`}>
                    {event.title}
                  </h3>

                  <p className="text-gray-400 text-sm mb-4 line-clamp-2">{event.description}</p>

                  <div className={`space-y-2 mb-4 ${viewMode === "list" ? "grid grid-cols-2 gap-2" : ""}`}>
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(event.eventDate).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Clock className="w-4 h-4" />
                      <span>
                        {typeof event.startTime === 'string' ? event.startTime : event.startTime.toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <MapPin className="w-4 h-4" />
                      <span className="truncate">{event.club.location}</span>
                    </div>
                    {event.musicGenre && (
                      <div className="flex items-center gap-2 text-sm text-gray-400">
                        <Music className="w-4 h-4" />
                        <span>{event.musicGenre}</span>
                      </div>
                    )}
                    
                  </div>

                  <div className="flex gap-2">
                    <Link href={`/events/${event.id}`} className="flex-1">
                      <Button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-purple-500/25">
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
    </div>
  )
}
