"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { MapPin, Search, Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

interface LocationSelectorProps {
  selectedLocation: string
  onLocationChange: (location: string) => void
  className?: string
}

const POPULAR_CITIES = [
  "All Locations",
  "Jaipur",
  "Raipur & Bhilai"
]

export function LocationSelector({ selectedLocation, onLocationChange, className }: LocationSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [customLocation, setCustomLocation] = useState("")

  const filteredCities = POPULAR_CITIES.filter(city =>
    city.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleLocationSelect = (location: string) => {
    onLocationChange(location === "All Locations" ? "" : location)
    setIsOpen(false)
    setSearchQuery("")
    setCustomLocation("")
  }

  const handleCustomLocationSubmit = () => {
    if (customLocation.trim()) {
      handleLocationSelect(customLocation.trim())
    }
  }

  return (
    <div className={cn("relative", className)}>
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full justify-between bg-black/40 border-white/20 text-white hover:bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 transition-all duration-300"
      >
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-purple-400" />
          <span>{selectedLocation || "All Locations"}</span>
        </div>
        <ChevronDown className={cn("w-4 h-4 transition-transform duration-200", isOpen && "rotate-180")} />
      </Button>

      {isOpen && (
        <Card className="absolute top-full left-0 right-0 z-50 mt-2 bg-black/90 border-white/20 backdrop-blur-xl rounded-2xl overflow-hidden shadow-2xl">
          <CardContent className="p-4">
            {/* Search Input */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Search cities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-400"
              />
            </div>

            {/* Popular Cities */}
            <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
              {filteredCities.map((city) => {
                const isAllLocations = city === "All Locations"
                const isSelected = (isAllLocations && !selectedLocation) || selectedLocation === city
                
                return (
                  <button
                    key={city}
                    onClick={() => handleLocationSelect(city)}
                    className={cn(
                      "w-full text-left px-3 py-2 rounded-lg transition-all duration-200 flex items-center justify-between",
                      isSelected
                        ? "bg-purple-600/20 text-purple-300 border border-purple-500/30"
                        : "text-gray-300 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <span>{city}</span>
                    {isSelected && <Check className="w-4 h-4" />}
                  </button>
                )
              })}
            </div>

            {/* Custom Location */}
            <div className="mt-4 pt-4 border-t border-white/10">
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Enter custom location..."
                  value={customLocation}
                  onChange={(e) => setCustomLocation(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleCustomLocationSubmit()}
                  className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-400"
                />
                <Button
                  onClick={handleCustomLocationSubmit}
                  disabled={!customLocation.trim()}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-4"
                >
                  Add
                </Button>
              </div>
            </div>

            {/* Close Button */}
            <Button
              onClick={() => setIsOpen(false)}
              variant="ghost"
              className="w-full mt-3 text-gray-400 hover:text-white hover:bg-white/10"
            >
              Close
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}