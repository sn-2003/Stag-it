"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { TicketQRDisplay } from "@/components/tickets/ticket-qr-display"
import { Ticket, Calendar, ArrowLeft } from "lucide-react"
import Link from "next/link"

interface TicketData {
  id: string
  event_id: string
  user_id: string
  status: string
  created_at: string
  used_at?: string
  event: {
    id: string
    title: string
    date: string
    time: string
    price: number
    club: {
      id: string
      name: string
      address: string
      city: string
    }
  }
}

export default function TicketsView() {
  const [tickets, setTickets] = useState<TicketData[]>([])
  const [selectedTicket, setSelectedTicket] = useState<TicketData | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    fetchTickets()
  }, [])

  const fetchTickets = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("tickets")
        .select(`
          *,
          event:events(
            id,
            title,
            date,
            time,
            price,
            club:clubs(
              id,
              name,
              address,
              city
            )
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      if (error) throw error
      setTickets(data || [])
    } catch (error) {
      console.error("Error fetching tickets:", error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const colors = {
      confirmed: "bg-green-500/20 text-green-400 border-green-500/30",
      used: "bg-gray-500/20 text-gray-400 border-gray-500/30",
      cancelled: "bg-red-500/20 text-red-400 border-red-500/30",
    }

    return (
      <Badge className={colors[status as keyof typeof colors] || colors.confirmed}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading tickets...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-white/10">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
            My Tickets
          </h1>
          <p className="text-gray-400">View and manage your event tickets</p>
        </div>
      </div>

      {tickets.length === 0 ? (
        <Card className="bg-gray-900/50 border-gray-800">
          <CardContent className="p-12 text-center">
            <Ticket className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No tickets yet</h3>
            <p className="text-gray-400 mb-6">Start exploring events and book your first ticket!</p>
            <Link href="/dashboard">
              <Button className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white">
                Browse Events
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tickets.map((ticket) => (
            <Card
              key={ticket.id}
              className="bg-gray-900/50 border-gray-800 hover:border-pink-500/30 transition-colors cursor-pointer"
              onClick={() => setSelectedTicket(ticket)}
            >
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-2">{ticket.event.title}</CardTitle>
                    {getStatusBadge(ticket.status)}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <Calendar className="h-4 w-4" />
                    {formatDate(ticket.event.date)} at {ticket.event.time}
                  </div>
                  <div className="text-sm text-gray-400">{ticket.event.club.name}</div>
                  <div className="text-sm text-gray-400">
                    {ticket.event.club.address}, {ticket.event.club.city}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-800">
                  <div className="text-green-400 font-semibold">₹{ticket.event.price}</div>
                  <div className="text-xs text-gray-500">#{ticket.id.slice(0, 8)}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* QR Code Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="relative max-w-md w-full">
            <Button
              onClick={() => setSelectedTicket(null)}
              variant="ghost"
              size="sm"
              className="absolute -top-12 right-0 text-gray-300 hover:text-white z-10"
            >
              ✕ Close
            </Button>
            <TicketQRDisplay ticket={selectedTicket} />
          </div>
        </div>
      )}
    </div>
  )
}
