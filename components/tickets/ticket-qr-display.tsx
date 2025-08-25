"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { generateTicketQR } from "@/lib/qr-code"
import { 
  QrCode, 
  Download, 
  Share2, 
  Calendar, 
  MapPin, 
  Clock,
  User,
  Ticket,
  Star,
  CheckCircle,
  AlertCircle,
  XCircle,
  Sparkles,
  Copy
} from "lucide-react"

interface TicketData {
  id: string
  eventId: string
  userId: string
  ticketStatus: string
  createdAt: string
  usedAt?: string
  quantity: number
  event: {
    title: string
    eventDate: string
    startTime: string
    imageUrl?: string
    club: {
      name: string
      address: string
      location: string
      logoUrl?: string
    }
  }
  ticketType?: {
    name: string
    price: number
  }
}

interface TicketQRDisplayProps {
  ticket: TicketData
}

export function TicketQRDisplay({ ticket }: TicketQRDisplayProps) {
  const [qrCode, setQrCode] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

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

  const getStatusInfo = () => {
    const statuses = {
      ACTIVE: {
        color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
        label: "Valid Ticket",
        icon: CheckCircle,
        description: "Ready for entry"
      },
      USED: {
        color: "bg-gray-500/20 text-gray-400 border-gray-500/30",
        label: "Used",
        icon: XCircle,
        description: "Already scanned"
      },
      CANCELLED: {
        color: "bg-red-500/20 text-red-400 border-red-500/30",
        label: "Cancelled",
        icon: AlertCircle,
        description: "Not valid for entry"
      },
    }

    return statuses[ticket.ticketStatus as keyof typeof statuses] || statuses.ACTIVE
  }

  const downloadQR = () => {
    if (!qrCode) return

    const link = document.createElement("a")
    link.download = `ticket-${ticket.id.slice(0, 8)}-${ticket.event.title.replace(/[^a-zA-Z0-9]/g, '-')}.png`
    link.href = qrCode
    link.click()
  }

  const shareTicket = async () => {
    if (navigator.share && qrCode) {
      try {
        // Convert data URL to blob
        const response = await fetch(qrCode)
        const blob = await response.blob()
        const file = new File([blob], `ticket-${ticket.id.slice(0, 8)}.png`, { type: 'image/png' })

        await navigator.share({
          title: `Ticket for ${ticket.event.title}`,
          text: `My ticket for ${ticket.event.title} at ${ticket.event.club.name}`,
          files: [file]
        })
      } catch (error) {
        console.log("Error sharing:", error)
        fallbackShare()
      }
    } else {
      fallbackShare()
    }
  }

  const fallbackShare = async () => {
    try {
      await navigator.clipboard.writeText(
        `I'm going to ${ticket.event.title} at ${ticket.event.club.name} on ${formatDate(ticket.event.eventDate)}!`
      )
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.log("Fallback share failed:", error)
    }
  }

  const copyTicketId = async () => {
    try {
      await navigator.clipboard.writeText(ticket.id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.log("Copy failed:", error)
    }
  }

  const statusInfo = getStatusInfo()
  const StatusIcon = statusInfo.icon

  return (
    <Card className="bg-gradient-to-br from-black/60 to-black/40 border-white/20 backdrop-blur-xl rounded-3xl overflow-hidden shadow-2xl max-w-md mx-auto">
      {/* Header with Event Image */}
      <div className="relative h-32 bg-gradient-to-br from-purple-500/30 to-pink-500/30 overflow-hidden">
        {ticket.event.imageUrl ? (
          <img
            src={ticket.event.imageUrl}
            alt={ticket.event.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <Sparkles className="w-12 h-12 text-purple-400/50" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
        
        {/* Club Logo and Status */}
        <div className="absolute bottom-4 left-4 flex items-center gap-3">
          {ticket.event.club.logoUrl ? (
            <img
              src={ticket.event.club.logoUrl}
              alt={ticket.event.club.name}
              className="w-10 h-10 rounded-full border-2 border-white/30"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-purple-500/20 border-2 border-white/30 flex items-center justify-center">
              <Star className="w-5 h-5 text-white" />
            </div>
          )}
          <div>
            <div className="text-white font-medium text-sm">{ticket.event.club.name}</div>
            <div className="text-white/70 text-xs">{ticket.event.club.location}</div>
          </div>
        </div>

        <div className="absolute top-4 right-4">
          <Badge className={`${statusInfo.color} px-3 py-1 flex items-center gap-2 border rounded-full backdrop-blur-sm`}>
            <StatusIcon className="w-3 h-3" />
            {statusInfo.label}
          </Badge>
        </div>
      </div>

      <CardHeader className="pb-3">
        <CardTitle className="text-xl text-center">
          <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent line-clamp-2">
            {ticket.event.title}
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Event Details */}
        <div className="grid grid-cols-1 gap-3">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors duration-300">
            <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
              <Calendar className="h-4 w-4 text-purple-400" />
            </div>
            <div>
              <div className="text-white font-medium">{formatDate(ticket.event.eventDate)}</div>
              <div className="text-gray-400 text-sm">Event Date</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors duration-300">
            <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
              <Clock className="h-4 w-4 text-purple-400" />
            </div>
            <div>
              <div className="text-white font-medium">{formatTime(ticket.event.startTime)}</div>
              <div className="text-gray-400 text-sm">Start Time</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors duration-300">
            <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
              <MapPin className="h-4 w-4 text-purple-400" />
            </div>
            <div className="flex-1">
              <div className="text-white font-medium">{ticket.event.club.name}</div>
              <div className="text-gray-400 text-sm line-clamp-2">
                {ticket.event.club.address}
              </div>
            </div>
          </div>

          {ticket.ticketType && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors duration-300">
              <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20">
                <Ticket className="h-4 w-4 text-purple-400" />
              </div>
              <div>
                <div className="text-white font-medium">
                  {ticket.ticketType.name} × {ticket.quantity}
                </div>
                <div className="text-emerald-400 text-sm font-medium">
                  ₹{(ticket.ticketType.price * ticket.quantity).toLocaleString()}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* QR Code Section */}
        <div className="text-center">
          <div className="relative mb-4">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl blur-xl animate-pulse-glow" />
            <div className="relative bg-white p-6 rounded-2xl shadow-2xl">
              {loading ? (
                <div className="w-48 h-48 bg-gray-100 rounded-xl flex items-center justify-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
                </div>
              ) : qrCode ? (
                <img 
                  src={qrCode || "/placeholder.svg"} 
                  alt="Ticket QR Code" 
                  className="w-48 h-48 mx-auto rounded-xl"
                />
              ) : (
                <div className="w-48 h-48 bg-gray-100 rounded-xl flex items-center justify-center">
                  <div className="text-center">
                    <QrCode className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                    <span className="text-gray-500 text-sm">Failed to generate QR</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <p className="text-sm text-gray-400 mb-2">{statusInfo.description}</p>
          <p className="text-xs text-gray-500 mb-6">Show this QR code at the venue for entry</p>

          {/* Action Buttons */}
          {ticket.ticketStatus === "ACTIVE" && qrCode && (
            <div className="grid grid-cols-2 gap-3 mb-6">
              <Button
                onClick={downloadQR}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 backdrop-blur-sm rounded-xl transition-all duration-300 hover:scale-105"
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button
                onClick={shareTicket}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 backdrop-blur-sm rounded-xl transition-all duration-300 hover:scale-105"
              >
                <Share2 className="h-4 w-4 mr-2" />
                {copied ? "Copied!" : "Share"}
              </Button>
            </div>
          )}
        </div>

        {/* Usage Information */}
        {ticket.usedAt && (
          <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-green-400" />
              <span className="text-sm font-medium text-green-400">Ticket Used</span>
            </div>
            <p className="text-sm text-gray-400">
              Scanned on {new Date(ticket.usedAt).toLocaleString("en-IN")}
            </p>
          </div>
        )}

        {/* Ticket ID */}
        <div className="border-t border-white/10 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 mb-1">Ticket ID</p>
              <p className="text-sm text-gray-300 font-mono">
                {ticket.id.slice(0, 8)}...{ticket.id.slice(-4)}
              </p>
            </div>
            <Button
              onClick={copyTicketId}
              variant="ghost"
              size="sm"
              className="text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all duration-300"
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
