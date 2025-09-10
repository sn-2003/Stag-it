"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MapPin, Building2, MessageSquare, Loader2, Plus } from "lucide-react"
import { toast } from "sonner"

interface Club {
  id: string
  name: string
  location: string
}

interface StagRequestFormProps {
  onRequestCreated: () => void
}

export function StagRequestForm({ onRequestCreated }: StagRequestFormProps) {
  const [loading, setLoading] = useState(false)
  const [clubs, setClubs] = useState<Club[]>([])
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [formData, setFormData] = useState({
    preferredClubId: "none",
    note: "",
    location: ""
  })

  useEffect(() => {
    fetchClubs()
    getUserLocation()
  }, [])

  const fetchClubs = async () => {
    try {
      const response = await fetch('/api/clubs')
      const data = await response.json()
      if (Array.isArray(data)) {
        setClubs(data)
      }
    } catch (error) {
      console.error("Error fetching clubs:", error)
    }
  }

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const requestData = {
        ...formData,
        preferredClubId: formData.preferredClubId || undefined,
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
        toast.success("Request created! Girls in your area can now see it.")
        setFormData({ preferredClubId: "none", note: "", location: "" })
        onRequestCreated()
      } else {
        toast.error(data.error || "Failed to create request")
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
          Create a request to find a club partner. Your request will be visible to girls in your area for 24 hours.
        </p>
      </CardHeader>
      
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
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
                placeholder="Tell potential matches about yourself or what you're looking for..."
                className="bg-white/10 border-purple-500/50 text-white placeholder:text-gray-400"
                rows={3}
                maxLength={200}
              />
              <p className="text-gray-500 text-xs mt-1">
                {formData.note.length}/200 characters
              </p>
            </div>

            <div>
              <Label htmlFor="location" className="text-gray-300">
                Location Description (Optional)
              </Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                placeholder="e.g., Near Connaught Place, Downtown area"
                className="bg-white/10 border-purple-500/50 text-white placeholder:text-gray-400"
              />
            </div>
          </div>

          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
            <h4 className="text-yellow-300 font-medium mb-2">Important Notes:</h4>
            <ul className="text-yellow-200 text-sm space-y-1">
              <li>• Your request will expire in 24 hours</li>
              <li>• You can create up to 5 requests per day</li>
              <li>• Only girls can see and respond to your request</li>
              <li>• Be respectful and genuine in your interactions</li>
            </ul>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating Request...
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