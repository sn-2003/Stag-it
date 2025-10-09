"use client"

import { useState, useEffect } from "react"
import { useLocation } from "@/hooks/use-location"
import { useAuthState } from "@/hooks/use-auth-state"
import { LocationSelector } from "@/components/ui/location-selector"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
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
  ArrowRight,
  TrendingUp,
  Sparkles,
  Heart,
  MapPinIcon
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { signOut, useSession } from "next-auth/react"
import { NotificationDropdown } from "@/components/notifications/notification-dropdown"
import NewUserPromptGuide from "./new-user-prompt-guide"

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

export interface Category {
  id: string
  name: string
  description: string | null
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
  categories: Category[]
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

export default function DashboardHome({ user: serverUser, profile: serverProfile, events, clubs }: DashboardHomeProps) {
  const { session, status, isAuthenticated, forceUpdate } = useAuthState()
  const [activeTab, setActiveTab] = useState<"events" | "clubs">("events")
  const [searchQuery, setSearchQuery] = useState("")
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [selectedMusicGenres, setSelectedMusicGenres] = useState<string[]>([])
  const [selectedEventTypes, setSelectedEventTypes] = useState<string[]>([])
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 5000])
  const [showNewUserGuide, setShowNewUserGuide] = useState(false)
  const { selectedLocation, updateLocation, isLoading: locationLoading } = useLocation()

  // Use client-side session state for real-time updates
  const user = session?.user || serverUser
  const profile = session?.user ? serverProfile : null
  const [isSigningOut, setIsSigningOut] = useState(false)

  // Check if user is new and should see the prompt guide
  useEffect(() => {
    if (user && profile) {
      // Check if user has seen the guide before
      const hasSeenGuide = localStorage.getItem('stagit_new_user_guide_seen')
      
      if (!hasSeenGuide) {
        // Check if user is new (created within the last 7 days)
        const userCreatedAt = new Date(profile.createdAt)
        const now = new Date()
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        
        if (userCreatedAt > sevenDaysAgo) {
          setShowNewUserGuide(true)
        }
      }
    }
  }, [user, profile])

  const handleDismissGuide = () => {
    setShowNewUserGuide(false)
    // Mark that user has seen the guide
    localStorage.setItem('stagit_new_user_guide_seen', 'true')
  }
  
  const filteredEvents = events.filter((event) => {
    const matchesSearch = event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.club.name.toLowerCase().includes(searchQuery.toLowerCase())
    
    let matchesLocation = true;
    if (selectedLocation) {
      if (selectedLocation.includes('&')) {
        // Handle combined locations like 'Raipur & Bhilai'
        const locations = selectedLocation.toLowerCase().split('&').map(loc => loc.trim());
        matchesLocation = locations.some(loc => 
          (event.club.location?.toLowerCase() || '').includes(loc)
        );
      } else {
        // Handle single location
        matchesLocation = (event.club.location?.toLowerCase() || '').includes(selectedLocation.toLowerCase());
      }
    }
    
    // Advanced filters
    let matchesMusicGenre = true;
    if (selectedMusicGenres.length > 0 && event.musicGenre) {
      matchesMusicGenre = selectedMusicGenres.some(genre => 
        event.musicGenre?.toLowerCase().includes(genre.toLowerCase())
      );
    }
    
    let matchesEventType = true;
    if (selectedEventTypes.length > 0) {
      matchesEventType = selectedEventTypes.some(type => 
        event.eventType.toLowerCase().includes(type.toLowerCase())
      );
    }
    
    let matchesPrice = true;
    if (event.ticketTypes && event.ticketTypes.length > 0) {
      const minPrice = Math.min(...event.ticketTypes.map(ticket => 
        typeof ticket.price === 'number' ? ticket.price : ticket.price.toNumber()
      ));
      matchesPrice = minPrice >= priceRange[0] && minPrice <= priceRange[1];
    }
    
    return matchesSearch && matchesLocation && matchesMusicGenre && matchesEventType && matchesPrice;
  })

  const filteredClubs = clubs.filter((club) => {
    const matchesSearch = (club.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (club.location?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (club.description?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (club.musicGenres?.some(genre => 
        genre.toLowerCase().includes(searchQuery.toLowerCase())
      ) || false)
    
    let matchesLocation = true;
    if (selectedLocation) {
      if (selectedLocation.includes('&')) {
        // Handle combined locations like 'Raipur & Bhilai'
        const locations = selectedLocation.toLowerCase().split('&').map(loc => loc.trim());
        matchesLocation = locations.some(loc => 
          (club.location?.toLowerCase() || '').includes(loc)
        );
      } else {
        // Handle single location
        matchesLocation = (club.location?.toLowerCase() || '').includes(selectedLocation.toLowerCase());
      }
    }
    
    // Advanced filters for clubs
    let matchesMusicGenre = true;
    if (selectedMusicGenres.length > 0 && club.musicGenres) {
      matchesMusicGenre = selectedMusicGenres.some(genre => 
        club.musicGenres.some(clubGenre => 
          clubGenre.toLowerCase().includes(genre.toLowerCase())
        )
      );
    }
    
    return matchesSearch && matchesLocation && matchesMusicGenre;
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white overflow-hidden">
      {/* New User Prompt Guide */}
      {showNewUserGuide && (
        <NewUserPromptGuide 
          userName={profile?.name} 
          onDismiss={handleDismissGuide} 
        />
      )}

      {/* Advanced Background Effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/20 via-black to-black" />
        <div className="absolute top-0 left-1/4 w-72 h-72 bg-purple-600/10 rounded-full mix-blend-multiply filter blur-xl animate-blob animation-delay-2000" />
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-pink-600/10 rounded-full mix-blend-multiply filter blur-xl animate-blob" />
        <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-blue-600/10 rounded-full mix-blend-multiply filter blur-xl animate-blob animation-delay-4000" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </div>

      {/* Enhanced Header */}
      <header className="relative z-20 bg-black/80 backdrop-blur-xl border-b border-white/10 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo with Glow Effect */}
            <Link href="/" className="flex items-center group">
              <div className="relative">
                <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full blur opacity-35 sm:opacity-50 group-hover:opacity-100 transition-all duration-300 group-hover:animate-pulse-glow" />
                <div className="relative">
                  <img
                    className="h-16 sm:h-20 w-auto transform transition-all duration-300 group-hover:scale-105"
                    src="/stag-it-logo-transparent.png"
                    alt="Stag It Logo"
                  />
                </div>
              </div>
            </Link>

            {/* Mobile Menu Toggle - Only for authenticated users */}
            {isAuthenticated && (
<div className="lg:hidden">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-300 hover:text-white hover:bg-white/10 backdrop-blur-sm"
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </div>
            )}

            {/* Enhanced Navigation */}
            <nav className="hidden lg:flex items-center gap-8">
              <Link 
                href="/dashboard" 
                className="text-white font-medium hover:text-purple-400 transition-colors duration-300 relative group"
              >
                Home
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600 group-hover:w-full transition-all duration-300" />
              </Link>
              <Link 
                href="/about" 
                className="text-gray-300 hover:text-white transition-colors duration-300 relative group"
              >
                About Us
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600 group-hover:w-full transition-all duration-300" />
              </Link>
              {isAuthenticated ? (
                <>
                  <Link
                    href="/dashboard/tickets"
                    className="text-gray-300 hover:text-white transition-colors duration-300 relative group"
                  >
                    My Tickets
                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600 group-hover:w-full transition-all duration-300" />
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    className="text-gray-300 hover:text-white transition-colors duration-300 relative group"
                  >
                    Profile
                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600 group-hover:w-full transition-all duration-300" />
                  </Link>
                  <Link
                    href="/dashboard/stag"
                    className="text-gray-300 hover:text-white transition-colors duration-300 relative group"
                  >
                    Stag Matching
                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600 group-hover:w-full transition-all duration-300" />
                  </Link>
                  {profile?.isClubOwner && (
                    <Link
                      href="/club/dashboard"
                      className="text-gray-300 hover:text-white transition-colors duration-300 relative group flex items-center gap-1"
                    >
                      <span>Club Dashboard</span>
                      <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600 group-hover:w-full transition-all duration-300" />
                    </Link>
                  )}
                </>
              ) : (
                <Link
                  href="/auth/login"
                  className="text-gray-300 hover:text-white transition-colors duration-300 relative group"
                >
                  Sign In
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600 group-hover:w-full transition-all duration-300" />
                </Link>
              )}
            </nav>

            {/* Enhanced User Menu */}
            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <>
                  <NotificationDropdown />
                  <Link href="/dashboard/profile">
                    <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-white/10 backdrop-blur-sm p-2 rounded-xl transition-all duration-300 hover:scale-105">
                      <User className="w-4 h-4" />
                    </Button>
                  </Link>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setIsSigningOut(true);
                      try {
                        await signOut({ 
                          callbackUrl: '/',
                          redirect: true
                        });
                        // Force update the auth state immediately
                        setTimeout(() => {
                          forceUpdate();
                        }, 100);
                      } catch (error) {
                        console.error('Sign out error:', error);
                        setIsSigningOut(false);
                      }
                    }}
                  >
                    <Button
                      type="submit"
                      variant="ghost"
                      size="sm"
                      disabled={isSigningOut}
                      className="text-gray-300 hover:text-red-400 hover:bg-red-500/10 backdrop-blur-sm p-2 rounded-xl transition-all duration-300 hover:scale-105"
                    >
                      {isSigningOut ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-400"></div>
                      ) : (
                        <LogOut className="w-4 h-4" />
                      )}
                    </Button>
                  </form>
                </>
              ) : (
                <Link href="/auth/login">
                  <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-2 rounded-xl font-medium transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-purple-500/25">
                    Sign In
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Enhanced Mobile Menu - Only for authenticated users */}
        {isAuthenticated && isMenuOpen && (
          <div className="lg:hidden absolute top-16 left-0 w-full bg-black/95 backdrop-blur-xl border-b border-white/10 shadow-2xl">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 py-6">
                <Link 
                  href="/dashboard" 
                  className="text-white font-medium hover:text-purple-400 transition-colors duration-300 p-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Home
                </Link>
                <Link 
                  href="/about" 
                  className="text-gray-300 hover:text-white transition-colors duration-300 p-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  About Us
                </Link>
                {isAuthenticated ? (
                  <>
                    <Link
                      href="/dashboard/tickets"
                      className="text-gray-300 hover:text-white transition-colors duration-300 p-2"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      My Tickets
                    </Link>
                    <Link
                      href="/dashboard/profile"
                      className="text-gray-300 hover:text-white transition-colors duration-300 p-2"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Profile
                    </Link>
                    <Link
                      href="/dashboard/stag"
                      className="text-gray-300 hover:text-white transition-colors duration-300 p-2"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Stag Matching
                    </Link>
                    {profile?.isClubOwner && (
                      <Link
                        href="/club/dashboard"
                        className="text-gray-300 hover:text-white transition-colors duration-300 p-2 flex items-center gap-2"
                        onClick={() => setIsMenuOpen(false)}
                      >
                        <Users className="w-4 h-4" />
                        <span>Club Dashboard</span>
                      </Link>
                    )}
                  </>
                ) : (
                  <Link
                    href="/auth/login"
                    className="text-gray-300 hover:text-white transition-colors duration-300 p-2"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Enhanced Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        
        {/* Hero Section */}
        <div className="mb-12 text-center">
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold mb-2 sm:mb-4">
            <span className="bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
              Discover Amazing
            </span>
            <br />
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Club Experiences
            </span>
          </h1>
          
          
          {/* Enhanced Search */}
          <div className="max-w-2xl mx-auto mb-3 sm:mb-8">
            {/* Location Selector */}
            <div className="mb-4">
              <LocationSelector
                selectedLocation={selectedLocation}
                onLocationChange={updateLocation}
                className="max-w-xs mx-auto"
              />
            </div>
            
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/50 to-pink-600/50 rounded-2xl blur-lg group-hover:blur-xl transition-all duration-300" />
              <div className="relative flex items-center bg-black/40 backdrop-blur-xl border border-white/20 rounded-2xl p-2">
                <Search className="absolute left-6 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Search events, clubs, or music genres..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 pr-4 py-3 sm:py-4 bg-transparent border-none text-white placeholder:text-gray-400 text-base sm:text-lg focus:ring-0 focus:outline-none"
                />
                <Button 
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className={`bg-gradient-to-r ${showAdvancedFilters ? 'from-purple-700 to-pink-700' : 'from-purple-600 to-pink-600'} hover:from-purple-700 hover:to-pink-700 text-white px-6 py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105`}
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Filter
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Advanced Filters Section */}
        {showAdvancedFilters && (
          <div className="mb-6 sm:mb-8">
            <Card className="bg-black/40 backdrop-blur-xl border-white/20 rounded-2xl p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Music Genres Filter */}
                <div className="space-y-3">
                  <h3 className="text-white font-medium flex items-center gap-2">
                    <Music className="w-4 h-4 text-purple-400" />
                    Music Genres
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {["Electronic", "Hip Hop", "Rock", "Pop", "Bollywood", "EDM", "House", "Techno"].map((genre) => (
                      <button
                        key={genre}
                        onClick={() => {
                          if (selectedMusicGenres.includes(genre)) {
                            setSelectedMusicGenres(selectedMusicGenres.filter(g => g !== genre))
                          } else {
                            setSelectedMusicGenres([...selectedMusicGenres, genre])
                          }
                        }}
                        className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-200 ${
                          selectedMusicGenres.includes(genre)
                            ? "bg-purple-600 text-white"
                            : "bg-white/10 text-gray-300 hover:bg-white/20"
                        }`}
                      >
                        {genre}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Event Types Filter */}
                <div className="space-y-3">
                  <h3 className="text-white font-medium flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-pink-400" />
                    Event Types
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {["Party", "Concert", "Festival", "Nightclub", "Live Music", "DJ Night", "Theme Night", "Special Event"].map((type) => (
                      <button
                        key={type}
                        onClick={() => {
                          if (selectedEventTypes.includes(type)) {
                            setSelectedEventTypes(selectedEventTypes.filter(t => t !== type))
                          } else {
                            setSelectedEventTypes([...selectedEventTypes, type])
                          }
                        }}
                        className={`px-3 py-1 rounded-full text-sm font-medium transition-all duration-200 ${
                          selectedEventTypes.includes(type)
                            ? "bg-pink-600 text-white"
                            : "bg-white/10 text-gray-300 hover:bg-white/20"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price Range Filter */}
                <div className="space-y-3">
                  <h3 className="text-white font-medium flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-green-400" />
                    Price Range
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>₹{priceRange[0]}</span>
                      <span>₹{priceRange[1]}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="5000"
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                      className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="text-xs text-gray-500 text-center">
                      Maximum ticket price
                    </div>
                  </div>
                </div>
              </div>

              {/* Clear Filters Button */}
              <div className="mt-6 flex justify-center">
                <Button
                  onClick={() => {
                    setSelectedMusicGenres([])
                    setSelectedEventTypes([])
                    setPriceRange([0, 5000])
                  }}
                  variant="outline"
                  className="border-white/20 text-gray-300 hover:bg-white/10 hover:text-white"
                >
                  Clear All Filters
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Enhanced Tab Navigation */}
        <div className="mb-8">
          <div className="flex justify-center">
            <div className="relative bg-black/40 backdrop-blur-xl border border-white/20 rounded-2xl p-2">
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab("events")}
                  className={`relative px-4 sm:px-8 py-3 sm:py-4 rounded-xl font-medium transition-all duration-300 text-sm sm:text-base ${
                    activeTab === "events"
                      ? "text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {activeTab === "events" && (
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl" />
                  )}
                  <span className="relative flex items-center">
                    <Calendar className="w-4 h-4 mr-2" />
                    Events ({filteredEvents.length})
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab("clubs")}
                  className={`relative px-4 sm:px-8 py-3 sm:py-4 rounded-xl font-medium transition-all duration-300 text-sm sm:text-base ${
                    activeTab === "clubs"
                      ? "text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {activeTab === "clubs" && (
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl" />
                  )}
                  <span className="relative flex items-center">
                    <Users className="w-4 h-4 mr-2" />
                    Clubs ({filteredClubs.length})
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Content */}
        {activeTab === "events" ? (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                Trending Events
              </h2>
              <Link href="/events">
                <Button
                  variant="outline"
                  className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent rounded-xl px-6 py-3 transition-all duration-300 hover:scale-105"
                >
                  View All Events
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>

            {filteredEvents.length === 0 ? (
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
                <CardContent className="p-12 text-center">
                  <div className="w-24 h-24 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Calendar className="w-12 h-12 text-purple-400" />
                  </div>
                  <h3 className="text-2xl font-semibold text-white mb-3">
                    {selectedLocation ? `No events found in ${selectedLocation}` : "No events found"}
                  </h3>
                  <p className="text-gray-400 text-lg">
                    {searchQuery || selectedLocation ? "Try adjusting your search or location" : "Check back later for exciting new events"}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
                {filteredEvents.map((event) => (
                  <Card
                    key={event.id}
                    className="group bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl sm:rounded-3xl overflow-hidden hover:bg-black/60 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/25"
                  >
                    <div className="relative aspect-[3/4] sm:aspect-[3/4] overflow-hidden">
                      {event.imageUrl ? (
                        <Image
                          src={event.imageUrl || "/placeholder.svg"}
                          alt={event.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full bg-gradient-to-br from-purple-600/30 to-pink-600/30">
                          <Music className="w-20 h-20 text-white/50" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <div className="absolute top-4 right-4">
                        <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white border-none px-2 sm:px-3 py-0.5 sm:py-1 rounded-full font-medium text-xs sm:text-sm">
                          {(() => {
                            if (event.ticketTypes && event.ticketTypes.length > 0) {
                              const minPrice = Math.min(
                                ...event.ticketTypes
                                  .filter(tt => tt.price !== undefined)
                                  .map(tt => typeof tt.price === 'number' ? tt.price : tt.price.toNumber())
                              );
                              return minPrice === 0 ? 'Free' : `From ₹${minPrice}`;
                            }
                            return 'Free';
                          })()}
                        </Badge>
                      </div>
                      <div className="absolute bottom-4 left-4 flex items-center gap-2">
                        {event.club.logoUrl && (
                          <Image
                            src={event.club.logoUrl || "/placeholder.svg"}
                            alt={event.club.name}
                            width={32}
                            height={32}
                            className="rounded-full border-2 border-white/20"
                          />
                        )}
                        <span className="text-white font-medium">{event.club.name}</span>
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="text-base sm:text-lg md:text-xl font-bold text-white mb-2 sm:mb-3 group-hover:text-purple-300 transition-colors duration-300">
                        {event.title}
                      </h3>
                      <p className="text-gray-400 text-xs sm:text-sm mb-3 sm:mb-4 line-clamp-2">{event.description}</p>
                      <Link href={`/events/${event.id}`}>
                        <Button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl py-2 sm:py-3 text-sm sm:text-base font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/25">
                          <Ticket className="w-4 h-4 mr-2" />
                          View Details
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                Featured Clubs
              </h2>
              <Link href="/clubs">
                <Button
                  variant="outline"
                  className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent rounded-xl px-6 py-3 transition-all duration-300 hover:scale-105"
                >
                  View All Clubs
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>

            {filteredClubs.length === 0 ? (
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
                <CardContent className="p-12 text-center">
                  <div className="w-24 h-24 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Users className="w-12 h-12 text-purple-400" />
                  </div>
                  <h3 className="text-2xl font-semibold text-white mb-3">
                    {selectedLocation ? `No clubs found in ${selectedLocation}` : "No clubs found"}
                  </h3>
                  <p className="text-gray-400 text-lg">
                    {searchQuery || selectedLocation ? "Try adjusting your search or location" : "Discover amazing clubs coming soon"}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredClubs.map((club) => (
                  <Card
                    key={club.id}
                    className="group bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl sm:rounded-3xl overflow-hidden hover:bg-black/60 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/25"
                  >
                    <div className="relative h-48 overflow-hidden">
                      {club.coverImageUrl ? (
                        <Image
                          src={club.coverImageUrl || "/placeholder.svg"}
                          alt={club.name}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-700"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full bg-gradient-to-br from-purple-600/30 to-pink-600/30">
                          <Users className="w-16 h-16 text-white/50" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      {club.isVerified && (
                        <div className="absolute top-4 right-4">
                          <div className="bg-green-500 rounded-full p-2 shadow-lg">
                            <Star className="w-4 h-4 text-white" />
                          </div>
                        </div>
                      )}
                      <div className="absolute bottom-4 left-4 flex items-center gap-2">
                        {club.logoUrl && (
                          <Image
                            src={club.logoUrl || "/placeholder.svg"}
                            alt={club.name}
                            width={32}
                            height={32}
                            className="rounded-full border-2 border-white/20"
                          />
                        )}
                      </div>
                    </div>
                    <CardContent className="p-6">
                      <h3 className="text-lg font-bold text-white mb-2 group-hover:text-purple-300 transition-colors duration-300">
                        {club.name}
                      </h3>
                      <div className="flex items-center gap-2 text-gray-400 mb-3">
                        <MapPin className="w-4 h-4 flex-shrink-0" />
                        <span className="truncate text-sm">{club.location}</span>
                      </div>
                      {club.description && (
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                          {club.description}
                        </p>
                      )}
                      {club.musicGenres && club.musicGenres.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-4">
                          {club.musicGenres.slice(0, 2).map((genre) => (
                            <Badge
                              key={genre}
                              variant="secondary"
                              className="bg-purple-600/20 text-purple-300 border-purple-500/30 rounded-full text-xs"
                            >
                              {genre}
                            </Badge>
                          ))}
                          {club.musicGenres.length > 2 && (
                            <Badge
                              variant="secondary"
                              className="bg-gray-600/20 text-gray-400 border-gray-500/30 rounded-full text-xs"
                            >
                              +{club.musicGenres.length - 2}
                            </Badge>
                          )}
                        </div>
                      )}
                      <Link href={`/club/${club.id}`}>
                        <Button
                          variant="outline"
                          className="w-full border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent rounded-xl py-2 transition-all duration-300 hover:scale-105"
                        >
                          <Heart className="w-4 h-4 mr-2" />
                          Explore Club
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Enhanced Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 lg:hidden z-30">
        <div className="bg-black/90 backdrop-blur-xl border-t border-white/10">
          <div className="flex justify-around">
            <button
              onClick={() => setActiveTab("events")}
              className={`flex-1 py-3 px-4 flex flex-col items-center gap-1 transition-all duration-300 ${
                activeTab === "events"
                  ? "text-purple-400 bg-gradient-to-t from-purple-500/10 to-transparent"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Calendar className="w-5 h-5" />
              <span className="text-xs font-medium">Events</span>
              <span className="text-xs opacity-75">({filteredEvents.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("clubs")}
              className={`flex-1 py-3 px-4 flex flex-col items-center gap-1 transition-all duration-300 ${
                activeTab === "clubs"
                  ? "text-purple-400 bg-gradient-to-t from-purple-500/10 to-transparent"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              <Users className="w-5 h-5" />
              <span className="text-xs font-medium">Clubs</span>
              <span className="text-xs opacity-75">({filteredClubs.length})</span>
            </button>
            <Link href="/dashboard/stag"
              className="flex-1 py-3 px-4 flex flex-col items-center gap-1 transition-all duration-300 text-gray-400 hover:text-white hover:bg-gradient-to-t hover:from-pink-500/10 hover:to-transparent"
            >
              <Heart className="w-5 h-5" />
              <span className="text-xs font-medium">Stag</span>
              <span className="text-xs opacity-75">Match</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Spacer for mobile navigation */}
      <div className="h-20 lg:hidden" />
    </div>
  )
}