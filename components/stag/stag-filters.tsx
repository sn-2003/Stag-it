"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Filter, MapPin, Users, Building2, X, Calendar } from "lucide-react"

interface StagFiltersProps {
  onApplyFilters: (filters: any) => void
  onClose: () => void
  settings: any
  location?: string | null
  filters: any
  onFiltersChange: (filters: any) => void
}

export function StagFilters({ onApplyFilters, onClose, settings, location, filters, onFiltersChange }: StagFiltersProps) {
  const [clubs, setClubs] = useState<any[]>([])
  const [events, setEvents] = useState<any[]>([])

  const fetchClubs = useCallback(async () => {
    try {
      const url = location ? `/api/clubs?location=${encodeURIComponent(location)}` : '/api/clubs'
      const response = await fetch(url)
      const data = await response.json()
      if (Array.isArray(data)) {
        setClubs(data)
      }
    } catch (error) {
      console.error("Error fetching clubs:", error)
    }
  }, [location])

  const fetchEvents = useCallback(async () => {
    try {
      const url = location ? `/api/events?location=${encodeURIComponent(location)}` : '/api/events'
      const response = await fetch(url)
      const data = await response.json()
      if (Array.isArray(data)) {
        setEvents(data)
      }
    } catch (error) {
      console.error("Error fetching events:", error)
    }
  }, [location])

  useEffect(() => {
    fetchClubs()
    fetchEvents()
  }, [fetchClubs, fetchEvents])

  const handleApply = () => {
    onApplyFilters(filters)
    onClose()
  }

  const handleReset = () => {
    const resetFilters = {
      minAge: settings?.minAge || 18,
      maxAge: settings?.maxAge || 35,
      clubId: "any",
      eventId: "any"
    }
    onFiltersChange(resetFilters)
    onApplyFilters(resetFilters)
    onClose()
  }

  return (
    <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-pink-400" />
            Filter Requests
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-gray-400 hover:text-white hover:bg-white/10 h-8 w-8 p-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* Age Range Filter */}
          <div className="space-y-3">
            <Label className="text-gray-300 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Age Range
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                min="18"
                max="100"
                value={filters.minAge}
                onChange={(e) => 
                  onFiltersChange({ ...filters, minAge: parseInt(e.target.value) || 18 })
                }
                className="bg-white/10 border-purple-500/50 text-white text-sm"
                placeholder="Min"
              />
              <Input
                type="number"
                min="18"
                max="100"
                value={filters.maxAge}
                onChange={(e) => 
                  onFiltersChange({ ...filters, maxAge: parseInt(e.target.value) || 35 })
                }
                className="bg-white/10 border-purple-500/50 text-white text-sm"
                placeholder="Max"
              />
            </div>
          </div>

          {/* Club Filter */}
          <div className="space-y-3">
            <Label className="text-gray-300 flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Preferred Club
            </Label>
            <Select
              value={filters.clubId}
              onValueChange={(value) => onFiltersChange({ ...filters, clubId: value })}
            >
              <SelectTrigger className="bg-white/10 border-purple-500/50 text-white">
                <SelectValue placeholder="Any club" />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-700">
                <SelectItem value="any">Any club</SelectItem>
                {clubs.map((club) => (
                  <SelectItem key={club.id} value={club.id}>
                    {club.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Event Filter */}
          <div className="space-y-3">
            <Label className="text-gray-300 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Preferred Event
            </Label>
            <Select
              value={filters.eventId || "any"}
              onValueChange={(value) => onFiltersChange({ ...filters, eventId: value })}
            >
              <SelectTrigger className="bg-white/10 border-purple-500/50 text-white">
                <SelectValue placeholder="Any event" />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-700">
                <SelectItem value="any">Any event</SelectItem>
                {events.map((event) => (
                  <SelectItem key={event.id} value={event.id}>
                    {event.title} ({event.club?.name || 'Unknown Club'})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={handleReset}
            variant="outline"
            className="flex-1 border-white/20 text-white hover:bg-white/10"
          >
            Reset
          </Button>
          <Button
            onClick={handleApply}
            className="flex-1 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700"
          >
            Apply Filters
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}