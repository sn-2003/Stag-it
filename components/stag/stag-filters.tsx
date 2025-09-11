"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Filter, MapPin, Users, Building2, X } from "lucide-react"

interface StagFiltersProps {
  onApplyFilters: (filters: any) => void
  onClose: () => void
  settings: any
}

export function StagFilters({ onApplyFilters, onClose, settings }: StagFiltersProps) {
  const [clubs, setClubs] = useState<any[]>([])
  const [filters, setFilters] = useState({
    maxDistance: settings?.maxDistance || 10,
    minAge: settings?.minAge || 18,
    maxAge: settings?.maxAge || 35,
    clubId: "any"
  })

  const fetchClubs = useCallback(async () => {
    try {
      const response = await fetch('/api/clubs')
      const data = await response.json()
      if (Array.isArray(data)) {
        setClubs(data)
      }
    } catch (error) {
      console.error("Error fetching clubs:", error)
    }
  }, [])

  useEffect(() => {
    fetchClubs()
  }, [fetchClubs])

  const handleApply = () => {
    onApplyFilters(filters)
    onClose()
  }

  const handleReset = () => {
    const resetFilters = {
      maxDistance: settings?.maxDistance || 10,
      minAge: settings?.minAge || 18,
      maxAge: settings?.maxAge || 35,
      clubId: "any"
    }
    setFilters(resetFilters)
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
          {/* Distance Filter */}
          <div className="space-y-3">
            <Label className="text-gray-300 flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Max Distance: {filters.maxDistance} km
            </Label>
            <Slider
              value={[filters.maxDistance]}
              onValueChange={([value]) => 
                setFilters(prev => ({ ...prev, maxDistance: value }))
              }
              max={50}
              min={1}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-400">
              <span>1 km</span>
              <span>50 km</span>
            </div>
          </div>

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
                  setFilters(prev => ({ ...prev, minAge: parseInt(e.target.value) || 18 }))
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
                  setFilters(prev => ({ ...prev, maxAge: parseInt(e.target.value) || 35 }))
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
              onValueChange={(value) => setFilters(prev => ({ ...prev, clubId: value }))}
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