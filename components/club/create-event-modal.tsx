"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FileUpload } from "@/components/ui/file-upload"
import { Plus, Trash2, Pause, Play } from "lucide-react"

interface CreateEventModalProps {
  isOpen: boolean
  onClose: () => void
  clubId: string
  onEventCreated: () => void
  event?: Event | null
}

interface Event {
  id: string
  title: string
  description: string
  eventDate: string
  startTime: string
  maxCapacity: number
  categories: string[]
  status: string
  imageUrl?: string
  isActive?: boolean
  ticketTypes?: Array<{
    id: string
    name: string
    description: string
    price: number
    maxQuantity?: number
    soldCount: number
    isActive?: boolean
  }>
  paymentMethod?: string
  whatsappNumber?: string
}

interface TicketType {
  name: string
  description: string
  price: string
  maxQuantity: string
  isActive?: boolean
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

export function CreateEventModal({ isOpen, onClose, clubId, onEventCreated, event }: CreateEventModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [eventImageUrl, setEventImageUrl] = useState<string>("")
  const [eventImageFile, setEventImageFile] = useState<File | null>(null)
  const [latestEvent, setLatestEvent] = useState<Event | null>(null)
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    capacity: "",
    categories: [] as string[],
    paymentMethod: "PHONEPE",
    whatsappNumber: "",
  })
  const [newCategory, setNewCategory] = useState("")
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([
    { name: "Stag", description: "Single entry", price: "", maxQuantity: "" },
    { name: "Couple", description: "Entry for two", price: "", maxQuantity: "" },
  ])
  
  const isEditing = !!event

  // Fetch latest event data when editing
  useEffect(() => {
    const fetchLatestEventData = async () => {
      if (event && isOpen) {
        try {
          const response = await fetch(`/api/events/${event.id}`, {
            credentials: 'include',
          })
          if (response.ok) {
            const latestData = await response.json()
            setLatestEvent(latestData)
            
            setFormData({
              title: latestData.title || "",
              description: latestData.description || "",
              date: latestData.eventDate ? new Date(latestData.eventDate).toISOString().split('T')[0] : "",
              time: latestData.startTime || "",
              capacity: latestData.maxCapacity?.toString() || "",
              categories: latestData.categories || [],
              paymentMethod: latestData.paymentMethod || "PHONEPE",
              whatsappNumber: latestData.whatsappNumber || "",
            })
            setEventImageUrl(latestData.imageUrl || "")
            
            // Populate ticket types with latest data
            if (latestData.ticketTypes && latestData.ticketTypes.length > 0) {
              setTicketTypes(latestData.ticketTypes.map((tt: any) => ({
                name: tt.name,
                description: tt.description || "",
                price: tt.price.toString(),
                maxQuantity: tt.maxQuantity?.toString() || "",
                isActive: tt.isActive
              })))
            }
          } else {
            // Fallback to original event data if fetch fails
            setLatestEvent(event)
            setFormData({
              title: event.title || "",
              description: event.description || "",
              date: event.eventDate ? new Date(event.eventDate).toISOString().split('T')[0] : "",
              time: event.startTime || "",
              capacity: event.maxCapacity?.toString() || "",
              categories: event.categories || [],
              paymentMethod: event.paymentMethod || "PHONEPE",
              whatsappNumber: event.whatsappNumber || "",
            })
            setEventImageUrl(event.imageUrl || "")
            
            // Populate ticket types
            if (event.ticketTypes && event.ticketTypes.length > 0) {
              setTicketTypes(event.ticketTypes.map(tt => ({
                name: tt.name,
                description: tt.description || "",
                price: tt.price.toString(),
                maxQuantity: tt.maxQuantity?.toString() || "",
                isActive: tt.isActive
              })))
            }
          }
        } catch (error) {
          console.error('Error fetching latest event data:', error)
          // Fallback to original event data
          setLatestEvent(event)
          setFormData({
            title: event.title || "",
            description: event.description || "",
            date: event.eventDate ? new Date(event.eventDate).toISOString().split('T')[0] : "",
            time: event.startTime || "",
            capacity: event.maxCapacity?.toString() || "",
            categories: event.categories || [],
            paymentMethod: event.paymentMethod || "PHONEPE",
            whatsappNumber: event.whatsappNumber || "",
          })
          setEventImageUrl(event.imageUrl || "")
          
          // Populate ticket types
          if (event.ticketTypes && event.ticketTypes.length > 0) {
            setTicketTypes(event.ticketTypes.map(tt => ({
              name: tt.name,
              description: tt.description || "",
              price: tt.price.toString(),
              maxQuantity: tt.maxQuantity?.toString() || "",
              isActive: tt.isActive
            })))
          }
        }
      }
    }
    
    fetchLatestEventData()
  }, [event, isOpen])
  
  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      setFormData({
        title: "",
        description: "",
        date: "",
        time: "",
        capacity: "",
        categories: [],
        paymentMethod: "PHONEPE",
        whatsappNumber: "",
      })
      setEventImageUrl("")
      setEventImageFile(null)
      setLatestEvent(null)
      setTicketTypes([
        { name: "Stag", description: "Single entry", price: "", maxQuantity: "" },
        { name: "Couple", description: "Entry for two", price: "", maxQuantity: "" },
      ])
    }
  }, [isOpen])

  const handleImageUpload = async (file: File) => {
    try {
      // Store the file for later upload after event creation
      setEventImageFile(file)
      // Create a preview URL for the image
      const previewUrl = URL.createObjectURL(file)
      setEventImageUrl(previewUrl)
      return { success: true, url: previewUrl }
    } catch (error) {
      console.error('Error preparing image:', error)
      return { success: false, error: 'Failed to process image' }
    }
  }
  const addTicketType = () => {
    setTicketTypes([...ticketTypes, { name: "", description: "", price: "", maxQuantity: "" }])
  }

  const removeTicketType = (index: number) => {
    if (ticketTypes.length > 1) {
      setTicketTypes(prev => prev.filter((_, i) => i !== index))
    }
  }

  const handleToggleTicketTypeStatus = async (index: number) => {
    const currentEvent = latestEvent || event
    if (!currentEvent?.ticketTypes?.[index]) return
    
    const ticketType = currentEvent.ticketTypes[index]
    const currentIsActive = ticketTypes[index]?.isActive !== false
    
    try {
      // Optimistically update the UI first
      setTicketTypes(prev => prev.map((tt, i) => 
        i === index ? { ...tt, isActive: !currentIsActive } : tt
      ))
      
      const response = await fetch(`/api/ticket-types/${ticketType.id}/toggle-status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentIsActive }),
        credentials: 'include',
      })

      if (response.ok) {
        const updatedTicketType = await response.json()
        // Update with the server response to ensure sync
        setTicketTypes(prev => prev.map((tt, i) => 
          i === index ? { ...tt, isActive: updatedTicketType.isActive } : tt
        ))
      } else {
        throw new Error('Failed to toggle ticket type status')
      }
    } catch (error) {
      console.error('Error toggling ticket type status:', error)
      // Revert the change on error
      setTicketTypes(prev => prev.map((tt, i) => 
        i === index ? { ...tt, isActive: currentIsActive } : tt
      ))
    }
  }

  const updateTicketType = (index: number, field: keyof TicketType, value: string) => {
    const updated = [...ticketTypes]
    updated[index] = { ...updated[index], [field]: value }
    setTicketTypes(updated)
  }
  const toggleCategory = (category: string) => {
    setFormData(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [...prev.categories, category]
    }))
  }

  const addCustomCategory = (e: React.FormEvent) => {
    e.preventDefault()
    if (newCategory.trim() && !formData.categories.includes(newCategory.trim())) {
      setFormData(prev => ({
        ...prev,
        categories: [...prev.categories, newCategory.trim()]
      }))
      setNewCategory("")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    
    const isEditing = !!event

    if (formData.categories.length === 0) {
      setError("Please select at least one category")
      setLoading(false)
      return
    }

    // Validate WhatsApp number if payment method is WhatsApp
    if (formData.paymentMethod === "WHATSAPP" && !formData.whatsappNumber) {
      setError("Please provide a WhatsApp number for payment confirmation")
      setLoading(false)
      return
    }
    // Validate ticket types
    const validTicketTypes = ticketTypes.filter(tt => tt.name && tt.price)
    if (validTicketTypes.length === 0) {
      setError("Please add at least one ticket type with name and price")
      setLoading(false)
      return
    }
    
    try {
      // Create or update the event
      const url = isEditing ? `/api/events/${event.id}` : `/api/club/${clubId}/events`
      const method = isEditing ? "PUT" : "POST"
      
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          eventDate: formData.date,
          startTime: formData.time,
          maxCapacity: parseInt(formData.capacity),
          eventType: "REGULAR",
          imageUrl: eventImageUrl || event?.imageUrl || "", // Use existing image if no new one
          categories: formData.categories,
          ticketTypes: validTicketTypes.map(ticket => ({
            id: isEditing && event?.ticketTypes ? event.ticketTypes.find(tt => tt.name === ticket.name)?.id : undefined,
            name: ticket.name,
            description: ticket.description,
            price: parseFloat(ticket.price),
            maxQuantity: ticket.maxQuantity ? parseInt(ticket.maxQuantity) : null
          })),
          paymentMethod: formData.paymentMethod,
          whatsappNumber: formData.paymentMethod === "WHATSAPP" ? formData.whatsappNumber : undefined,
          ageRestriction: 18,
        }),
      })

      // Parse the response only once
      const result = await response.json()
      
      if (!response.ok) {
        throw new Error(result.error || `Failed to ${isEditing ? "update" : "create"} event`)
      }

      // If we get here, the event was created/updated successfully
      const eventId = result.event?.id || event?.id
      if (eventId) {
        // If there's an image to upload, do it now
        if (eventImageFile) {
          try {
            const formData = new FormData()
            formData.append('file', eventImageFile)
            formData.append('eventId', result.event.id)
            
            const uploadResponse = await fetch('/api/upload/event-image', {
              method: 'POST',
              body: formData
            })
            
            if (!uploadResponse.ok) {
              const errorText = await uploadResponse.text()
              console.error('Failed to upload event image:', errorText)
              // Don't fail the whole operation if image upload fails
            }
          } catch (uploadError) {
            console.error('Error uploading event image:', uploadError)
            // Don't fail the whole operation if image upload fails
          }
        }
        
        // Clear form and image state only if creating new event
        if (!isEditing) {
          setFormData({
            title: "",
            description: "",
            date: "",
            time: "",
            capacity: "",
            categories: [],
            paymentMethod: "PHONEPE",
            whatsappNumber: "",
          })
          setEventImageUrl("")
          setEventImageFile(null)
        }
        
        // Close the modal and reset the form
        onClose()
        if (!isEditing) {
          setTicketTypes([
            { name: "Stag", description: "Single entry", price: "", maxQuantity: "" },
            { name: "Couple", description: "Entry for two", price: "", maxQuantity: "" },
          ])
        }
        
        // Notify parent component that event was created
        onEventCreated()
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
          <DialogTitle className="text-2xl bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            {event ? "Edit Event" : "Create New Event"}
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
            <div className="space-y-4">
              <div>
                <Label>Categories</Label>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {EVENT_CATEGORIES.map((category) => (
                      <div key={category} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id={`category-${category}`}
                          checked={formData.categories.includes(category)}
                          onChange={() => toggleCategory(category)}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <label htmlFor={`category-${category}`} className="text-sm font-medium text-gray-700">
                          {category}
                        </label>
                      </div>
                    ))}
                  </div>
                  
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="text"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      placeholder="Add custom category"
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      onClick={addCustomCategory}
                      className="px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                      Add
                    </button>
                  </div>
                  
                  {formData.categories.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {formData.categories.map((category) => (
                        <span 
                          key={category} 
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                        >
                          {category}
                          <button
                            type="button"
                            onClick={() => toggleCategory(category)}
                            className="ml-1.5 inline-flex items-center justify-center h-4 w-4 rounded-full text-blue-400 hover:bg-blue-200 hover:text-blue-500 focus:outline-none"
                          >
                            <span className="sr-only">Remove category</span>
                            <svg className="h-2 w-2" stroke="currentColor" fill="none" viewBox="0 0 8 8">
                              <path strokeLinecap="round" strokeWidth="1.5" d="M1 1l6 6m0-6L1 7" />
                            </svg>
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <Label>Payment Method *</Label>
              <div className="space-y-3">
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="PHONEPE"
                      checked={formData.paymentMethod === "PHONEPE"}
                      onChange={() => setFormData(prev => ({ ...prev, paymentMethod: "PHONEPE" }))} 
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-600 bg-gray-700"
                    />
                    <span className="text-gray-300">Online Payment (PhonePe)</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="WHATSAPP"
                      checked={formData.paymentMethod === "WHATSAPP"}
                      onChange={() => setFormData(prev => ({ ...prev, paymentMethod: "WHATSAPP" }))} 
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-600 bg-gray-700"
                    />
                    <span className="text-gray-300">WhatsApp Payment</span>
                  </label>
                </div>
                {formData.paymentMethod === "WHATSAPP" && (
                  <div className="mt-2">
                    <Label htmlFor="whatsappNumber" className="text-sm font-medium text-gray-300">
                      WhatsApp Number *
                    </Label>
                    <Input
                      id="whatsappNumber"
                      name="whatsappNumber"
                      type="tel"
                      value={formData.whatsappNumber}
                      onChange={handleChange}
                      placeholder="+91 XXXXXXXXXX"
                      className="mt-1 bg-gray-800 border-gray-700"
                      required={formData.paymentMethod === "WHATSAPP"}
                    />
                    <p className="mt-1 text-xs text-gray-400">
                      This number will be used for payment confirmation messages
                    </p>
                  </div>
                )}
              </div>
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
                  className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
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
                      {isEditing && (
                        <Button
                          type="button"
                          onClick={() => handleToggleTicketTypeStatus(index)}
                          size="sm"
                          variant="ghost"
                          className={`p-2 h-auto ${ticketType.isActive !== false ? 'text-green-400 hover:bg-green-500/10' : 'text-red-400 hover:bg-red-500/10'}`}
                        >
                          {ticketType.isActive !== false ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                      )}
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
              className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
            >
              {loading ? "Creating..." : "Create Event"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
