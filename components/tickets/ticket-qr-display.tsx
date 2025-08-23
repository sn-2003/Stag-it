"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { generateTicketQR } from "@/lib/qr-code"
import { QrCode, Download, Share2, Calendar, MapPin, Clock } from "lucide-react"

interface Ticket {
  id: string
  eventId: string
  userId: string
  ticketStatus: string
  createdAt: string
  usedAt?: string
  event: {
    title: string
    eventDate: string
    startTime: string
    club: {
      name: string
      address: string
      location: string
    }
  }
}

interface TicketQRDisplayProps {
  ticket: Ticket
}

export function TicketQRDisplay({ ticket }: TicketQRDisplayProps) {
  const [qrCode, setQrCode] = useState<string>("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    generateQR()
  }, [ticket.id])

  const generateQR = async () => {
    try {
      const qrDataURL = await generateTicketQR(ticket.id, ticket.eventId, ticket.userId)
      setQrCode(qrDataURL)
    } catch (error) {
      console.error("Error generating QR code:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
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

  const getStatusBadge = () => {
    const colors = {
      ACTIVE: "bg-green-500/20 text-green-400 border-green-500/30",
      USED: "bg-gray-500/20 text-gray-400 border-gray-500/30",
      CANCELLED: "bg-red-500/20 text-red-400 border-red-500/30",
    }

    const status = ticket.ticketStatus as keyof typeof colors
    const displayStatus = status === 'ACTIVE' ? 'Confirmed' : status === 'USED' ? 'Used' : 'Cancelled'

    return (
      <Badge className={colors[status] || colors.ACTIVE}>
        {displayStatus}
      </Badge>
    )
  }

  const downloadQR = () => {
    if (!qrCode) return

    const link = document.createElement("a")
    link.download = `ticket-${ticket.id}.png`
    link.href = qrCode
    link.click()
  }

  const shareTicket = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Ticket for ${ticket.event.title}`,
          text: `My ticket for ${ticket.event.title} at ${ticket.event.club.name}`,
          url: window.location.href,
        })
      } catch (error) {
        console.log("Error sharing:", error)
      }
    }
  }

  return (
    <Card className="bg-gray-900/50 border-gray-800 max-w-md mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="text-xl bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">
          {ticket.event.title}
        </CardTitle>
        <div className="flex justify-center">
          <Badge className={
            ticket.ticketStatus === "ACTIVE" ? "bg-green-500/20 text-green-400 border-green-500/30" :
            ticket.ticketStatus === "USED" ? "bg-gray-500/20 text-gray-400 border-gray-500/30" :
            "bg-red-500/20 text-red-400 border-red-500/30"
          }>
            {ticket.ticketStatus.charAt(0).toUpperCase() + ticket.ticketStatus.slice(1).toLowerCase()}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Event Details */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-pink-500" />
            <span>{formatDate(ticket.event.eventDate)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-pink-500" />
            <span>{formatTime(ticket.event.startTime)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-pink-500" />
            <div>
              <div>{ticket.event.club.name}</div>
              <div className="text-gray-400 text-xs">
                {ticket.event.club.address}, {ticket.event.club.location}
              </div>
            </div>
          </div>
        </div>

        {/* QR Code */}
        <div className="text-center">
          <div className="bg-white p-4 rounded-lg inline-block mb-4">
            {loading ? (
              <div className="w-64 h-64 bg-gray-200 rounded flex items-center justify-center">
                <QrCode className="h-16 w-16 text-gray-400" />
              </div>
            ) : qrCode ? (
              <img src={qrCode || "/placeholder.svg"} alt="Ticket QR Code" className="w-64 h-64" />
            ) : (
              <div className="w-64 h-64 bg-gray-200 rounded flex items-center justify-center">
                <span className="text-gray-500">Failed to generate QR</span>
              </div>
            )}
          </div>

          <p className="text-xs text-gray-400 mb-4">Show this QR code at the venue for entry</p>

          {ticket.ticketStatus === "ACTIVE" && (
            <div className="flex gap-2 justify-center">
              <Button
                onClick={downloadQR}
                variant="outline"
                size="sm"
                className="border-gray-700 hover:bg-gray-800 bg-transparent"
                disabled={!qrCode}
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button
                onClick={shareTicket}
                variant="outline"
                size="sm"
                className="border-gray-700 hover:bg-gray-800 bg-transparent"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          )}
        </div>

        {/* Usage Info */}
        {ticket.usedAt && (
          <div className="text-center p-3 bg-gray-800/50 rounded-lg">
            <p className="text-sm text-gray-400">Used on {new Date(ticket.usedAt).toLocaleString("en-IN")}</p>
          </div>
        )}

        {/* Ticket ID */}
        <div className="text-center">
          <p className="text-xs text-gray-500">Ticket ID: {ticket.id.slice(0, 8)}...</p>
        </div>
      </CardContent>
    </Card>
  )
}
