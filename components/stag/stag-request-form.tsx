"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MapPin, Building2, MessageSquare, Loader2, Plus, Clock, Calendar, Navigation } from "lucide-react"
import { toast } from "sonner"

interface Club {
  id: string
  name: string
  location: string
}

interface Event {
  id: string
  title: string
  description?: string
  eventDate: string
  startTime: string
  club: {
    id: string
    name: string
    location: string
  }
}

interface StagRequestFormProps {
  onRequestCreated: () => void
  setActiveTab: (value: string) => void
}

export function StagRequestForm({ onRequestCreated, setActiveTab }: StagRequestFormProps) {
  const [loading, setLoading] = useState(false)
  const [clubs, setClubs] = useState<Club[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [isDetectingLocation, setIsDetectingLocation] = useState(false)
  const [hasActiveRequest, setHasActiveRequest] = useState(false)
  const [activeRequestMessage, setActiveRequestMessage] = useState("")
  const [formData, setFormData] = useState({
    preferredClubId: "none",
    preferredEventId: "none",
    note: ""
  })

  const SUPPORTED_CITIES = ["Jaipur", "Raipur", "Bhilai"]

  const fetchClubs = useCallback(async (location?: string) => {
    try {
      const url = location ? `/api/clubs?location=${encodeURIComponent(location)}` : '/api/clubs'
      const response = await fetch(url)
      const data = await response.json()
      if (Array.isArray(data)) {
        setClubs(data)
      }
    } catch (error) {
      console.error('Error fetching clubs:', error)
    }
  }, [])

  const fetchEvents = useCallback(async (location?: string) => {
    try {
      const url = location ? `/api/events?location=${encodeURIComponent(location)}` : '/api/events'
      const response = await fetch(url)
      const data = await response.json()
      if (Array.isArray(data)) {
        setEvents(data)
      }
    } catch (error) {
      console.error('Error fetching events:', error)
    }
  }, [])

  useEffect(() => {
    if (selectedLocation) {
      fetchClubs(selectedLocation)
      fetchEvents(selectedLocation)
    } else {
      fetchClubs()
      fetchEvents()
    }
    getUserLocation()
  }, [fetchClubs, fetchEvents, selectedLocation])

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          })
        },
        (error) => {
          console.error("Error getting location:", error)
        }
      )
    }
  }

  const detectUserLocation = async () => {
    setIsDetectingLocation(true);
    if (!navigator.geolocation) {
      console.error("Geolocation is not supported by this browser.");
      toast.error("Geolocation is not supported by this browser.");
      setIsDetectingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
          const data = await response.json();
          let detectedCity = "";
          if (data.localityInfo && data.localityInfo.administrative) {
            // Find a parent administrative area that matches one of our supported cities
            for (const admin of data.localityInfo.administrative) {
              const adminName = admin.name.toLowerCase();
              const matchedCity = SUPPORTED_CITIES.find(supported => adminName.includes(supported.toLowerCase()));
              if (matchedCity) {
                detectedCity = matchedCity; // e.g., 'Jaipur' from 'Jaipur district'
                break;
              }
            }
          }

          // If no match was found in the hierarchy, check the main city/locality fields as a fallback
          if (!detectedCity) {
            const mainLocality = (data.city || data.locality || "").toLowerCase();
            const matchedCity = SUPPORTED_CITIES.find(supported => mainLocality.includes(supported.toLowerCase()));
            if (matchedCity) {
              detectedCity = matchedCity;
            }
          }

          if (detectedCity) {
            setSelectedLocation(detectedCity);
            // Reset club and event selections when location is detected
            setFormData(prev => ({
              ...prev,
              preferredClubId: "none",
              preferredEventId: "none"
            }));
            toast.success(`Location detected: ${detectedCity}`);
          } else {
            toast.error("Your location is not supported. Please select a city manually.");
          }
        } catch (error) {
          console.error("Error fetching city from coordinates:", error);
          toast.error("Failed to detect your location. Please select a city manually.");
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        toast.error("Failed to get your location. Please select a city manually.");
        setIsDetectingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Validate location selection
      if (!selectedLocation) {
        toast.error("Please select your location before creating a request.");
        setLoading(false);
        return;
      }

      const requestData = {
        note: formData.note,
        preferredEventId: formData.preferredEventId && formData.preferredEventId !== "none" ? formData.preferredEventId : undefined,
        preferredClubId: formData.preferredClubId && formData.preferredClubId !== "none" ? formData.preferredClubId : undefined,
        location: selectedLocation,
        latitude: userLocation?.lat,
        longitude: userLocation?.lng
      }

      const response = await fetch('/api/stag/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      })

      const data = await response.json()

      if (data.success) {
        toast.success("Request created successfully !")
        setFormData({ preferredClubId: "none", preferredEventId: "none", note: "" })
        onRequestCreated()
      } else {
        // Check if the error is about having an active request
        if (data.error && data.error.includes("already have an active request")) {
          setHasActiveRequest(true)
          setActiveRequestMessage(data.error)
          toast.error(data.error)
        } else {
          toast.error(data.error || "Failed to create request")
        }
      }
    } catch (error) {
      console.error("Error creating request:", error)
      toast.error("Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Plus className="w-5 h-5 text-pink-400" />
          Create Stag Request
        </CardTitle>
        <p className="text-gray-400">
          Create a request to find a club partner. Your request will be visible for 24 hours.
        </p>
      </CardHeader>
      
      <CardContent>
        {/* Show active request message if user has one */}
        {hasActiveRequest && (
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-blue-400 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-blue-300 font-medium mb-2">Active Request Found</h4>
                <p className="text-blue-200 text-sm mb-3">{activeRequestMessage}</p>
                <div className="flex gap-2">
                  <Button 
                    onClick={() => {
                      // Navigate to My Requests tab
                      setActiveTab("my-requests")
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg"
                  >
                    View My Requests
                  </Button>
                  <Button 
                    onClick={() => setHasActiveRequest(false)}
                    variant="outline"
                    className="border-blue-500/50 text-blue-300 hover:bg-blue-500/10 text-sm px-4 py-2 rounded-lg"
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            {/* Location Selection */}
            <div>
              <Label htmlFor="location" className="text-gray-300">
                Your Location <span className="text-red-400">*</span>
              </Label>
              <div className="flex gap-2">
                <Select
                  value={selectedLocation}
                  onValueChange={(value) => {
                    setSelectedLocation(value)
                    // Reset club and event selections when location changes
                    setFormData(prev => ({
                      ...prev,
                      preferredClubId: "none",
                      preferredEventId: "none"
                    }))
                  }}
                >
                  <SelectTrigger className="bg-white/10 border-purple-500/50 text-white flex-1">
                    <SelectValue placeholder="Select your city" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-gray-700">
                    {SUPPORTED_CITIES.map((city) => (
                      <SelectItem key={city} value={city}>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          <span>{city}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  onClick={detectUserLocation}
                  disabled={isDetectingLocation}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg"
                >
                  {isDetectingLocation ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Navigation className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <p className="text-gray-500 text-xs mt-1">
                Select your city or use GPS to detect it automatically
              </p>
            </div>

            <div>
              <Label htmlFor="preferredClub" className="text-gray-300">
                Preferred Club (Optional)
              </Label>
              <Select
                value={formData.preferredClubId}
                onValueChange={(value) => setFormData(prev => ({ ...prev, preferredClubId: value }))}
              >
                <SelectTrigger className="bg-white/10 border-purple-500/50 text-white">
                  <SelectValue placeholder="Select a club you'd like to visit" />
                </SelectTrigger>
                <SelectContent className="bg-gray-900 border-gray-700">
                  <SelectItem value="none">No preference</SelectItem>
                  {clubs.map((club) => (
                    <SelectItem key={club.id} value={club.id}>
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        <span>{club.name}</span>
                        <span className="text-gray-400 text-sm">- {club.location}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="note" className="text-gray-300">
                Note (Optional)
              </Label>
              <Textarea
                id="note"
                value={formData.note}
                onChange={(e) => setFormData(prev => ({ ...prev, note: e.target.value }))}
                placeholder="Tell potential matches about your plans..."
                className="bg-white/10 border-purple-500/50 text-white placeholder:text-gray-400"
                rows={3}
                maxLength={200}
              />
              <p className="text-gray-500 text-xs mt-1">
                {formData.note.length}/200 characters
              </p>
            </div>

            <div>
              <Label htmlFor="preferredEvent" className="text-gray-300">
                Preferred Event (Optional)
              </Label>
              <Select
                value={formData.preferredEventId}
                onValueChange={(value) => setFormData(prev => ({ ...prev, preferredEventId: value }))}
              >
                <SelectTrigger className="bg-white/10 border-purple-500/50 text-white">
                  <SelectValue placeholder="Select an event you're interested in" />
                </SelectTrigger>
                <SelectContent className="bg-gray-900 border-gray-700">
                  <SelectItem value="none">No preference</SelectItem>
                  {events.map((event) => (
                    <SelectItem key={event.id} value={event.id}>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          <span className="font-medium">{event.title}</span>
                        </div>
                        <div className="text-gray-400 text-xs ml-6">
                          {event.club.name} - {new Date(event.eventDate).toLocaleDateString()} at {event.startTime}
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
            <h4 className="text-yellow-300 font-medium mb-2">Important Notes:</h4>
            <ul className="text-yellow-200 text-sm space-y-1">
              <li>• Your request will expire in 24 hours</li>
              <li>• You can create up to 10 requests per month</li>
              <li>• Be respectful and genuine in your interactions</li>
            </ul>
          </div>

          <Button
            type="submit"
            disabled={loading || hasActiveRequest || !selectedLocation}
            className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating Request...
              </>
            ) : hasActiveRequest ? (
              <>
                <Clock className="w-4 h-4 mr-2" />
                Active Request Exists
              </>
            ) : !selectedLocation ? (
              <>
                <MapPin className="w-4 h-4 mr-2" />
                Select Location First
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Create Request
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}