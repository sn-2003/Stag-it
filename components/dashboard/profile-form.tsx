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
import { User, Camera, Save, ArrowLeft, Settings, Music, Heart, Loader2, Trash2, Sparkles, MessageSquare, GripVertical } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { Reorder, motion, AnimatePresence } from "framer-motion"
import { useIsMobile } from "@/hooks/use-mobile"
import { LocationSelector } from "@/components/ui/location-selector"

interface Photo {
  id: string
  url: string
  order: number
}

interface Characteristics {
  height?: string
  lookingFor: string[]
  [key: string]: any // Allow other properties
}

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
    characteristics?: Record<string, any> | null
    prompts?: Record<string, any> | null
    photos?: Photo[]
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
  const [photos, setPhotos] = useState<Photo[]>(profile?.photos || [])
  const [formData, setFormData] = useState({
    fullName: profile?.fullName || "",
    phone: profile?.phone || "",
    dateOfBirth: profile?.dateOfBirth?.split('T')[0] || "", // Format date for input[type="date"]
    gender: profile?.gender || "",
    location: profile?.location || "",
    bio: profile?.bio || "",
    interests: profile?.interests || [],
    characteristics: {
      ...(profile?.characteristics || {}),
      lookingFor: Array.isArray(profile?.characteristics?.lookingFor) ? profile.characteristics.lookingFor : []
    } as Characteristics,
    prompts: profile?.prompts || {},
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
      characteristics: {
        ...(profile?.characteristics || {}),
        lookingFor: Array.isArray(profile?.characteristics?.lookingFor) ? profile.characteristics.lookingFor : []
      } as Characteristics,
      prompts: profile?.prompts || {},
    })
    setPhotos(profile?.photos || [])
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

  const handleNestedChange = (parent: string, field: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [parent]: {
        ...(prev[parent as keyof typeof prev] as Record<string, any> || {}),
        [field]: value,
      },
    }))
  }

  // Height conversion functions
  const parseHeight = (heightString: string) => {
    if (!heightString) return { feet: '', inches: '' }
    
    // Parse height in format like "5'10"" or "5.10" or just "5"
    const feetMatch = heightString.match(/^(\d+)'?/)
    const inchesMatch = heightString.match(/'(\d{1,2})"?$/)
    
    const feet = feetMatch ? feetMatch[1] : ''
    let inches = inchesMatch ? inchesMatch[1] : ''
    
    // Remove leading zeros from inches (e.g., "06" becomes "6")
    if (inches) {
      inches = inches.replace(/^0+/, '') || '0'
    }
    
    return { feet, inches }
  }

  const formatHeight = (feet: string, inches: string) => {
    if (!feet && !inches) return ''
    const feetStr = feet || '0'
    const inchesStr = inches || '0'
    return `${feetStr}'${inchesStr}"`
  }

  const handleHeightChange = (field: 'feet' | 'inches', value: string) => {
    const currentHeight = formData.characteristics.height || ''
    const { feet, inches } = parseHeight(currentHeight)
    
    const newFeet = field === 'feet' ? value : feet
    const newInches = field === 'inches' ? value : inches
    
    // Validate inputs
    if (field === 'feet' && value && (parseInt(value) < 0 || parseInt(value) > 8)) return
    if (field === 'inches' && value && (parseInt(value) < 0 || parseInt(value) > 11)) return
    
    const formattedHeight = formatHeight(newFeet, newInches)
    handleNestedChange('characteristics', 'height', formattedHeight)
  }


  // Hook to detect mobile/desktop
  const isMobile = useIsMobile()

  const handleReorderPhotos = async (reorderedPhotos: Photo[]) => {
    // Update local state with new orders
    const updatedPhotos = reorderedPhotos.map((photo, index) => ({
      ...photo,
      order: index
    }))
    setPhotos(updatedPhotos)
    
    try {
      // Update backend with new photo orders
      const response = await fetch("/api/user/profile/photos/reorder", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          photos: updatedPhotos.map(photo => ({
            id: photo.id,
            order: photo.order
          }))
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update photo order")
      }

      toast.success("Photo order updated successfully!")
    } catch (error) {
      console.error("Error updating photo order:", error)
      toast.error("Failed to update photo order")
    }
  }

  const handlePreferenceChange = (field: string, value: any) => {
    setPreferencesData((prev) => ({ ...prev, [field]: value }))
  }

  const toggleArrayItem = (array: string[], item: string) => {
    return array.includes(item) ? array.filter((i) => i !== item) : [...array, item]
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append("file", file)

    try {
      const response = await fetch("/api/user/profile/photos", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to upload photo")
      }

      const newPhoto = await response.json()
      // Add new photo with order based on current photos length
      const photoWithOrder = {
        ...newPhoto,
        order: photos.length
      }
      setPhotos([...photos, photoWithOrder])
      toast.success("Photo uploaded successfully!")
    } catch (error) {
      console.error("Error uploading photo:", error)
      toast.error("Failed to upload photo")
    }
  }

  const handleRemovePhoto = async (photoId: string) => {
    try {
      const response = await fetch("/api/user/profile/photos", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ photoId }),
      })

      if (!response.ok) {
        throw new Error("Failed to delete photo")
      }

      // Remove photo and update orders
      const updatedPhotos = photos
        .filter((p) => p.id !== photoId)
        .map((photo, index) => ({
          ...photo,
          order: index
        }))
      
      setPhotos(updatedPhotos)
      toast.success("Photo deleted successfully!")
    } catch (error) {
      console.error("Error deleting photo:", error)
      toast.error("Failed to delete photo")
    }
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
      <div className="mb-8">
        <Link href="/dashboard" className="inline-block mb-6">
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
            {/* User Info */}
            <div className="flex items-center gap-6">
              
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
                  className="w-full h-10 px-3 bg-black/70 border border-purple-500/50 text-white rounded-md focus:border-pink-400 focus:ring-2 focus:ring-pink-400/20"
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
                <LocationSelector 
                  value={formData.location}
                  onValueChange={(val: string) => handleInputChange("location", val)}
                  className="bg-white/10 border-purple-500/50"
                  showAllOption={false}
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

        {/* Profile Photos */}
        <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Camera className="w-5 h-5 text-pink-400" />
              Profile Photos (up to 3)
            </CardTitle>
            <p className="text-gray-400 text-sm">Add photos to showcase in stag request. (Drag to reorder)</p>
          </CardHeader>
          <CardContent>
            <div className={isMobile ? "flex flex-col gap-4" : "grid grid-cols-2 md:grid-cols-3 gap-4"}>
              <Reorder.Group
                axis={isMobile ? "y" : "x"}
                values={photos}
                onReorder={handleReorderPhotos}
                className={isMobile ? "flex flex-col gap-4" : "contents"}
              >
              <AnimatePresence>
                {photos.map((photo, index) => (
                  <Reorder.Item
                    key={photo.id}
                    value={photo}
                    as="div"
                    className="relative group aspect-square cursor-grab active:cursor-grabbing"
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      whileDrag={{ scale: 1.05, zIndex: 10 }}
                      className="relative w-full h-full"
                    >
                    <Image
                      src={photo.url}
                      alt={`Photo ${index + 1}`}
                      layout="fill"
                      className="object-cover rounded-lg"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <div className="absolute top-2 left-2 p-1 bg-black/50 rounded">
                        <GripVertical className="w-4 h-4 text-white" />
                      </div>
                      <div className="absolute bottom-2 right-2">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRemovePhoto(photo.id)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="absolute bottom-2 left-2 bg-black/50 px-2 py-1 rounded text-xs text-white">
                        {index + 1}
                      </div>
                    </div>
                    </motion.div>
                  </Reorder.Item>
                ))}
              </AnimatePresence>
              </Reorder.Group>
              {photos.length < 3 && (
                <div className="aspect-square flex items-center justify-center border-2 border-dashed border-purple-500/50 rounded-lg">
                  <Button
                    type="button"
                    variant="ghost"
                    className="flex flex-col items-center justify-center h-full w-full text-gray-400 hover:text-white"
                    onClick={() => document.getElementById('photo-upload')?.click()}
                  >
                    <Camera className="w-8 h-8 mb-2" />
                    <span>Add Photo</span>
                  </Button>
                  <Input type="file" id="photo-upload" className="hidden" onChange={handlePhotoUpload} accept="image/*" />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* My Characteristics */}
        <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Sparkles className="w-5 h-5 text-pink-400" />
              My Characteristics
            </CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-4">
            {/* Height - Feet and Inches */}
            <div className="space-y-2">
              <Label className="text-gray-300">Height</Label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    id="height-feet"
                    type="number"
                    min="0"
                    max="8"
                    value={parseHeight(formData.characteristics.height || "").feet}
                    onChange={(e) => handleHeightChange('feet', e.target.value)}
                    className="bg-black/70 border-purple-500/50 text-white"
                    placeholder="ft"
                  />
                  <Label htmlFor="height-feet" className="text-xs text-gray-400 mt-1 block">Feet</Label>
                </div>
                <div className="flex-1">
                  <Input
                    id="height-inches"
                    type="number"
                    min="0"
                    max="11"
                    value={parseHeight(formData.characteristics.height || "").inches}
                    onChange={(e) => handleHeightChange('inches', e.target.value)}
                    className="bg-black/70 border-purple-500/50 text-white"
                    placeholder="in"
                  />
                  <Label htmlFor="height-inches" className="text-xs text-gray-400 mt-1 block">Inches</Label>
                </div>
              </div>
            </div>
            {/* Looking For - Stagmatching Options */}
            <div className="space-y-3">
              <Label className="text-gray-300 flex items-center gap-2">
                <Heart className="w-4 h-4" />
                Looking For
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: "Relationship", label: "Relationship", emoji: "💕" },
                  { value: "Casual Dating", label: "Casual Dating", emoji: "😊" },
                  { value: "Friendship", label: "Friendship", emoji: "🤝" },
                  { value: "Event Buddy", label: "Event Buddy", emoji: "🎉" },
                  { value: "Travel Partner", label: "Travel Partner", emoji: "✈️" },
                  { value: "Activity Partner", label: "Activity Partner", emoji: "🏃" }
                ].map((option) => {
                  const currentLookingFor = formData.characteristics.lookingFor || [];
                  const isSelected = Array.isArray(currentLookingFor) && currentLookingFor.includes(option.value);
                  
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        const currentLookingFor = formData.characteristics.lookingFor || [];
                        const newArray = Array.isArray(currentLookingFor) ? [...currentLookingFor] : [];
                        
                        if (newArray.includes(option.value)) {
                          // Remove if already selected
                          const updatedArray = newArray.filter(item => item !== option.value);
                          handleNestedChange("characteristics", "lookingFor", updatedArray);
                        } else {
                          // Add if not selected
                          newArray.push(option.value);
                          handleNestedChange("characteristics", "lookingFor", newArray);
                        }
                      }}
                      className={`px-3 py-2 rounded-lg text-sm transition-all duration-300 flex items-center gap-2 ${
                        isSelected
                          ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg"
                          : "bg-white/10 text-gray-300 hover:bg-white/20 border border-purple-500/30"
                      }`}
                    >
                      <span className="text-lg">{option.emoji}</span>
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Select all that apply ({Array.isArray(formData.characteristics.lookingFor) ? formData.characteristics.lookingFor.length : 0} selected)
              </p>
            </div>
            {/* Add more characteristics as needed */}
          </CardContent>
        </Card>

        {/* My Prompts */}
        <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <MessageSquare className="w-5 h-5 text-pink-400" />
              My Prompts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Stagmatching Prompt 1 */}
            <div className="space-y-2">
              <Label htmlFor="prompt1" className="text-gray-300 flex items-center gap-2">
                <span className="text-pink-400">1.</span> I'm looking for someone who...
              </Label>
              <Textarea
                id="prompt1"
                value={formData.prompts.prompt1 || ""}
                onChange={(e) => handleNestedChange("prompts", "prompt1", e.target.value)}
                className="bg-white/10 border-purple-500/50 text-white"
                placeholder="...loves attending music festivals and can dance all night long!"
                rows={2}
              />
            </div>
            
            {/* Stagmatching Prompt 2 */}
            <div className="space-y-2">
              <Label htmlFor="prompt2" className="text-gray-300 flex items-center gap-2">
                <span className="text-pink-400">2.</span> My ideal event partner would...
              </Label>
              <Textarea
                id="prompt2"
                value={formData.prompts.prompt2 || ""}
                onChange={(e) => handleNestedChange("prompts", "prompt2", e.target.value)}
                className="bg-white/10 border-purple-500/50 text-white"
                placeholder="...be someone who enjoys trying new restaurants and exploring the city's nightlife."
                rows={2}
              />
            </div>
            
            {/* Stagmatching Prompt 3 */}
            <div className="space-y-2">
              <Label htmlFor="prompt3" className="text-gray-300 flex items-center gap-2">
                <span className="text-pink-400">3.</span> When it comes to events, I'm all about...
              </Label>
              <Textarea
                id="prompt3"
                value={formData.prompts.prompt3 || ""}
                onChange={(e) => handleNestedChange("prompts", "prompt3", e.target.value)}
                className="bg-white/10 border-purple-500/50 text-white"
                placeholder="...the vibe, music, and meeting new people with similar energy levels."
                rows={2}
              />
            </div>
            
            {/* Stagmatching Prompt 4 */}
            <div className="space-y-2">
              <Label htmlFor="prompt4" className="text-gray-300 flex items-center gap-2">
                <span className="text-pink-400">4.</span> My perfect weekend plan involves...
              </Label>
              <Textarea
                id="prompt4"
                value={formData.prompts.prompt4 || ""}
                onChange={(e) => handleNestedChange("prompts", "prompt4", e.target.value)}
                className="bg-white/10 border-purple-500/50 text-white"
                placeholder="...checking out new clubs, attending live concerts, or spontaneous road trips."
                rows={2}
              />
            </div>
            
            {/* Stagmatching Prompt 5 */}
            <div className="space-y-2">
              <Label htmlFor="prompt5" className="text-gray-300 flex items-center gap-2">
                <span className="text-pink-400">5.</span> Dealbreaker for me is someone who...
              </Label>
              <Textarea
                id="prompt5"
                value={formData.prompts.prompt5 || ""}
                onChange={(e) => handleNestedChange("prompts", "prompt5", e.target.value)}
                className="bg-white/10 border-purple-500/50 text-white"
                placeholder="...doesn't respect personal space or can't handle their alcohol responsibly."
                rows={2}
              />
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
