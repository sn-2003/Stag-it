"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { User, Camera, Save, ArrowLeft, Settings, Music, Heart } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { supabase } from "@/lib/supabase/client"

interface ProfileFormProps {
  user: any
  profile: any
  preferences: any
}

export default function ProfileForm({ user, profile, preferences }: ProfileFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    full_name: profile?.full_name || "",
    phone: profile?.phone || "",
    date_of_birth: profile?.date_of_birth || "",
    gender: profile?.gender || "",
    location: profile?.location || "",
    bio: profile?.bio || "",
    interests: profile?.interests || [],
  })

  const [preferencesData, setPreferencesData] = useState({
    preferred_music_genres: preferences?.preferred_music_genres || [],
    preferred_event_types: preferences?.preferred_event_types || [],
    max_ticket_price: preferences?.max_ticket_price || 2000,
    preferred_locations: preferences?.preferred_locations || [],
  })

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
      // Update user profile
      const { error: profileError } = await supabase.from("users").upsert({
        id: user.id,
        email: user.email,
        ...formData,
        updated_at: new Date().toISOString(),
      })

      if (profileError) throw profileError

      // Update user preferences
      const { error: preferencesError } = await supabase.from("user_preferences").upsert({
        user_id: user.id,
        ...preferencesData,
        updated_at: new Date().toISOString(),
      })

      if (preferencesError) throw preferencesError

      alert("Profile updated successfully!")
    } catch (error) {
      console.error("Error updating profile:", error)
      alert("Failed to update profile. Please try again.")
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
          <CardContent className="space-y-4">
            <div className="flex items-center gap-6 mb-6">
              <div className="relative">
                <div className="w-20 h-20 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full flex items-center justify-center">
                  {profile?.profile_image_url ? (
                    <Image
                      src={profile.profile_image_url || "/placeholder.svg"}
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
                <h3 className="text-lg font-semibold text-white">{formData.full_name || "Your Name"}</h3>
                <p className="text-gray-400">{user.email}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="full_name" className="text-gray-300">
                  Full Name
                </Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => handleInputChange("full_name", e.target.value)}
                  className="bg-white/10 border-purple-500/50 text-white"
                  placeholder="Enter your full name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-gray-300">
                  Phone Number
                </Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  className="bg-white/10 border-purple-500/50 text-white"
                  placeholder="+91 9876543210"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="date_of_birth" className="text-gray-300">
                  Date of Birth
                </Label>
                <Input
                  id="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={(e) => handleInputChange("date_of_birth", e.target.value)}
                  className="bg-white/10 border-purple-500/50 text-white"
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
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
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
                        "preferred_music_genres",
                        toggleArrayItem(preferencesData.preferred_music_genres, genre),
                      )
                    }
                    className={`px-3 py-1 rounded-full text-sm transition-all duration-300 ${
                      preferencesData.preferred_music_genres.includes(genre)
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
                        "preferred_event_types",
                        toggleArrayItem(preferencesData.preferred_event_types, type),
                      )
                    }
                    className={`px-3 py-1 rounded-full text-sm transition-all duration-300 ${
                      preferencesData.preferred_event_types.includes(type)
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
              <Label htmlFor="max_ticket_price" className="text-gray-300">
                Maximum Ticket Price (₹{preferencesData.max_ticket_price})
              </Label>
              <input
                id="max_ticket_price"
                type="range"
                min="500"
                max="5000"
                step="100"
                value={preferencesData.max_ticket_price}
                onChange={(e) => handlePreferenceChange("max_ticket_price", Number.parseInt(e.target.value))}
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
            disabled={isLoading}
            className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white px-8 py-3 transition-all duration-300 transform hover:scale-105"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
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
