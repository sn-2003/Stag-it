"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { FileUpload } from "@/components/ui/file-upload"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

interface Club {
  id: string
  name: string
  logoUrl?: string
  location: string
  phone?: string
  musicGenres?: string[]
  isVerified: boolean
  ownerId: string
}

interface Event {
  id: string
  title: string
  description: string | null
  eventDate: string | Date
  startTime: string | Date
  endTime?: string | Date | null
  ticketPrice: number
  maxCapacity?: number | null
  currentRegistrations: number
  eventType: string
  ageRestriction: number
  imageUrl?: string | null
  paymentMethod?: 'RAZORPAY' | 'WHATSAPP'
  whatsappNumber?: string | null
  ticketTypes?: Array<{
    id: string
    name: string
    description?: string | null
    price: number
    maxQuantity?: number | null
    soldCount: number
  }>
  club: Club
  isAcceptingResponses?: boolean
}

interface EditEventFormProps {
  event: Event
  onCancel: () => void
  onSuccess: (updatedEvent: Event) => void
}

export default function EditEventForm({ event, onCancel, onSuccess }: EditEventFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [eventImageUrl, setEventImageUrl] = useState(event.imageUrl || "")
  
  // Keep eventImageUrl in sync with the event prop
  useEffect(() => {
    if (event.imageUrl) {
      setEventImageUrl(event.imageUrl)
    }
  }, [event.imageUrl])


  const formatDateForInput = (date: string | Date) => {
    if (!date) return ''
    try {
      // Handle both string and Date objects
      const d = typeof date === 'string' && date.includes('T') 
        ? new Date(date) 
        : new Date(date)
      
      // Ensure we have a valid date
      if (isNaN(d.getTime())) return ''
      
      // Format as YYYY-MM-DD for date input
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      
      return `${year}-${month}-${day}`
    } catch (error) {
      console.error('Error formatting date:', error)
      return ''
    }
  }

  const formatTimeForInput = (time: string | Date) => {
    if (!time) return ''
    try {
      // Handle both string and Date objects
      let t: Date
      if (typeof time === 'string') {
        // Handle time strings like '14:30' or '2:30 PM'
        if (time.includes(':')) {
          const [hours, minutes] = time.split(':')
          t = new Date()
          t.setHours(parseInt(hours, 10))
          t.setMinutes(parseInt(minutes, 10))
        } else {
          t = new Date(time)
        }
      } else {
        t = new Date(time)
      }
      
      // Ensure we have a valid time
      if (isNaN(t.getTime())) return ''
      
      // Format as HH:MM for time input
      const hours = String(t.getHours()).padStart(2, '0')
      const minutes = String(t.getMinutes()).padStart(2, '0')
      
      return `${hours}:${minutes}`
    } catch (error) {
      console.error('Error formatting time:', error)
      return ''
    }
  }

  const [formData, setFormData] = useState({
    title: event.title,
    description: event.description || '',
    eventDate: formatDateForInput(event.eventDate),
    startTime: formatTimeForInput(event.startTime),
    endTime: event.endTime ? formatTimeForInput(event.endTime) : '',
    ticketPrice: event.ticketPrice.toString(),
    maxCapacity: event.maxCapacity?.toString() || '',
    eventType: event.eventType,
    ageRestriction: event.ageRestriction.toString(),
    paymentMethod: event.paymentMethod || 'RAZORPAY',
    whatsappNumber: event.whatsappNumber || '',
  })

  const handleImageUpload = async (file: File) => {
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('eventId', event.id)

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
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          eventDate: new Date(formData.eventDate).toISOString(),
          startTime: formData.startTime,
          ticketPrice: parseFloat(formData.ticketPrice),
          maxCapacity: formData.maxCapacity ? parseInt(formData.maxCapacity) : null,
          ageRestriction: parseInt(formData.ageRestriction),
          endTime: formData.endTime || null,
          imageUrl: eventImageUrl || null,
          paymentMethod: formData.paymentMethod,
          whatsappNumber: formData.paymentMethod === 'WHATSAPP' ? formData.whatsappNumber : null
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to update event')
      }

      const updatedEvent = await response.json()
      // Ensure eventDate is properly typed as string | Date
      const normalizedEvent = {
        ...updatedEvent,
        eventDate: new Date(updatedEvent.eventDate)
      }
      
      toast.success('Event updated successfully')
      onSuccess(normalizedEvent as Event)
      router.refresh()
    } catch (error: any) {
      console.error('Error updating event:', error)
      toast.error(error.message || 'Failed to update event. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="title">Event Title</Label>
          <Input
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="eventType">Event Type</Label>
          <select
            id="eventType"
            name="eventType"
            value={formData.eventType}
            onChange={handleChange}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            required
          >
            <option value="PARTY">Party</option>
            <option value="LIVE_MUSIC">Live Music</option>
            <option value="THEME_NIGHT">Theme Night</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="eventDate">Date</Label>
          <Input
            id="eventDate"
            name="eventDate"
            type="date"
            value={formData.eventDate}
            onChange={handleChange}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="startTime">Start Time</Label>
          <Input
            id="startTime"
            name="startTime"
            type="time"
            value={formData.startTime}
            onChange={handleChange}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="endTime">End Time (Optional)</Label>
          <Input
            id="endTime"
            name="endTime"
            type="time"
            value={formData.endTime}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ticketPrice">Ticket Price (₹)</Label>
          <Input
            id="ticketPrice"
            name="ticketPrice"
            type="number"
            step="0.01"
            min="0"
            value={formData.ticketPrice}
            onChange={handleChange}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="maxCapacity">Max Capacity (Optional)</Label>
          <Input
            id="maxCapacity"
            name="maxCapacity"
            type="number"
            min="1"
            value={formData.maxCapacity}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ageRestriction">Minimum Age</Label>
          <Input
            id="ageRestriction"
            name="ageRestriction"
            type="number"
            min="18"
            max="100"
            value={formData.ageRestriction}
            onChange={handleChange}
            required
          />
        </div>


        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={4}
          />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label>Event Image</Label>
          <FileUpload
            onUpload={handleImageUpload}
            currentImageUrl={eventImageUrl}
            placeholder="Upload event cover image"
            aspectRatio="video"
          />
        </div>

        <div className="space-y-2 md:col-span-2 border-t pt-4">
          <h3 className="text-lg font-medium">Payment Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="paymentMethod">Payment Method</Label>
              <select
                id="paymentMethod"
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
              >
                <option value="RAZORPAY">Razorpay (Online Payment)</option>
                <option value="WHATSAPP">WhatsApp Payment</option>
              </select>
            </div>

            {formData.paymentMethod === 'WHATSAPP' && (
              <div className="space-y-2">
                <Label htmlFor="whatsappNumber">WhatsApp Number</Label>
                <Input
                  id="whatsappNumber"
                  name="whatsappNumber"
                  type="tel"
                  placeholder="e.g., 919876543210"
                  value={formData.whatsappNumber || ''}
                  onChange={handleChange}
                  required={formData.paymentMethod === 'WHATSAPP'}
                />
                <p className="text-sm text-muted-foreground">
                  This number will be used for payment confirmation
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-4 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Updating...
            </>
          ) : (
            'Update Event'
          )}
        </Button>
      </div>
    </form>
  )
}
