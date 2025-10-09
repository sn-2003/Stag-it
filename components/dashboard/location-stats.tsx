"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin, TrendingUp, Users, Calendar, Star, Music } from "lucide-react"

interface LocationStatsProps {
  selectedLocation: string
}

interface LocationStats {
  totalClubs: number
  totalEvents: number
  popularGenres: string[]
  avgTicketPrice: number
  topClubs: Array<{
    id: string
    name: string
    eventsCount: number
    isVerified: boolean
  }>
}

export function LocationStats({ selectedLocation }: LocationStatsProps) {
  const [stats, setStats] = useState<LocationStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (selectedLocation) {
      fetchLocationStats()
    }
  }, [selectedLocation])

  const fetchLocationStats = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/dashboard/location-stats?location=${encodeURIComponent(selectedLocation)}`)
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error("Error fetching location stats:", error)
      // Set mock data for demo
      setStats({
        totalClubs: Math.floor(Math.random() * 20) + 5,
        totalEvents: Math.floor(Math.random() * 50) + 10,
        popularGenres: ["Electronic", "Bollywood", "Hip Hop"],
        avgTicketPrice: Math.floor(Math.random() * 1000) + 500,
        topClubs: [
          { id: "1", name: "Club Paradise", eventsCount: 8, isVerified: true },
          { id: "2", name: "Neon Nights", eventsCount: 6, isVerified: true },
          { id: "3", name: "Pulse Club", eventsCount: 4, isVerified: false }
        ]
      })
    } finally {
      setLoading(false)
    }
  }

  if (!selectedLocation) {
    return null
  }

  if (loading) {
    return (
      <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-700 rounded w-3/4"></div>
            <div className="h-4 bg-gray-700 rounded w-1/2"></div>
            <div className="h-4 bg-gray-700 rounded w-2/3"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!stats) {
    return null
  }

  return (
    <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-3 text-white">
          <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
            <MapPin className="h-5 w-5 text-purple-400" />
          </div>
          {selectedLocation} Overview
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-white/5 rounded-xl">
            <div className="text-2xl font-bold text-white">{stats.totalClubs}</div>
            <div className="text-sm text-gray-400">Clubs</div>
          </div>
          <div className="text-center p-3 bg-white/5 rounded-xl">
            <div className="text-2xl font-bold text-white">{stats.totalEvents}</div>
            <div className="text-sm text-gray-400">Events</div>
          </div>
        </div>

        {/* Popular Genres */}
        <div>
          <h4 className="text-white font-medium mb-2 flex items-center gap-2">
            <Music className="w-4 h-4" />
            Popular Genres
          </h4>
          <div className="flex flex-wrap gap-2">
            {stats.popularGenres.map((genre) => (
              <Badge
                key={genre}
                variant="secondary"
                className="bg-purple-600/20 text-purple-300 border-purple-500/30 rounded-full text-xs"
              >
                {genre}
              </Badge>
            ))}
          </div>
        </div>

        {/* Average Ticket Price */}
        <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <span className="text-gray-300 text-sm">Avg. Ticket Price</span>
          </div>
          <span className="text-green-400 font-bold">₹{stats.avgTicketPrice}</span>
        </div>

        {/* Top Clubs */}
        <div>
          <h4 className="text-white font-medium mb-2 flex items-center gap-2">
            <Star className="w-4 h-4" />
            Top Clubs
          </h4>
          <div className="space-y-2">
            {stats.topClubs.slice(0, 3).map((club, index) => (
              <div key={club.id} className="flex items-center justify-between p-2 bg-white/5 rounded-lg hover:bg-white/10 transition-colors duration-300">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {index + 1}
                  </div>
                  <span className="text-white text-sm">{club.name}</span>
                  {club.isVerified && <Star className="w-3 h-3 text-yellow-400 fill-current" />}
                </div>
                <span className="text-gray-400 text-xs">{club.eventsCount} events</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}