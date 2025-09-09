"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { FileUpload } from "@/components/ui/file-upload"
import { Settings, Upload, MapPin, Phone, Mail, Globe } from "lucide-react"

interface Club {
  id: string
  name: string
  description: string
  address: string
  location: string
  mapLink?: string
  phone: string
  email: string
  websiteUrl?: string
  capacity: number
  verificationStatus: string
  licenseNumber: string
  logoUrl?: string
  coverImageUrl?: string
}

interface ClubProfileProps {
  club: Club
}

export function ClubProfile({ club }: ClubProfileProps) {
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [logoUrl, setLogoUrl] = useState(club.logoUrl)
  const [coverImageUrl, setCoverImageUrl] = useState(club.coverImageUrl)
  const [formData, setFormData] = useState({
    name: club.name,
    description: club.description,
    address: club.address,
    location: club.location,
    mapLink: club.mapLink || "",
    phone: club.phone,
    email: club.email,
    websiteUrl: club.websiteUrl || "",
    capacity: club.capacity?.toString() || "",
  })

  const handleLogoUpload = async (file: File) => {
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload/club-logo', {
        method: 'POST',
        body: formData
      })

      const result = await response.json()

      if (result.success) {
        setLogoUrl(result.logoUrl)
        return { success: true, url: result.logoUrl }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      return { success: false, error: 'Upload failed' }
    }
  }

  const handleCoverUpload = async (file: File) => {
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload/club-cover', {
        method: 'POST',
        body: formData
      })

      const result = await response.json()

      if (result.success) {
        setCoverImageUrl(result.coverImageUrl)
        return { success: true, url: result.coverImageUrl }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      return { success: false, error: 'Upload failed' }
    }
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      // Ensure capacity is a valid number, default to 0 if empty or invalid
      const capacity = formData.capacity ? parseInt(formData.capacity) || 0 : 0
      
      const response = await fetch(`/api/club/${club.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          capacity: capacity,
        }),
      })

      if (response.ok) {
        setEditing(false)
      } else {
        const data = await response.json()
        throw new Error(data.error || "Failed to update profile")
      }
    } catch (error) {
      console.error("Error updating profile:", error)
      setError(error instanceof Error ? error.message : "Failed to update profile")
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  const getVerificationBadge = () => {
    const status = club.verificationStatus
    const colors = {
      PENDING: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
      APPROVED: "bg-green-500/20 text-green-400 border-green-500/30",
      REJECTED: "bg-red-500/20 text-red-400 border-red-500/30",
    }

    return (
      <Badge className={colors[status as keyof typeof colors] || colors.PENDING}>
        {status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()}
      </Badge>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Club Profile</h2>
        <Button
          onClick={() => (editing ? setEditing(false) : setEditing(true))}
          variant={editing ? "outline" : "default"}
          className={
            editing
              ? "border-gray-700 hover:bg-gray-800"
              : "bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
          }
        >
          <Settings className="h-4 w-4 mr-2" />
          {editing ? "Cancel" : "Edit Profile"}
        </Button>
      </div>

      {/* Image Uploads */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-gray-900/50 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white">Club Logo</CardTitle>
          </CardHeader>
          <CardContent>
            <FileUpload
              onUpload={handleLogoUpload}
              currentImageUrl={logoUrl}
              placeholder="Upload club logo"
              aspectRatio="square"
            />
          </CardContent>
        </Card>

        <Card className="bg-gray-900/50 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white">Cover Image</CardTitle>
          </CardHeader>
          <CardContent>
            <FileUpload
              onUpload={handleCoverUpload}
              currentImageUrl={coverImageUrl}
              placeholder="Upload cover image"
              aspectRatio="video"
            />
          </CardContent>
        </Card>
      </div>
      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-blue-400" />
              Club Information
            </CardTitle>
            {getVerificationBadge()}
          </div>
        </CardHeader>
        <CardContent>
          {editing ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Club Name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="bg-gray-800 border-gray-700"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="capacity">Capacity</Label>
                  <Input
                    id="capacity"
                    name="capacity"
                    type="number"
                    value={formData.capacity}
                    onChange={handleChange}
                    className="bg-gray-800 border-gray-700"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={3}
                  className="bg-gray-800 border-gray-700"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="bg-gray-800 border-gray-700"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    className="bg-gray-800 border-gray-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="mapLink">Map Link</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="mapLink"
                      type="url"
                      name="mapLink"
                      value={formData.mapLink}
                      onChange={handleChange}
                      placeholder="https://maps.app.goo.gl/..."
                      className="pl-10"
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Paste a Google Maps link for precise directions</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="bg-gray-800 border-gray-700"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="bg-gray-800 border-gray-700"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="websiteUrl">Website (Optional)</Label>
                <Input
                  id="websiteUrl"
                  name="websiteUrl"
                  value={formData.websiteUrl}
                  onChange={handleChange}
                  className="bg-gray-800 border-gray-700"
                />
              </div>

              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(false)}
                  className="flex-1 border-gray-700 hover:bg-gray-800"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
                >
                  {loading ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-1">Club Name</h4>
                    <p className="text-gray-400">{club.name}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">Capacity</h4>
                    <p className="text-gray-400">{club.capacity} people</p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">License Number</h4>
                    <p className="text-gray-400">{club.licenseNumber}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-blue-400" />
                    <div>
                      <p className="text-sm">{club.address}</p>
                      <p className="text-sm text-gray-400">{club.location}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-blue-400" />
                    <p className="text-sm">{club.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-blue-400" />
                    <p className="text-sm">{club.email}</p>
                  </div>
                  {club.websiteUrl && (
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-blue-400" />
                      <a
                        href={club.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-400 hover:underline"
                      >
                        {club.websiteUrl}
                      </a>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Description</h4>
                <p className="text-gray-400">{club.description}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  )
}
