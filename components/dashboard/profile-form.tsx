"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { User, Camera, Save, ArrowLeft, Settings, Music, Heart, Loader2 } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface ProfileFormProps {
  user: {
    id: string
    name?: string | null
    email?: string | null
    image?: string | null
  }
  profile: {
    fullName?: string
    phone?: string | null
    dateOfBirth?: string | null
    gender?: 'MALE' | 'FEMALE' | 'OTHER' | null
    location?: string | null
    bio?: string | null
    interests?: string[]
  }
  preferences: {
    preferredMusicGenres?: string[]
    preferredEventTypes?: string[]
    maxTicketPrice?: number
    preferredLocations?: string[]
  } | null
}

export default function ProfileForm({ user, profile, preferences }: ProfileFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    fullName: profile?.fullName || "",
    phone: profile?.phone || "",
    dateOfBirth: profile?.dateOfBirth?.split('T')[0] || "", // Format date for input[type="date"]
    gender: profile?.gender || "",
    location: profile?.location || "",
    bio: profile?.bio || "",
    interests: profile?.interests || [],
  })

  const [preferencesData, setPreferencesData] = useState({
    preferredMusicGenres: preferences?.preferredMusicGenres || [],
    preferredEventTypes: preferences?.preferredEventTypes || [],
    maxTicketPrice: preferences?.maxTicketPrice || 2000,
    preferredLocations: preferences?.preferredLocations || [],
  })

  // Reset form when profile data changes
  useEffect(() => {
    setFormData({
      fullName: profile?.fullName || "",
      phone: profile?.phone || "",
      dateOfBirth: profile?.dateOfBirth?.split('T')[0] || "",
      gender: profile?.gender || "",
      location: profile?.location || "",
      bio: profile?.bio || "",
      interests: profile?.interests || [],
    })
    setPreferencesData({
      preferredMusicGenres: preferences?.preferredMusicGenres || [],
      preferredEventTypes: preferences?.preferredEventTypes || [],
      maxTicketPrice: preferences?.maxTicketPrice || 2000,
      preferredLocations: preferences?.preferredLocations || [],
    })
  }, [profile, preferences])

  const musicGenres = [
    "Hip-Hop",
    "Electronic",
    "Bollywood",
    "Punjabi",
    "Rock",
    "Pop",
    "Techno",
    "House",
    "Trance",
    "Commercial",
    "Retro",
    "Live Music",
  ]

  const eventTypes = [
    "Party",
    "Live Music",
    "Theme Night",
    "College Fest",
    "Rooftop",
    "Pool Party",
    "Ladies Night",
    "Couple Entry",
    "Open Bar",
  ]

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handlePreferenceChange = (field: string, value: any) => {
    setPreferencesData((prev) => ({ ...prev, [field]: value }))
  }

  const toggleArrayItem = (array: string[], item: string) => {
    return array.includes(item) ? array.filter((i) => i !== item) : [...array, item]
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch("/api/user/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          profile: {
            ...formData,
            // Ensure empty strings are converted to null for optional fields
            phone: formData.phone || null,
            location: formData.location || null,
            bio: formData.bio || null,
          },
          preferences: preferencesData,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile")
      }

      toast.success("Profile updated successfully!")
      
      // Refresh the page to get the latest data
      router.refresh()
    } catch (error) {
      console.error("Error updating profile:", error)
      toast.error(error instanceof Error ? error.message : "Failed to update profile")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
            Profile Settings
          </h1>
          <p className="text-gray-400">Manage your account and preferences</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <User className="w-5 h-5 text-pink-400" />
              Basic Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Profile Picture */}
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="w-20 h-20 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full flex items-center justify-center">
                  {user?.image ? (
                    <Image
                      src={user.image}
                      alt="Profile"
                      width={80}
                      height={80}
                      className="rounded-full object-cover"
                    />
                  ) : (
                    <User className="w-8 h-8 text-purple-400" />
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-pink-500 hover:bg-pink-600 p-0"
                >
                  <Camera className="w-4 h-4" />
                </Button>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">{formData.fullName || "Your Name"}</h3>
                <p className="text-gray-400">{user.email}</p>
              </div>
            </div>

            {/* Form Fields */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-gray-300">
                  Full Name *
                </Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange("fullName", e.target.value)}
                  className="bg-white/10 border-purple-500/50 text-white"
                  placeholder="Enter your full name"
                  required
                  minLength={2}
                  maxLength={100}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-gray-300">
                  Phone Number
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  className="bg-white/10 border-purple-500/50 text-white"
                  placeholder="+91 1234567890"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateOfBirth" className="text-gray-300">
                  Date of Birth
                </Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => handleInputChange("dateOfBirth", e.target.value)}
                  className="bg-white/10 border-purple-500/50 text-white"
                  max={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="gender" className="text-gray-300">
                  Gender
                </Label>
                <select
                  id="gender"
                  value={formData.gender}
                  onChange={(e) => handleInputChange("gender", e.target.value)}
                  className="w-full h-10 px-3 bg-white/10 border border-purple-500/50 text-white rounded-md focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20"
                >
                  <option value="">Select gender</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="location" className="text-gray-300">
                  Location
                </Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => handleInputChange("location", e.target.value)}
                  className="bg-white/10 border-purple-500/50 text-white"
                  placeholder="City, State"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="bio" className="text-gray-300">
                  Bio
                </Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => handleInputChange("bio", e.target.value)}
                  className="bg-white/10 border-purple-500/50 text-white"
                  placeholder="Tell us about yourself..."
                  rows={3}
                />
              </div>
            </div>

          </CardContent>
        </Card>

        {/* Preferences */}
        <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Settings className="w-5 h-5 text-pink-400" />
              Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Music Genres */}
            <div className="space-y-3">
              <Label className="text-gray-300 flex items-center gap-2">
                <Music className="w-4 h-4" />
                Preferred Music Genres
              </Label>
              <div className="flex flex-wrap gap-2">
                {musicGenres.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() =>
                      handlePreferenceChange(
                        "preferredMusicGenres",
                        toggleArrayItem(preferencesData.preferredMusicGenres, genre),
                      )
                    }
                    className={`px-3 py-1 rounded-full text-sm transition-all duration-300 ${
                      preferencesData.preferredMusicGenres.includes(genre)
                        ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white"
                        : "bg-white/10 text-gray-300 hover:bg-white/20"
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>

            {/* Event Types */}
            <div className="space-y-3">
              <Label className="text-gray-300 flex items-center gap-2">
                <Heart className="w-4 h-4" />
                Preferred Event Types
              </Label>
              <div className="flex flex-wrap gap-2">
                {eventTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() =>
                      handlePreferenceChange(
                        "preferredEventTypes",
                        toggleArrayItem(preferencesData.preferredEventTypes, type),
                      )
                    }
                    className={`px-3 py-1 rounded-full text-sm transition-all duration-300 ${
                      preferencesData.preferredEventTypes.includes(type)
                        ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white"
                        : "bg-white/10 text-gray-300 hover:bg-white/20"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Ticket Price */}
            <div className="space-y-2">
              <Label htmlFor="maxTicketPrice" className="text-gray-300">
                Maximum Ticket Price (₹{preferencesData.maxTicketPrice})
              </Label>
              <input
                id="maxTicketPrice"
                type="range"
                min="500"
                max="5000"
                step="100"
                value={preferencesData.maxTicketPrice}
                onChange={(e) => handlePreferenceChange("maxTicketPrice", Number.parseInt(e.target.value))}
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-xs text-gray-400">
                <span>₹500</span>
                <span>₹5000</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button
            type="submit"
            className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
