"use client"

import type React from "react"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FileUpload } from "@/components/ui/file-upload"
import { Plus, Trash2 } from "lucide-react"

interface CreateEventModalProps {
  isOpen: boolean
  onClose: () => void
  clubId: string
  onEventCreated: () => void
}

interface TicketType {
  name: string
  description: string
  price: string
  maxQuantity: string
}
const EVENT_CATEGORIES = [
  "Party",
  "Live Music",
  "Theme Night",
  "College Fest",
  "DJ Night",
  "Karaoke",
  "Stand-up Comedy",
  "Dance Night",
]

export function CreateEventModal({ isOpen, onClose, clubId, onEventCreated }: CreateEventModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [eventImageUrl, setEventImageUrl] = useState<string>("")
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    capacity: "",
    category: "",
  })
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([
    { name: "Stag", description: "Single entry", price: "", maxQuantity: "" },
    { name: "Couple", description: "Entry for two", price: "", maxQuantity: "" },
  ])

  const handleImageUpload = async (file: File) => {
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('eventId', 'temp') // We'll update this after event creation

      const response = await fetch('/api/upload/event-image', {
        method: 'POST',
        body: formData
      })

      const result = await response.json()

      if (result.success) {
        setEventImageUrl(result.imageUrl)
        return { success: true, url: result.imageUrl }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      return { success: false, error: 'Upload failed' }
    }
  }
  const addTicketType = () => {
    setTicketTypes([...ticketTypes, { name: "", description: "", price: "", maxQuantity: "" }])
  }

  const removeTicketType = (index: number) => {
    if (ticketTypes.length > 1) {
      setTicketTypes(ticketTypes.filter((_, i) => i !== index))
    }
  }

  const updateTicketType = (index: number, field: keyof TicketType, value: string) => {
    const updated = [...ticketTypes]
    updated[index] = { ...updated[index], [field]: value }
    setTicketTypes(updated)
  }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    // Validate ticket types
    const validTicketTypes = ticketTypes.filter(tt => tt.name && tt.price)
    if (validTicketTypes.length === 0) {
      setError("Please add at least one ticket type with name and price")
      setLoading(false)
      return
    }
    try {
      const response = await fetch(`/api/club/${clubId}/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          eventDate: formData.date,
          startTime: formData.time,
          maxCapacity: parseInt(formData.capacity),
          eventType: formData.category,
          imageUrl: eventImageUrl,
          ticketTypes: validTicketTypes.map(tt => ({
            name: tt.name,
            description: tt.description,
            price: parseFloat(tt.price),
            maxQuantity: tt.maxQuantity ? parseInt(tt.maxQuantity) : null,
          })),
        }),
      })

      if (response.ok) {
        onEventCreated()
        onClose()
        setFormData({
          title: "",
          description: "",
          date: "",
          time: "",
          capacity: "",
          category: "",
        })
        setEventImageUrl("")
        setTicketTypes([
          { name: "Stag", description: "Single entry", price: "", maxQuantity: "" },
          { name: "Couple", description: "Entry for two", price: "", maxQuantity: "" },
        ])
      } else {
        const data = await response.json()
        throw new Error(data.error || "Failed to create event")
      }
    } catch (error) {
      console.error("Error creating event:", error)
      setError(error instanceof Error ? error.message : "Failed to create event")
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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-gray-800 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">
            Create New Event
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Event Title *</Label>
              <Input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                className="bg-gray-800 border-gray-700"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, category: value }))}
              >
                <SelectTrigger className="bg-gray-800 border-gray-700">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  {EVENT_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              rows={3}
              className="bg-gray-800 border-gray-700"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
                required
                className="bg-gray-800 border-gray-700"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time *</Label>
              <Input
                id="time"
                name="time"
                type="time"
                value={formData.time}
                onChange={handleChange}
                required
                className="bg-gray-800 border-gray-700"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="capacity">Total Capacity *</Label>
            <Input
              id="capacity"
              name="capacity"
              type="number"
              min="1"
              value={formData.capacity}
              onChange={handleChange}
              required
              className="bg-gray-800 border-gray-700"
            />
          </div>

          {/* Event Image Upload */}
          <div className="space-y-2">
            <Label>Event Image</Label>
            <FileUpload
              onUpload={handleImageUpload}
              currentImageUrl={eventImageUrl}
              placeholder="Upload event cover image"
              aspectRatio="video"
            />
          </div>
          {/* Ticket Types Section */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg text-white">Ticket Types *</CardTitle>
                <Button
                  type="button"
                  onClick={addTicketType}
                  size="sm"
                  className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Type
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {ticketTypes.map((ticketType, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-900/50 rounded-lg">
                  <div className="space-y-2">
                    <Label>Type Name *</Label>
                    <Input
                      value={ticketType.name}
                      onChange={(e) => updateTicketType(index, "name", e.target.value)}
                      placeholder="e.g., Stag, Couple, Ladies"
                      className="bg-gray-800 border-gray-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Input
                      value={ticketType.description}
                      onChange={(e) => updateTicketType(index, "description", e.target.value)}
                      placeholder="Brief description"
                      className="bg-gray-800 border-gray-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Price (₹) *</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={ticketType.price}
                      onChange={(e) => updateTicketType(index, "price", e.target.value)}
                      placeholder="0"
                      className="bg-gray-800 border-gray-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Max Quantity</Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min="1"
                        value={ticketType.maxQuantity}
                        onChange={(e) => updateTicketType(index, "maxQuantity", e.target.value)}
                        placeholder="Optional"
                        className="bg-gray-800 border-gray-700"
                      />
                      {ticketTypes.length > 1 && (
                        <Button
                          type="button"
                          onClick={() => removeTicketType(index)}
                          size="sm"
                          variant="outline"
                          className="border-red-500/50 text-red-400 hover:bg-red-500/10 bg-transparent"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>


          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-gray-700 hover:bg-gray-800 bg-transparent"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
            >
              {loading ? "Creating..." : "Create Event"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
