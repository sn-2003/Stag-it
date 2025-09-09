"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
  Users, 
  Search, 
  Filter, 
  Download, 
  Mail,
  Phone,
  Calendar,
  DollarSign,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react"

interface RegistrationTrackerProps {
  clubId: string
}

interface Registration {
  id: string
  user: {
    id: string
    fullName: string
    email: string
    phone?: string
  }
  event: {
    id: string
    title: string
    eventDate: string
    ticketPrice: number
    ticketType?: {
      id: string
      name: string
    }
  }
  ticket: {
    id: string
    ticketNumber: string
    ticketStatus: string
    purchaseDate: string
    usedAt?: string
    quantity: number
  }
  payment: {
    id: string
    amount: number
    paymentStatus: string
    paymentMethod: string
  }
}

export function RegistrationTracker({ clubId }: RegistrationTrackerProps) {
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [filteredRegistrations, setFilteredRegistrations] = useState<Registration[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [eventFilter, setEventFilter] = useState("all")
  const [events, setEvents] = useState<any[]>([])

  useEffect(() => {
    fetchRegistrations()
    fetchEvents()
  }, [clubId])

  useEffect(() => {
    filterRegistrations()
  }, [registrations, searchQuery, statusFilter, eventFilter])

  const fetchRegistrations = async () => {
    try {
      const response = await fetch(`/api/club/${clubId}/registrations`)
      if (response.ok) {
        const data = await response.json()
        setRegistrations(data)
      }
    } catch (error) {
      console.error("Error fetching registrations:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchEvents = async () => {
    try {
      const response = await fetch(`/api/club/${clubId}/events`)
      if (response.ok) {
        const data = await response.json()
        setEvents(data)
      }
    } catch (error) {
      console.error("Error fetching events:", error)
    }
  }

  const filterRegistrations = () => {
    let filtered = registrations

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(reg =>
        reg.user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        reg.user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        reg.event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        reg.ticket.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(reg => reg.ticket.ticketStatus.toLowerCase() === statusFilter)
    }

    // Event filter
    if (eventFilter !== "all") {
      filtered = filtered.filter(reg => reg.event.id === eventFilter)
    }

    setFilteredRegistrations(filtered)
  }

  const getStatusBadge = (status: string) => {
    const colors = {
      active: "bg-green-500/20 text-green-400 border-green-500/30",
      used: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      cancelled: "bg-red-500/20 text-red-400 border-red-500/30",
      refunded: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    }

    return (
      <Badge className={colors[status.toLowerCase() as keyof typeof colors] || colors.active}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  const getPaymentStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-400" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-400" />
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-400" />
      default:
        return <Clock className="h-4 w-4 text-gray-400" />
    }
  }

  const exportRegistrations = () => {
    const csvContent = [
      ["Name", "Email", "Phone", "Event", "Ticket Number", "Status", "Amount", "Purchase Date"],
      ...filteredRegistrations.map(reg => [
        reg.user.fullName,
        reg.user.email,
        reg.user.phone || "",
        reg.event.title,
        reg.ticket.ticketNumber,
        reg.ticket.ticketStatus,
        reg.payment.amount.toString(),
        new Date(reg.ticket.purchaseDate).toLocaleDateString()
      ])
    ].map(row => row.join(",")).join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `registrations-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading registrations...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Registration Tracker</h2>
        <Button
          onClick={exportRegistrations}
          className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
        >
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search by name, email, event, or ticket number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/10 border-blue-500/50 text-white"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-white/10 border border-blue-500/50 text-white rounded-md"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="used">Used</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </select>
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="px-3 py-2 bg-white/10 border border-blue-500/50 text-white rounded-md"
            >
              <option value="all">All Events</option>
              {events.map(event => (
                <option key={event.id} value={event.id}>{event.title}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Registrations</p>
                <p className="text-xl font-bold text-white">{filteredRegistrations.length}</p>
              </div>
              <Users className="h-6 w-6 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Active Tickets</p>
                <p className="text-xl font-bold text-white">
                  {filteredRegistrations.filter(r => r.ticket.ticketStatus === "ACTIVE").length}
                </p>
              </div>
              <CheckCircle className="h-6 w-6 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Used Tickets</p>
                <p className="text-xl font-bold text-white">
                  {filteredRegistrations.filter(r => r.ticket.ticketStatus === "USED").length}
                </p>
              </div>
              <Calendar className="h-6 w-6 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Revenue</p>
                <p className="text-xl font-bold text-white">
                  ₹{filteredRegistrations.reduce((sum, r) => sum + Number(r.payment.amount), 0).toLocaleString()}
                </p>
              </div>
              <DollarSign className="h-6 w-6 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Registrations Table */}
      <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Users className="h-5 w-5 text-blue-500" />
            Registrations ({filteredRegistrations.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredRegistrations.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">No registrations found</h3>
              <p className="text-gray-400">Try adjusting your search criteria</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left py-3 px-4 text-gray-300">User</th>
                    <th className="text-left py-3 px-4 text-gray-300">Event</th>
                    <th className="text-left py-3 px-4 text-gray-300">Ticket</th>
                    <th className="text-left py-3 px-4 text-gray-300">Payment</th>
                    <th className="text-left py-3 px-4 text-gray-300">Status</th>
                    <th className="text-left py-3 px-4 text-gray-300">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRegistrations.map((registration) => (
                    <tr key={registration.id} className="border-b border-gray-800 hover:bg-white/5">
                      <td className="py-4 px-4">
                        <div>
                          <p className="font-semibold text-white">{registration.user.fullName}</p>
                          <div className="flex items-center gap-2 text-sm text-gray-400">
                            <Mail className="h-3 w-3" />
                            {registration.user.email}
                          </div>
                          {registration.user.phone && (
                            <div className="flex items-center gap-2 text-sm text-gray-400">
                              <Phone className="h-3 w-3" />
                              {registration.user.phone}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div>
                          <p className="font-semibold text-white">{registration.event.title}</p>
                          <p className="text-sm text-gray-400">
                            {new Date(registration.event.eventDate).toLocaleDateString()}
                          </p>
                          {registration.event.ticketType && (
                            <p className="text-xs text-purple-400">
                              {registration.event.ticketType.name} × {registration.ticket.quantity}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div>
                          <p className="font-mono text-sm text-white">{registration.ticket.ticketNumber}</p>
                          {registration.ticket.usedAt && (
                            <p className="text-xs text-gray-400">
                              Used: {new Date(registration.ticket.usedAt).toLocaleString()}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          {getPaymentStatusIcon(registration.payment.paymentStatus)}
                          <div>
                            <p className="font-semibold text-white">₹{registration.payment.amount}</p>
                            <p className="text-xs text-gray-400 capitalize">
                              {registration.payment.paymentMethod}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        {getStatusBadge(registration.ticket.ticketStatus)}
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm text-gray-300">
                          {new Date(registration.ticket.purchaseDate).toLocaleDateString()}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}