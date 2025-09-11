"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { TicketQRDisplay } from "@/components/tickets/ticket-qr-display"
import { 
  Ticket, 
  Calendar, 
  ArrowLeft, 
  Search, 
  Filter,
  SortAsc,
  MapPin,
  Clock,
  Star,
  Download,
  QrCode,
  Sparkles
} from "lucide-react"
import Link from "next/link"

interface TicketData {
  id: string
  eventId: string
  userId: string
  ticketStatus: string
  ticketNumber: string
  qrCodeData: string
  purchaseDate: string
  amountPaid: number
  paymentMethod?: string
  quantity: number
  usedAt?: string
  createdAt: string
  updatedAt: string
  event: {
    id: string
    title: string
    eventDate: string
    startTime: string
    ticketPrice: number
    imageUrl?: string
    club: {
      id: string
      name: string
      address: string
      location: string
      logoUrl?: string
    }
  }
  ticketType: {
    id: string
    name: string
    description?: string
    price: number
  }
}

interface TicketsViewProps {
  tickets: TicketData[]
}

export default function TicketsView({ tickets: initialTickets }: TicketsViewProps) {
  const [tickets, setTickets] = useState<TicketData[]>(initialTickets)
  const [selectedTicket, setSelectedTicket] = useState<TicketData | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [sortBy, setSortBy] = useState<string>("date")

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = ticket.event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         ticket.event.club.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = filterStatus === "all" || ticket.ticketStatus.toLowerCase() === filterStatus.toLowerCase()
    return matchesSearch && matchesFilter
  }).sort((a, b) => {
    if (sortBy === "date") {
      return new Date(b.event.eventDate).getTime() - new Date(a.event.eventDate).getTime()
    }
    return a.event.title.localeCompare(b.event.title)
  })

  const getStatusBadge = (ticketStatus: string) => {
    const statuses = {
      ACTIVE: {
        color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
        label: "Active",
        icon: "●"
      },
      USED: {
        color: "bg-gray-500/20 text-gray-400 border-gray-500/30", 
        label: "Used",
        icon: "✓"
      },
      CANCELLED: {
        color: "bg-red-500/20 text-red-400 border-red-500/30",
        label: "Cancelled", 
        icon: "✕"
      },
    }

    const status = statuses[ticketStatus as keyof typeof statuses] || statuses.ACTIVE

    return (
      <Badge className={`${status.color} px-3 py-1 flex items-center gap-2 border rounded-full`}>
        <span className="text-xs">{status.icon}</span>
        {status.label}
      </Badge>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  }

  const isUpcoming = (eventDate: string) => {
    return new Date(eventDate) > new Date()
  }

  const getTicketCount = (status: string) => {
    return tickets.filter(t => status === "all" || t.ticketStatus.toLowerCase() === status.toLowerCase()).length
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white">
      {/* Advanced Background Effects */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-black to-black" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-pink-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob" />
        <div className="absolute bottom-1/4 left-1/3 w-96 h-96 bg-blue-600/10 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Enhanced Header */}
        <div className="mb-8">
          {/* Back Button */}
          <div className="mb-4">
            <Link href="/dashboard">
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-300 hover:text-white hover:bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 transition-all duration-300 hover:scale-105"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>

          {/* Page Title */}
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-white/10">
              <Ticket className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">
                <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  My Tickets
                </span>
              </h1>
              <p className="text-gray-400">Manage and view your event tickets</p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-white">{tickets.length}</div>
                <div className="text-sm text-gray-400">Total Tickets</div>
              </CardContent>
            </Card>
            <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-emerald-400">{getTicketCount("active")}</div>
                <div className="text-sm text-gray-400">Active</div>
              </CardContent>
            </Card>
            <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-gray-400">{getTicketCount("used")}</div>
                <div className="text-sm text-gray-400">Used</div>
              </CardContent>
            </Card>
            <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-purple-400">
                  ₹{tickets.reduce((sum, t) => sum + (t.ticketType?.price || 0) * t.quantity, 0).toLocaleString()}
                </div>
                <div className="text-sm text-gray-400">Total Spent</div>
              </CardContent>
            </Card>
          </div>

          {/* Enhanced Search and Filters */}
          <div className="flex flex-col lg:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-xl blur-lg opacity-0 hover:opacity-100 transition-all duration-300" />
              <div className="relative flex items-center bg-black/40 backdrop-blur-xl border border-white/20 rounded-xl">
                <Search className="absolute left-4 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Search tickets by event or club..."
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
                className="bg-black/40 backdrop-blur-xl border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-400"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="used">Used</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-black/40 backdrop-blur-xl border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-400"
              >
                <option value="date">Sort by Date</option>
                <option value="name">Sort by Name</option>
              </select>
            </div>
          </div>
        </div>

        {/* Enhanced Content */}
        {filteredTickets.length === 0 ? (
          <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden">
            <CardContent className="p-12 text-center">
              <div className="w-24 h-24 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Ticket className="w-12 h-12 text-purple-400" />
              </div>
              <h3 className="text-2xl font-semibold text-white mb-3">
                {searchQuery || filterStatus !== "all" ? "No tickets found" : "No tickets yet"}
              </h3>
              <p className="text-gray-400 text-lg mb-8">
                {searchQuery || filterStatus !== "all" 
                  ? "Try adjusting your search or filter settings" 
                  : "Start exploring events and book your first ticket!"
                }
              </p>
              {!searchQuery && filterStatus === "all" && (
                <Link href="/dashboard">
                  <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-purple-500/25">
                    <Sparkles className="w-4 h-4 mr-2" />
                    Browse Events
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTickets.map((ticket) => (
              <Card
                key={ticket.id}
                className="group bg-black/40 border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden hover:bg-black/60 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/25 cursor-pointer"
                onClick={() => setSelectedTicket(ticket)}
              >
                {/* Event Image */}
                <div className="relative h-48 bg-gradient-to-br from-purple-500/20 to-pink-500/20 overflow-hidden">
                  {ticket.event.imageUrl ? (
                    <img
                      src={ticket.event.imageUrl}
                      alt={ticket.event.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Calendar className="w-16 h-16 text-purple-400/50" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  
                  {/* Status Badge */}
                  <div className="absolute top-4 right-4">
                    {getStatusBadge(ticket.ticketStatus)}
                  </div>

                  {/* Upcoming Badge */}
                  {isUpcoming(ticket.event.eventDate) && ticket.ticketStatus === 'ACTIVE' && (
                    <div className="absolute top-4 left-4">
                      <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 px-3 py-1 rounded-full">
                        Upcoming
                      </Badge>
                    </div>
                  )}

                  {/* Club Logo */}
                  <div className="absolute bottom-4 left-4 flex items-center gap-2">
                    {ticket.event.club.logoUrl ? (
                      <img
                        src={ticket.event.club.logoUrl}
                        alt={ticket.event.club.name}
                        className="w-8 h-8 rounded-full border-2 border-white/20"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-purple-500/20 border-2 border-white/20 flex items-center justify-center">
                        <Star className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>
                </div>

                <CardContent className="p-6">
                  <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-300 transition-colors duration-300 line-clamp-2">
                    {ticket.event.title}
                  </h3>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span className="text-sm">
                        {formatDate(ticket.event.eventDate)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-400">
                      <Clock className="w-4 h-4" />
                      <span className="text-sm">
                        {formatTime(ticket.event.startTime)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-400">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm truncate">
                        {ticket.event.club.name}
                      </span>
                    </div>
                  </div>

                  {/* Ticket Type */}
                  {ticket.ticketType && (
                    <div className="mb-4">
                      <Badge variant="secondary" className="bg-purple-600/20 text-purple-300 border-purple-500/30 rounded-full">
                        {ticket.ticketType.name} × {ticket.quantity}
                      </Badge>
                    </div>
                  )}

                  {/* Price and ID */}
                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <div className="text-emerald-400 font-bold text-lg">
                      ₹{ticket.ticketType ? (ticket.ticketType.price * ticket.quantity).toLocaleString() : 0}
                    </div>
                    <div className="text-xs text-gray-500">
                      #{ticket.id.slice(0, 8)}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 border-white/20 text-white hover:bg-white/10 rounded-xl transition-all duration-300 hover:scale-105"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedTicket(ticket)
                      }}
                    >
                      <QrCode className="w-4 h-4 mr-2" />
                      View QR
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Enhanced QR Code Modal */}
        {selectedTicket && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-50 flex items-center justify-center p-4 animate-slide-up">
            <div className="relative max-w-md w-full">
              <Button
                onClick={() => setSelectedTicket(null)}
                variant="ghost"
                size="sm"
                className="absolute -top-12 right-0 text-gray-300 hover:text-white z-10 bg-black/40 backdrop-blur-sm rounded-xl px-4 py-2"
              >
                ✕ Close
              </Button>
              <TicketQRDisplay ticket={selectedTicket} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
