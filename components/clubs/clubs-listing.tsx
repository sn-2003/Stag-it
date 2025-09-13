"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { LocationSelector } from "@/components/ui/location-selector"
import { useLocation } from "@/hooks/use-location"
import {
  Users,
  MapPin,
  Search,
  Filter,
  Star,
  Music,
  ArrowLeft,
  Phone,
  Mail,
  Globe,
  Instagram,
  Calendar,
  SlidersHorizontal,
  Grid3X3,
  List,
  Sparkles,
  Heart,
  Eye
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface Club {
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
  capacity: number | null
  createdAt: Date
  _count: {
    events: number
  }
}

interface User {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface ClubsListingProps {
  clubs: Club[];
  user: User | null;
  searchParams?: { search?: string; location?: string; genre?: string };
  search?: string;
  location?: string;
  genre?: string;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    limit: number;
  };
}

const musicGenres = [
  "Electronic", "Hip Hop", "Bollywood", "Rock", "Pop", "Jazz", "Classical", "Reggae", "House", "Techno"
]

export default function ClubsListing({ clubs, user, searchParams = {}, pagination }: ClubsListingProps) {
  const router = useRouter()
  const { selectedLocation, updateLocation } = useLocation()
  const [searchQuery, setSearchQuery] = useState(searchParams.search || "")
  const [showFilters, setShowFilters] = useState(false)
  const [selectedGenres, setSelectedGenres] = useState<string[]>(searchParams.genre ? [searchParams.genre] : [])
  const [sortBy, setSortBy] = useState<string>("name")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")

  const applyFilters = () => {
    return clubs.filter(club => {
      // Search filter
      const matchesSearch = !searchQuery || 
        club.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        club.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        club.location.toLowerCase().includes(searchQuery.toLowerCase())

      // Location filter
      const matchesLocation = !selectedLocation || 
        (selectedLocation.includes('&') 
          ? selectedLocation.split('&').some(loc => 
              club.location.toLowerCase().includes(loc.trim().toLowerCase())
            )
          : club.location.toLowerCase().includes(selectedLocation.toLowerCase()))

      // Genre filter
      const matchesGenre = selectedGenres.length === 0 || 
        selectedGenres.some(genre => 
          club.musicGenres?.some(clubGenre => 
            clubGenre.toLowerCase().includes(genre.toLowerCase())
          )
        )

      return matchesSearch && matchesLocation && matchesGenre
    })
  }

  const sortClubs = (filteredClubs: Club[]) => {
    return [...filteredClubs].sort((a, b) => {
      switch (sortBy) {
        case "events":
          return b._count.events - a._count.events
        case "capacity":
          return (b.capacity || 0) - (a.capacity || 0)
        case "location":
          return a.location.localeCompare(b.location)
        case "name":
        default:
          return a.name.localeCompare(b.name)
      }
    })
  }

  const filteredAndSortedClubs = sortClubs(applyFilters())

  const handleSearch = () => {
    const params = new URLSearchParams()
    if (searchQuery) params.set("search", searchQuery)
    if (selectedLocation) params.set("location", selectedLocation)
    if (selectedGenres.length > 0) params.set("genre", selectedGenres[0])
    router.push(`/clubs?${params.toString()}`)
  }

  const handleLocationChange = (location: string) => {
    updateLocation(location)
    const params = new URLSearchParams()
    if (searchQuery) params.set("search", searchQuery)
    // Always include location in params, even if empty, to clear previous filters
    params.set("location", location || '')
    if (selectedGenres.length > 0) params.set("genre", selectedGenres[0])
    router.push(`/clubs?${params.toString()}`)
  }

  const clearAllFilters = () => {
    setSearchQuery("")
    setSelectedGenres([])
    setSortBy("name")
    updateLocation("")
    // Explicitly clear all URL params
    router.push("/clubs?location=")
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
                Back to {user ? "Dashboard" : "Home"}
              </Button>
            </Link>
          </div>

          

          {/* Location Selector */}
          <div className="mb-6">
            <LocationSelector
              selectedLocation={selectedLocation}
              onLocationChange={handleLocationChange}
              className="max-w-xs mx-auto"
            />
          </div>

          {/* Enhanced Search */}
          <div className="mb-6">
            <div className="relative max-w-2xl mx-auto">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl blur-lg opacity-0 hover:opacity-100 transition-all duration-300" />
              <div className="relative flex items-center bg-black/40 backdrop-blur-xl border border-white/20 rounded-2xl p-2">
                <Search className="absolute left-6 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Search clubs by name, location, or description..."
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

          {/* Filters and View Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <Button
                onClick={() => setShowFilters(!showFilters)}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 transition-all duration-300 hover:scale-105"
              >
                <SlidersHorizontal className="w-4 h-4 mr-2" />
                Filters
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
                <option value="name">Sort by Name</option>
                <option value="events">Sort by Events</option>
                <option value="capacity">Sort by Capacity</option>
                <option value="location">Sort by Location</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-gray-400 text-sm">
                {filteredAndSortedClubs.length} club{filteredAndSortedClubs.length !== 1 ? "s" : ""} found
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

        {/* Clubs Display */}
        {filteredAndSortedClubs.length === 0 ? (
          <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
            <CardContent className="p-12 text-center">
              <div className="w-24 h-24 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users className="w-12 h-12 text-purple-400" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-3">
                {selectedLocation ? `No clubs found in ${selectedLocation}` : "No clubs found"}
              </h3>
              <p className="text-gray-400 text-lg mb-8">
                {searchQuery || selectedLocation ? "Try adjusting your search or location" : "Check back later for new clubs"}
              </p>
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
            ? "grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" 
            : "space-y-4"
          }>
            {filteredAndSortedClubs.map((club) => (
              <Card
                key={club.id}
                className={`group bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden hover:bg-black/60 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/25 ${
                  viewMode === "list" ? "flex flex-row" : ""
                }`}
              >
                <div className={`relative bg-gradient-to-br from-purple-500/20 to-pink-500/20 overflow-hidden ${
                  viewMode === "list" ? "w-48 h-32" : "h-48"
                }`}>
                  {club.coverImageUrl ? (
                    <Image
                      src={club.coverImageUrl}
                      alt={club.name}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Users className="w-16 h-16 text-purple-400/50" />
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
                    {club.logoUrl ? (
                      <Image
                        src={club.logoUrl}
                        alt={club.name}
                        width={32}
                        height={32}
                        className="rounded-full border-2 border-white/20"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-purple-500/20 border-2 border-white/20 flex items-center justify-center">
                        <Star className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>
                </div>

                <CardContent className="p-6 flex-1">
                  <h3 className={`font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors duration-300 line-clamp-2 ${
                    viewMode === "list" ? "text-lg" : "text-xl"
                  }`}>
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
                      {club.musicGenres.slice(0, 3).map((genre) => (
                        <Badge
                          key={genre}
                          variant="secondary"
                          className="bg-purple-600/20 text-purple-300 border-purple-500/30 rounded-full text-xs"
                        >
                          {genre}
                        </Badge>
                      ))}
                      {club.musicGenres.length > 3 && (
                        <Badge
                          variant="secondary"
                          className="bg-gray-600/20 text-gray-400 border-gray-500/30 rounded-full text-xs"
                        >
                          +{club.musicGenres.length - 3}
                        </Badge>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm text-gray-400 mb-4">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>{club._count.events} upcoming events</span>
                    </div>
                    {club.capacity && (
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        <span>{club.capacity} capacity</span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Link href={`/club/${club.id}`} className="flex-1">
                      <Button
                        variant="outline"
                        className="w-full border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 bg-transparent rounded-xl py-2 transition-all duration-300 hover:scale-105"
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View Club
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {pagination && pagination.totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <div className="flex items-center gap-2 bg-black/40 backdrop-blur-xl border border-white/20 rounded-xl p-2">
              <Button
                onClick={() => router.push(`/clubs?page=${pagination.currentPage - 1}&limit=${pagination.limit}`)}
                disabled={pagination.currentPage <= 1}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed px-3 py-2"
              >
                Previous
              </Button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => {
                  let pageNum;
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.currentPage >= pagination.totalPages - 2) {
                    pageNum = pagination.totalPages - 4 + i;
                  } else {
                    pageNum = pagination.currentPage - 2 + i;
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      onClick={() => router.push(`/clubs?page=${pageNum}&limit=${pagination.limit}`)}
                      variant={pageNum === pagination.currentPage ? "default" : "outline"}
                      className={`w-10 h-10 p-0 ${pageNum === pagination.currentPage 
                        ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white" 
                        : "border-white/20 text-white hover:bg-white/10"}`}
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              
              <Button
                onClick={() => router.push(`/clubs?page=${pagination.currentPage + 1}&limit=${pagination.limit}`)}
                disabled={pagination.currentPage >= pagination.totalPages}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed px-3 py-2"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}