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
  Filter,
  TrendingUp,
  Clock,
  MapPin,
  Star,
  Eye,
  MoreVertical,
  Download,
  Share2,
  Settings,
  BarChart3,
  AlertTriangle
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
  imageUrl?: string
  currentRegistrations: number
  revenue: number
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
        // Add mock data for demo purposes
        const enhancedData = data.map((event: Event) => ({
          ...event,
          revenue: Math.floor(Math.random() * 50000) + 5000,
          status: event.status || (new Date(event.eventDate) > new Date() ? 'UPCOMING' : 'COMPLETED')
        }))
        setEvents(enhancedData)
      }
    } catch (error) {
      console.error("Error fetching events:", error)
      // Set demo data for development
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
          imageUrl: "/placeholder.svg",
          currentRegistrations: 342,
          revenue: 34200,
          ticketTypes: [
            { id: "1", name: "Early Bird", price: 1500, maxQuantity: 100, soldCount: 95 },
            { id: "2", name: "Regular", price: 2000, maxQuantity: 300, soldCount: 247 }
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
        UPCOMING: { label: "Upcoming", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
        LIVE: { label: "Live Now", color: "bg-red-500/20 text-red-400 border-red-500/30" },
        COMPLETED: { label: "Completed", color: "bg-green-500/20 text-green-400 border-green-500/30" },
        CANCELLED: { label: "Cancelled", color: "bg-gray-500/20 text-gray-400 border-gray-500/30" }
      }
      return statuses[status as keyof typeof statuses] || statuses.UPCOMING
    }

    const eventDate = new Date(date)
    const now = new Date()

    if (eventDate < now) {
      return { label: "Completed", color: "bg-green-500/20 text-green-400 border-green-500/30" }
    } else if (eventDate.getTime() - now.getTime() < 24 * 60 * 60 * 1000) {
      return { label: "Today", color: "bg-red-500/20 text-red-400 border-red-500/30" }
    } else {
      return { label: "Upcoming", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" }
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
    // Handle edit event
    console.log("Edit event:", eventId)
  }

  const handleDeleteEvent = async (eventId: string) => {
    if (!eventId) return
    
    setIsDeleting(eventId)
    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      })

      if (response.status === 204) {
        // Remove the event from the list
        setEvents(prev => prev.filter(event => event.id !== eventId))
        toast.success('Event deleted successfully')
        return;
      }

      // Handle error responses
      let errorMessage = 'Failed to delete event';
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
        
        // Add more context to the error message if available
        if (errorData.userId && errorData.ownerId) {
          errorMessage += ` (User: ${errorData.userId}, Owner: ${errorData.ownerId})`;
        }
      } catch (e) {
        // If response is not JSON, use status text
        errorMessage = response.statusText || errorMessage;
      }

      // Handle specific status codes
      if (response.status === 401) {
        errorMessage = 'Please sign in to delete events';
      } else if (response.status === 403) {
        errorMessage = errorMessage || 'You do not have permission to delete this event';
      } else if (response.status === 404) {
        errorMessage = 'Event not found';
      }

      throw new Error(errorMessage);
    } catch (error) {
      console.error('Error deleting event:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to delete event')
    } finally {
      setIsDeleting(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-gray-400">Loading events...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Enhanced Header with Stats */}
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Event Management
              </span>
            </h2>
            <p className="text-gray-400 mt-1">Create, manage, and track your events</p>
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white px-6 py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-blue-500/25"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Event
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Events</p>
                  <p className="text-2xl font-bold text-white">{stats.totalEvents}</p>
                </div>
                <Calendar className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Upcoming</p>
                  <p className="text-2xl font-bold text-white">{stats.upcomingEvents}</p>
                </div>
                <Clock className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Revenue</p>
                  <p className="text-2xl font-bold text-white">₹{stats.totalRevenue.toLocaleString()}</p>
                </div>
                <DollarSign className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Attendees</p>
                  <p className="text-2xl font-bold text-white">{stats.totalAttendees}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Search and Filters */}
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-cyan-600/20 rounded-xl blur-lg opacity-0 hover:opacity-100 transition-all duration-300" />
            <div className="relative flex items-center bg-black/40 backdrop-blur-xl border border-white/20 rounded-xl">
              <Search className="absolute left-4 text-gray-400 w-5 h-5" />
              <Input
                type="text"
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-4 py-3 bg-transparent border-none text-white placeholder:text-gray-400 focus:ring-0 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-black/40 backdrop-blur-xl border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-400"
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
              className="bg-black/40 backdrop-blur-xl border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-400"
            >
              <option value="date">Sort by Date</option>
              <option value="revenue">Sort by Revenue</option>
              <option value="capacity">Sort by Attendees</option>
              <option value="name">Sort by Name</option>
            </select>
          </div>
        </div>
      </div>

      {/* Enhanced Events Display */}
      {filteredEvents.length === 0 ? (
        <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
          <CardContent className="p-12 text-center">
            <div className="w-24 h-24 bg-gradient-to-r from-blue-600/20 to-cyan-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Calendar className="h-12 w-12 text-blue-400" />
            </div>
            <h3 className="text-2xl font-semibold text-white mb-3">
              {searchQuery || filterStatus !== "all" ? "No events found" : "No Events Yet"}
            </h3>
            <p className="text-gray-400 text-lg mb-8">
              {searchQuery || filterStatus !== "all" 
                ? "Try adjusting your search or filter settings"
                : "Create your first event to start attracting party-goers"
              }
            </p>
            {!searchQuery && filterStatus === "all" && (
              <Button
                onClick={() => setShowCreateModal(true)}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-blue-500/25"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Event
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => {
            const status = getEventStatus(event.eventDate, event.status)
            const soldPercentage = Math.min(((event._count?.tickets || event.currentRegistrations || 0) / (event.maxCapacity || 1)) * 100, 100)
            
            return (
              <Card
                key={event.id}
                className="group bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden hover:bg-black/60 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-blue-500/25"
              >
                {/* Event Image */}
                <div className="relative h-48 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 overflow-hidden">
                  {event.imageUrl ? (
                    <Image
                      src={event.imageUrl}
                      alt={event.title}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Calendar className="w-16 h-16 text-blue-400/50" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  
                  {/* Status Badge */}
                  <div className="absolute top-4 left-4">
                    <Badge className={`${status.color} px-3 py-1 border rounded-full backdrop-blur-sm`}>
                      {status.label}
                    </Badge>
                  </div>

                  {/* Action Menu */}
                  <div className="absolute top-4 right-4">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="bg-black/40 backdrop-blur-sm hover:bg-black/60 text-white p-2 h-auto rounded-xl"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Quick Stats */}
                  <div className="absolute bottom-4 right-4 flex gap-2">
                    <div className="bg-black/40 backdrop-blur-sm rounded-lg px-2 py-1 text-xs text-white">
                      <Users className="w-3 h-3 inline mr-1" />
                      {event.currentRegistrations}
                    </div>
                    <div className="bg-black/40 backdrop-blur-sm rounded-lg px-2 py-1 text-xs text-green-400">
                      <DollarSign className="w-3 h-3 inline mr-1" />
                      ₹{event.revenue?.toLocaleString() || '0'}
                    </div>
                  </div>
                </div>

                <CardContent className="p-6">
                  <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-300 transition-colors duration-300 line-clamp-2">
                    {event.title}
                  </h3>

                  <p className="text-gray-400 text-sm mb-4 line-clamp-2">{event.description}</p>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span className="text-sm">{formatDate(event.eventDate)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-400">
                      <Clock className="w-4 h-4" />
                      <span className="text-sm">{event.startTime}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-400">
                      <Users className="w-4 h-4" />
                      <span className="text-sm">
                        {event.currentRegistrations}/{event.maxCapacity} registered
                      </span>
                    </div>
                  </div>

                  {/* Ticket Types */}
                  {event.ticketTypes && event.ticketTypes.length > 0 && (
                    <div className="mb-4">
                      <div className="text-xs text-gray-400 mb-2">Ticket Types</div>
                      <div className="space-y-1">
                        {event.ticketTypes.slice(0, 2).map((tt) => (
                          <div key={tt.id} className="flex items-center justify-between text-xs">
                            <span className="text-gray-300">{tt.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-green-400 font-medium">₹{tt.price}</span>
                              <span className="text-gray-500">({tt.soldCount}/{tt.maxQuantity || 'unlimited'})</span>
                            </div>
                          </div>
                        ))}
                        {event.ticketTypes.length > 2 && (
                          <div className="text-xs text-gray-500">+{event.ticketTypes.length - 2} more</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs text-gray-400">Sales Progress</span>
                      <span className="text-xs text-gray-400">{Math.round(soldPercentage)}%</span>
                    </div>
                    <div className="w-full bg-gray-800/50 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${soldPercentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/20 text-white hover:bg-white/10 rounded-xl transition-all duration-300 hover:scale-105"
                      onClick={() => handleEditEvent(event.id)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/20 text-white hover:bg-white/10 rounded-xl transition-all duration-300 hover:scale-105"
                    >
                      <BarChart3 className="w-4 h-4 mr-2" />
                      Analytics
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-500/30 text-red-500 hover:bg-red-500/10 rounded-xl transition-all duration-300 hover:scale-105"
                          disabled={isDeleting === event.id}
                        >
                          {isDeleting === event.id ? (
                            <div className="h-4 w-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto" />
                          ) : (
                            <Trash2 className="w-4 h-4 mr-2" />
                          )}
                          {isDeleting === event.id ? 'Deleting...' : 'Delete'}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-gray-900 border-gray-800">
                        <AlertDialogHeader>
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-yellow-500" />
                            <AlertDialogTitle className="text-white">Delete Event</AlertDialogTitle>
                          </div>
                          <AlertDialogDescription className="pt-2 text-gray-300">
                            Are you sure you want to delete "{event.title}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="border-gray-700 text-white hover:bg-gray-800">
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction 
                            onClick={() => handleDeleteEvent(event.id)}
                            className="bg-red-600 hover:bg-red-700 text-white"
                            disabled={isDeleting === event.id}
                          >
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
        onClose={() => setShowCreateModal(false)}
        clubId={clubId}
        onEventCreated={fetchEvents}
      />
    </div>
  )
}
