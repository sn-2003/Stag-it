"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Calendar, Users, DollarSign, Edit, Trash2 } from "lucide-react"
import { CreateEventModal } from "./create-event-modal"

interface Event {
  id: string
  title: string
  description: string
  eventDate: string
  startTime: string
  maxCapacity: number
  category: string
  imageUrl?: string
  currentRegistrations: number
  ticketTypes?: Array<{
    id: string
    name: string
    price: number
    maxQuantity?: number
    soldCount: number
  }>
  _count?: {
    tickets: number
  }
}

interface EventManagementProps {
  clubId: string
}

export function EventManagement({ clubId }: EventManagementProps) {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    fetchEvents()
  }, [clubId])

  const fetchEvents = async () => {
    try {
      const response = await fetch(`/api/club/${clubId}/events`)
      const data = await response.json()
      
      if (response.ok) {
        setEvents(data)
      }
    } catch (error) {
      console.error("Error fetching events:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const getEventStatus = (date: string) => {
    const eventDate = new Date(date)
    const now = new Date()

    if (eventDate < now) {
      return { label: "Completed", color: "bg-gray-500/20 text-gray-400 border-gray-500/30" }
    } else if (eventDate.getTime() - now.getTime() < 24 * 60 * 60 * 1000) {
      return { label: "Today", color: "bg-red-500/20 text-red-400 border-red-500/30" }
    } else {
      return { label: "Upcoming", color: "bg-green-500/20 text-green-400 border-green-500/30" }
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading events...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Event Management</h2>
        <Button
          onClick={() => setShowCreateModal(true)}
          className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Event
        </Button>
      </div>

      {events.length === 0 ? (
        <Card className="bg-gray-900/50 border-gray-800">
          <CardContent className="p-12 text-center">
            <Calendar className="h-16 w-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Events Yet</h3>
            <p className="text-gray-400 mb-6">Create your first event to start attracting party-goers</p>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Event
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => {
            const status = getEventStatus(event.eventDate)
            return (
              <Card
                key={event.id}
                className="bg-gray-900/50 border-gray-800 hover:border-pink-500/30 transition-colors"
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2">{event.title}</CardTitle>
                      <Badge className={status.color}>{status.label}</Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-red-400 hover:text-red-300">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-gray-400 text-sm line-clamp-2">{event.description}</p>

                  <div className="flex items-center gap-4 text-sm text-gray-400">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {formatDate(event.eventDate)}
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {event.currentRegistrations}/{event.maxCapacity}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      {event.ticketTypes && event.ticketTypes.length > 0 ? (
                        <div className="text-xs text-gray-400">
                          {event.ticketTypes.map((tt, index) => (
                            <div key={tt.id} className="flex items-center gap-1">
                              <span>{tt.name}:</span>
                              <span className="text-green-400 font-semibold">₹{tt.price}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-green-400">
                          <DollarSign className="h-4 w-4" />
                          <span className="font-semibold">Free</span>
                        </div>
                      )}
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {event.category}
                    </Badge>
                  </div>

                  <div className="pt-2 border-t border-gray-800">
                    <div className="text-xs text-gray-500 mb-1">Sales Progress</div>
                    <div className="w-full bg-gray-800 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-pink-500 to-purple-600 h-2 rounded-full transition-all"
                        style={{ 
                          width: `${Math.min(((event._count?.tickets || event.currentRegistrations || 0) / (event.maxCapacity || 1)) * 100, 100)}%` 
                        }}
                      />
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {Math.round(((event._count?.tickets || event.currentRegistrations || 0) / (event.maxCapacity || 1)) * 100)}% sold
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <CreateEventModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        clubId={clubId}
        onEventCreated={fetchEvents}
      />
    </div>
  )
}
