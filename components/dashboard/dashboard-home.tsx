"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Calendar,
  MapPin,
  Users,
  Search,
  Filter,
  Star,
  Clock,
  Music,
  Ticket,
  User,
  LogOut,
  Bell,
  LogIn,
  Menu,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { signOut } from "next-auth/react"

export interface Club {
  id: string
  name: string
  description: string | null
  location: string
  logoUrl: string | null
  coverImageUrl: string | null
  musicGenres: string[]
  isVerified: boolean
  address: string
  phone: string | null
  email: string | null
  websiteUrl: string | null
  instagramHandle: string | null
  licenseNumber: string | null
  ownerId: string
  createdAt: Date
  updatedAt: Date
  verificationStatus: string
}

export interface Event {
  id: string
  title: string
  description: string | null
  eventDate: Date
  startTime: string
  endTime: string | null
  location?: string
  status: string
  eventType: string
  maxCapacity: number | null
  currentRegistrations: number
  ageRestriction: number
  dressCode: string | null
  musicGenre: string | null
  imageUrl: string | null
  createdAt: Date
  updatedAt: Date
  clubId: string
  club: {
    id: string
    name: string
    description: string | null
    location: string
    address: string
    phone: string | null
    email: string | null
    websiteUrl: string | null
    instagramHandle: string | null
    logoUrl: string | null
    coverImageUrl: string | null
    musicGenres: string[]
    isVerified: boolean
    licenseNumber: string | null
    ownerId: string
    verificationStatus: string
    createdAt: Date
    updatedAt: Date
  }
  ticketTypes: Array<{
    id: string
    name: string
    description: string | null
    price: number | { toNumber: () => number }
    maxQuantity: number | null
    soldCount: number
    isActive: boolean
    eventId: string
    createdAt: Date
    updatedAt: Date
  }>
}

export interface DashboardHomeProps {
  user: any
  profile: any
  events: Event[]
  clubs: Club[]
}

export default function DashboardHome({ user, profile, events, clubs }: DashboardHomeProps) {
  const [activeTab, setActiveTab] = useState<"events" | "clubs">("clubs")
  const [searchQuery, setSearchQuery] = useState("")
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  
  // Debug: Log clubs data
  console.log('All clubs:', clubs)
  console.log('Number of clubs:', clubs?.length)

  const filteredEvents = events.filter(
    (event) =>
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.club.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const filteredClubs = clubs.filter(
    (club) =>
      (club.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (club.location?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (club.description?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (club.musicGenres?.some(genre => 
        genre.toLowerCase().includes(searchQuery.toLowerCase())
      ) || false)
  )

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Background effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-black to-pink-900/20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      {/* Header */}
      <header className="relative z-10 bg-black/50 backdrop-blur-sm border-b border-purple-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3">
              <Image
                src="/stag-it-logo-transparent.png"
                alt="Stag-It"
                width={120}
                height={60}
                priority
                className="opacity-90 hover:opacity-100 transition-opacity duration-300 w-20 sm:w-24 md:w-[120px]"
              />
            </Link>

            {/* Navigation - Mobile */}
            <div className="lg:hidden">
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-300 hover:text-white hover:bg-white/10"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                <Menu className="w-5 h-5" />
              </Button>
            </div>

            {/* Navigation - Desktop */}
            <nav className="hidden lg:flex items-center gap-6">
              <Link 
                href="/dashboard" 
                className={`${!user ? 'text-pink-400' : 'text-gray-300'} hover:text-white transition-colors duration-300`}
              >
                Home
              </Link>
              {user ? (
                <>
                  <Link
                    href="/dashboard/tickets"
                    className="text-gray-300 hover:text-white transition-colors duration-300"
                  >
                    My Tickets
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    className="text-gray-300 hover:text-white transition-colors duration-300"
                  >
                    Profile
                  </Link>
                </>
              ) : (
                <Link
                  href="/auth/login"
                  className="text-gray-300 hover:text-white transition-colors duration-300"
                >
                  Sign In
                </Link>
              )}
            </nav>

            {/* Mobile Menu */}
            {isMenuOpen && (
              <div className="absolute top-16 left-0 w-full bg-black/50 backdrop-blur-sm border-b border-purple-500/20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex flex-col gap-4 py-4">
                    <Link 
                      href="/dashboard" 
                      className={`${!user ? 'text-pink-400' : 'text-gray-300'} hover:text-white transition-colors duration-300`}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Home
                    </Link>
                    {user ? (
                      <>
                        <Link
                          href="/dashboard/tickets"
                          className="text-gray-300 hover:text-white transition-colors duration-300"
                          onClick={() => setIsMenuOpen(false)}
                        >
                          My Tickets
                        </Link>
                        <Link
                          href="/dashboard/profile"
                          className="text-gray-300 hover:text-white transition-colors duration-300"
                          onClick={() => setIsMenuOpen(false)}
                        >
                          Profile
                        </Link>
                      </>
                    ) : (
                      <Link
                        href="/auth/login"
                        className="text-gray-300 hover:text-white transition-colors duration-300"
                        onClick={() => setIsMenuOpen(false)}
                      >
                        Sign In
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* User menu */}
            <div className="flex items-center gap-2 sm:gap-4">
              {user ? (
                <>
                  <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-white/10 p-2">
                    <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                  </Button>
                  <Link href="/dashboard/profile">
                    <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-white/10 p-2">
                      <User className="w-4 h-4 sm:w-5 sm:h-5" />
                    </Button>
                  </Link>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await signOut({ callbackUrl: '/' });
                    }}
                  >
                    <Button
                      type="submit"
                      variant="ghost"
                      size="sm"
                      className="text-gray-300 hover:text-red-400 hover:bg-red-500/10 p-2"
                    >
                      <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
                    </Button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/auth/login">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-gray-300 hover:text-white hover:bg-white/10 text-xs sm:text-sm px-2 sm:px-3"
                    >
                      <LogIn className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      <span className="hidden sm:inline">Sign In</span>
                    </Button>
                  </Link>
                  <Link href="/auth/signup">
                    <Button className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white text-xs sm:text-sm px-2 sm:px-4">
                      <span className="hidden sm:inline">Get Started</span>
                      <span className="sm:hidden">Join</span>
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        
        {/* Search and filters */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-center">
            <div className="relative flex-1 max-w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
              <Input
                type="text"
                placeholder="Search events or clubs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 sm:pl-10 bg-white/10 border-purple-500/50 text-white placeholder:text-gray-400 h-10 sm:h-12 rounded-lg backdrop-blur-sm focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20 text-sm sm:text-base"
              />
            </div>
            <Button
              variant="outline"
              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent h-10 sm:h-12 text-sm sm:text-base"
            >
              <Filter className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
              Filters
            </Button>
          </div>
        </div>

        {/* Tab navigation */}
        <div className="mb-6 sm:mb-8">
          {/* Tab navigation - Desktop only */}
          <div className="hidden md:block">
            <div className="flex gap-1 bg-white/5 rounded-lg p-1 w-full sm:w-fit overflow-x-auto">
              <button
                onClick={() => setActiveTab("events")}
                className={`px-4 sm:px-6 py-2 sm:py-3 rounded-md font-medium transition-all duration-300 flex-1 sm:flex-none whitespace-nowrap text-sm sm:text-base ${
                  activeTab === "events"
                    ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg"
                    : "text-gray-400 hover:text-white hover:bg-white/10"
                }`}
              >
                <Calendar className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 inline" />
                Events ({filteredEvents.length})
              </button>
              <button
                onClick={() => setActiveTab("clubs")}
                className={`px-4 sm:px-6 py-2 sm:py-3 rounded-md font-medium transition-all duration-300 flex-1 sm:flex-none whitespace-nowrap text-sm sm:text-base ${
                  activeTab === "clubs"
                    ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg"
                    : "text-gray-400 hover:text-white hover:bg-white/10"
                }`}
              >
                <Users className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 inline" />
                Clubs ({filteredClubs.length})
              </button>
            </div>
          </div>
        </div>

        {/* Content based on active tab */}
        {activeTab === "events" ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Upcoming Events</h2>
              {user && (
                <Link href="/dashboard/events">
                  <Button
                    variant="outline"
                    className="border-pink-500/50 text-pink-400 hover:bg-pink-500/10 hover:border-pink-400 bg-transparent"
                  >
                    View All Events
                  </Button>
                </Link>
              )}
            </div>

            {filteredEvents.length === 0 ? (
              <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
                <CardContent className="p-6 sm:p-12 text-center">
                  <Calendar className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">No events found</h3>
                  <p className="text-gray-400 text-sm sm:text-base">
                    {searchQuery ? "Try adjusting your search terms" : "Check back later for new events"}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {filteredEvents.map((event) => (
                  <Card
                    key={event.id}
                    className="bg-white/5 border-purple-500/20 backdrop-blur-sm hover:bg-white/10 transition-all duration-300 group overflow-hidden"
                  >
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
                            ? `From ₹${Math.min(
                                ...event.ticketTypes
                                  .filter(tt => tt.price !== undefined)
                                  .map(tt => typeof tt.price === 'number' ? tt.price : tt.price.toNumber())
                              )}`
                            : 'Free'
                          }
                        </span>
                      </div>
                    </div>
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center gap-2 mb-2">
                        {event.club.logoUrl && (
                          <Image
                            src={event.club.logoUrl || "/placeholder.svg"}
                            alt={event.club.name}
                            width={20}
                            height={20}
                            className="rounded-full sm:w-6 sm:h-6"
                          />
                        )}
                        <span className="text-xs sm:text-sm text-purple-400 font-medium">{event.club.name}</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold text-white mb-2 group-hover:text-pink-300 transition-colors duration-300">
                        {event.title}
                      </h3>
                      <div className="space-y-1 sm:space-y-2 mb-3 sm:mb-4">
                        <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-400">
                          <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span>{new Date(event.eventDate).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-400">
                          <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span>{event.startTime}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-400">
                          <MapPin className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span className="truncate">{event.location || event.club.location}</span>
                        </div>
                        {event.club.musicGenres && event.club.musicGenres.length > 0 && (
                          <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-400">
                            <Music className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span>{event.club.musicGenres[0]}</span>
                            {event.club.musicGenres.length > 1 && (
                              <span className="text-xs">+{event.club.musicGenres.length - 1} more</span>
                            )}
                          </div>
                        )}
                      </div>
                      {user ? (
                        <Link href={`/dashboard/events/${event.id}`}>
                          <Button className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white transition-all duration-300 transform hover:scale-105 text-sm sm:text-base h-9 sm:h-10">
                            <Ticket className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                            View Details
                          </Button>
                        </Link>
                      ) : (
                        <Link href="/auth/signup">
                          <Button className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white transition-all duration-300 transform hover:scale-105 text-sm sm:text-base h-9 sm:h-10">
                            <LogIn className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                            Sign Up to Book
                          </Button>
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Partner Clubs</h2>
              {user && (
                <Link href="/dashboard/clubs">
                  <Button
                    variant="outline"
                    className="border-pink-500/50 text-pink-400 hover:bg-pink-500/10 hover:border-pink-400 bg-transparent"
                  >
                    View All Clubs
                  </Button>
                </Link>
              )}
            </div>

            {filteredClubs.length === 0 ? (
              <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
                <CardContent className="p-6 sm:p-12 text-center">
                  <Users className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">No clubs found</h3>
                  <p className="text-gray-400 text-sm sm:text-base">
                    {searchQuery ? "Try adjusting your search terms" : "Check back later for new clubs"}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {filteredClubs.map((club) => (
                  <Card
                    key={club.id}
                    className="bg-white/5 border-purple-500/20 backdrop-blur-sm hover:bg-white/10 transition-all duration-300 group overflow-hidden"
                  >
                    <div className="relative h-32 bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                      {club.coverImageUrl ? (
                        <Image
                          src={club.coverImageUrl || "/placeholder.svg"}
                          alt={club.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <Users className="w-12 h-12 text-purple-400/50" />
                        </div>
                      )}
                      {club.isVerified && (
                        <div className="absolute top-2 right-2 bg-green-500 rounded-full p-1">
                          <Star className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center gap-2 mb-2">
                        {club.logoUrl && (
                          <Image
                            src={club.logoUrl || "/placeholder.svg"}
                            alt={club.name}
                            width={20}
                            height={20}
                            className="rounded-full sm:w-6 sm:h-6"
                          />
                        )}
                        <h3 className="text-base sm:text-lg font-semibold text-white group-hover:text-pink-300 transition-colors duration-300 truncate">
                          {club.name}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-400 mb-3">
                        <MapPin className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                        <span className="truncate">{club.location}</span>
                      </div>
                      {club.musicGenres && club.musicGenres.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {club.musicGenres.slice(0, 2).map((genre) => (
                            <span
                              key={genre}
                              className="px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-full"
                            >
                              {genre}
                            </span>
                          ))}
                        </div>
                      )}
                      {user ? (
                        <Link href={`/dashboard/clubs/${club.id}`}>
                          <Button
                            variant="outline"
                            className="w-full border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent text-sm h-8 sm:h-9"
                          >
                            View Club
                          </Button>
                        </Link>
                      ) : (
                        <Link href="/auth/signup">
                          <Button
                            variant="outline"
                            className="w-full border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent text-sm h-8 sm:h-9"
                          >
                            <LogIn className="w-3 h-3 mr-1" />
                            Sign Up
                          </Button>
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-black/90 backdrop-blur-sm border-t border-purple-500/20 md:hidden z-20">
        <div className="flex">
          <button
            onClick={() => setActiveTab("events")}
            className={`flex-1 py-4 px-6 flex flex-col items-center gap-1 transition-all duration-300 ${
              activeTab === "events"
                ? "text-pink-400 bg-gradient-to-t from-pink-500/10 to-transparent"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Calendar className="w-5 h-5" />
            <span className="text-xs font-medium">Events</span>
            <span className="text-xs opacity-75">({filteredEvents.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("clubs")}
            className={`flex-1 py-4 px-6 flex flex-col items-center gap-1 transition-all duration-300 ${
              activeTab === "clubs"
                ? "text-pink-400 bg-gradient-to-t from-pink-500/10 to-transparent"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Users className="w-5 h-5" />
            <span className="text-xs font-medium">Clubs</span>
            <span className="text-xs opacity-75">({filteredClubs.length})</span>
          </button>
        </div>
      </div>

      <div className="h-20 md:hidden" />
    </div>
  )
}