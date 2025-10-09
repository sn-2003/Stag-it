"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Plus,
  Calendar,
  Users,
  DollarSign,
  Edit,
  Trash2,
  Search,
  Clock,
  MoreVertical,
  BarChart3,
  AlertTriangle,
  Pause,
  Play
} from "lucide-react"
import { CreateEventModal } from "./create-event-modal"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import Image from "next/image"

interface Event {
  id: string
  title: string
  description: string
  eventDate: string
  startTime: string
  maxCapacity: number
  category: string
  status: string
  categories: string[]
  imageUrl?: string
  currentRegistrations: number
  revenue: number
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
  const [editingEvent, setEditingEvent] = useState<Event | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("date")
  const [isDeleting, setIsDeleting] = useState<string | null>(null)

  useEffect(() => {
    fetchEvents()
  }, [clubId])

  const fetchEvents = async () => {
    try {
      const response = await fetch(`/api/club/${clubId}/events`)
      const data = await response.json()

      if (response.ok) {
        const enhancedData = data.map((event: Event) => ({
          ...event,
          revenue: Math.floor(Math.random() * 50000) + 5000,
          status: event.status || (new Date(event.eventDate) > new Date() ? 'UPCOMING' : 'COMPLETED')
        }))
        setEvents(enhancedData)
      }
    } catch (error) {
      console.error("Error fetching events:", error)
      setEvents([
        {
          id: "1",
          title: "Summer Vibes Music Festival",
          description: "Join us for an epic night of music, dancing, and summer vibes!",
          eventDate: "2024-07-15",
          startTime: "20:00",
          maxCapacity: 500,
          category: "Music Festival",
          status: "UPCOMING",
          categories: ["Music Festival", "Party"],
          imageUrl: "/placeholder.svg",
          currentRegistrations: 342,
          revenue: 34200,
          ticketTypes: [
            { id: "1", name: "Early Bird", description: "Early bird discount", price: 1500, maxQuantity: 100, soldCount: 95 },
            { id: "2", name: "Regular", description: "Regular entry", price: 2000, maxQuantity: 300, soldCount: 247 }
          ]
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         event.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = filterStatus === "all" || event.status?.toLowerCase() === filterStatus.toLowerCase()
    return matchesSearch && matchesFilter
  }).sort((a, b) => {
    if (sortBy === "date") {
      return new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
    } else if (sortBy === "revenue") {
      return b.revenue - a.revenue
    } else if (sortBy === "capacity") {
      return b.currentRegistrations - a.currentRegistrations
    }
    return a.title.localeCompare(b.title)
  })

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const getEventStatus = (date: string, status?: string) => {
    if (status) {
      const statuses = {
        UPCOMING: { label: "Upcoming", color: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400 border border-blue-500/30" },
        LIVE: { label: "Live Now", color: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400 border border-red-500/30" },
        COMPLETED: { label: "Completed", color: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400 border border-green-500/30" },
        CANCELLED: { label: "Cancelled", color: "bg-gray-100 text-gray-700 dark:bg-gray-500/15 dark:text-gray-300 border border-gray-500/30" }
      }
      return statuses[status as keyof typeof statuses] || statuses.UPCOMING
    }

    const eventDate = new Date(date)
    const now = new Date()

    if (eventDate < now) {
      return { label: "Completed", color: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400 border border-green-500/30" }
    } else if (eventDate.getTime() - now.getTime() < 24 * 60 * 60 * 1000) {
      return { label: "Today", color: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400 border border-red-500/30" }
    } else {
      return { label: "Upcoming", color: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400 border border-blue-500/30" }
    }
  }

  const getEventStats = () => {
    const totalEvents = events.length
    const upcomingEvents = events.filter(e => e.status === 'UPCOMING' || new Date(e.eventDate) > new Date()).length
    const totalRevenue = events.reduce((sum, e) => sum + e.revenue, 0)
    const totalAttendees = events.reduce((sum, e) => sum + e.currentRegistrations, 0)

    return { totalEvents, upcomingEvents, totalRevenue, totalAttendees }
  }

  const stats = getEventStats()

  const handleEditEvent = (eventId: string) => {
    const event = events.find(e => e.id === eventId)
    if (event) {
      setEditingEvent(event)
      setShowCreateModal(true)
    }
  }

  const handleDeleteEvent = async (eventId: string) => {
    if (!eventId) return

    setIsDeleting(eventId)
    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      })

      if (response.status === 204) {
        setEvents(prev => prev.filter(event => event.id !== eventId))
        toast.success('Event deleted successfully')
        return
      }

      let errorMessage = 'Failed to delete event'
      try {
        const errorData = await response.json()
        errorMessage = errorData.error || errorData.message || errorMessage
        if (errorData.userId && errorData.ownerId) {
          errorMessage += ` (User: ${errorData.userId}, Owner: ${errorData.ownerId})`
        }
      } catch {
        errorMessage = response.statusText || errorMessage
      }

      if (response.status === 401) errorMessage = 'Please sign in to delete events'
      else if (response.status === 403) errorMessage = errorMessage || 'You do not have permission to delete this event'
      else if (response.status === 404) errorMessage = 'Event not found'

      throw new Error(errorMessage)
    } catch (error) {
      console.error('Error deleting event:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to delete event')
    } finally {
      setIsDeleting(null)
    }
  }

  const handleToggleEventStatus = async (eventId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/events/${eventId}/toggle-status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus }),
        credentials: 'include',
      })

      if (response.ok) {
        const updatedEvent = await response.json()
        setEvents(prev => prev.map(event => 
          event.id === eventId ? { ...event, isActive: updatedEvent.isActive } : event
        ))
        toast.success(`Event ${updatedEvent.isActive ? 'resumed' : 'paused'} successfully`)
      } else {
        throw new Error('Failed to toggle event status')
      }
    } catch (error) {
      console.error('Error toggling event status:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to toggle event status')
    }
  }

  const handleToggleTicketTypeStatus = async (ticketTypeId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/ticket-types/${ticketTypeId}/toggle-status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus }),
        credentials: 'include',
      })

      if (response.ok) {
        const updatedTicketType = await response.json()
        setEvents(prev => prev.map(event => ({
          ...event,
          ticketTypes: event.ticketTypes?.map(tt => 
            tt.id === ticketTypeId ? { ...tt, isActive: updatedTicketType.isActive } : tt
          )
        })))
        toast.success(`Ticket type ${updatedTicketType.isActive ? 'resumed' : 'paused'} successfully`)
      } else {
        throw new Error('Failed to toggle ticket type status')
      }
    } catch (error) {
      console.error('Error toggling ticket type status:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to toggle ticket type status')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <div className="text-muted-foreground">Loading events...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Event Management</h2>
          <p className="text-sm text-muted-foreground mt-1">Create, manage, and track your events</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Event
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Events</p>
                <p className="text-2xl font-semibold">{stats.totalEvents}</p>
              </div>
              <Calendar className="h-6 w-6 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Upcoming</p>
                <p className="text-2xl font-semibold">{stats.upcomingEvents}</p>
              </div>
              <Clock className="h-6 w-6 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Revenue</p>
                <p className="text-2xl font-semibold">₹{stats.totalRevenue.toLocaleString()}</p>
              </div>
              <DollarSign className="h-6 w-6 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Attendees</p>
                <p className="text-2xl font-semibold">{stats.totalAttendees}</p>
              </div>
              <Users className="h-6 w-6 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            type="text"
            placeholder="Search events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-background border rounded-md px-3 py-2"
          >
            <option value="all">All Status</option>
            <option value="upcoming">Upcoming</option>
            <option value="live">Live</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-background border rounded-md px-3 py-2"
          >
            <option value="date">Sort by Date</option>
            <option value="revenue">Sort by Revenue</option>
            <option value="capacity">Sort by Attendees</option>
            <option value="name">Sort by Name</option>
          </select>
        </div>
      </div>

      {/* Events */}
      {filteredEvents.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">{searchQuery || filterStatus !== "all" ? "No events found" : "No Events Yet"}</h3>
            <p className="text-muted-foreground mb-6">
              {searchQuery || filterStatus !== "all" ? "Try adjusting your search or filter settings" : "Create your first event to start attracting party-goers"}
            </p>
            {!searchQuery && filterStatus === "all" && (
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="h-4 w-4 mr-2" /> Create Your First Event
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEvents.map((event) => {
            const status = getEventStatus(event.eventDate, event.status)
            const soldPercentage = Math.min(((event._count?.tickets || event.currentRegistrations || 0) / (event.maxCapacity || 1)) * 100, 100)

            return (
              <Card key={event.id}>
                <div className="relative h-44 bg-muted overflow-hidden">
                  {event.imageUrl ? (
                    <Image src={event.imageUrl} alt={event.title} fill className="object-cover" />
                  ) : null}
                  <div className="absolute top-3 left-3">
                    <div className="flex items-center gap-2">
                      <Badge className={`${status.color} px-2.5 py-0.5 rounded-full`}>{status.label}</Badge>
                      <Badge className={`${event.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} px-2.5 py-0.5 rounded-full`}>
                        {event.isActive !== false ? 'Active' : 'Paused'}
                      </Badge>
                    </div>
                  </div>
                  <div className="absolute top-3 right-3">
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="p-2 h-auto rounded-md"
                      onClick={() => handleToggleEventStatus(event.id, event.isActive !== false)}
                    >
                      {event.isActive !== false ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
                <CardContent className="p-4">
                  <h3 className="text-lg font-semibold mb-1 line-clamp-2">{event.title}</h3>
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{event.description}</p>
                  <div className="space-y-1 mb-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2"><Calendar className="w-4 h-4" /> {formatDate(event.eventDate)}</div>
                    <div className="flex items-center gap-2"><Clock className="w-4 h-4" /> {event.startTime}</div>
                  </div>

                  {event.ticketTypes && event.ticketTypes.length > 0 && (
                    <div className="mb-3">
                      <div className="text-xs text-muted-foreground mb-1">Ticket Types</div>
                      <div className="space-y-1 text-sm">
                        {event.ticketTypes.slice(0, 2).map((tt) => (
                          <div key={tt.id} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span>{tt.name}</span>
                              <Badge className={`${tt.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} px-1.5 py-0.5 rounded-full text-xs`}>
                                {tt.isActive !== false ? 'Active' : 'Paused'}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-green-600 dark:text-green-400 font-medium">₹{tt.price}</span>
                              <span className="text-muted-foreground">({tt.soldCount}/{tt.maxQuantity || 'unlimited'})</span>
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                className="p-1 h-auto w-6 h-6"
                                onClick={() => handleToggleTicketTypeStatus(tt.id, tt.isActive !== false)}
                              >
                                {tt.isActive !== false ? (
                                  <Pause className="w-3 h-3" />
                                ) : (
                                  <Play className="w-3 h-3" />
                                )}
                              </Button>
                            </div>
                          </div>
                        ))}
                        {event.ticketTypes.length > 2 && (
                          <div className="text-xs text-muted-foreground">+{event.ticketTypes.length - 2} more</div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-1 text-xs text-muted-foreground">
                      <span>Sales Progress</span>
                      <span>{Math.round(soldPercentage)}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full" style={{ width: `${soldPercentage}%` }} />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleEditEvent(event.id)}>
                      <Edit className="w-4 h-4 mr-2" /> Edit
                    </Button>
                    <Button size="sm" variant="outline">
                      <BarChart3 className="w-4 h-4 mr-2" /> Analytics
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="outline" className="border-red-300 text-red-600 dark:text-red-400" disabled={isDeleting === event.id}>
                          {isDeleting === event.id ? (
                            <div className="h-4 w-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto" />
                          ) : (
                            <Trash2 className="w-4 h-4 mr-2" />
                          )}
                          {isDeleting === event.id ? 'Deleting...' : 'Delete'}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-yellow-500" /> Delete Event</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{event.title}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteEvent(event.id)} disabled={isDeleting === event.id}>
                            {isDeleting === event.id ? 'Deleting...' : 'Delete Event'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <CreateEventModal 
        isOpen={showCreateModal} 
        onClose={() => {
          setShowCreateModal(false)
          setEditingEvent(null)
        }} 
        clubId={clubId} 
        onEventCreated={fetchEvents} 
        event={editingEvent}
      />
    </div>
  )
}
