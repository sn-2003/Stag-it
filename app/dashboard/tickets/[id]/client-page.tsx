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
  Copy,
  ArrowLeft
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface TicketData {
  id: string
  eventId: string
  userId: string
  ticketStatus: string
  ticketNumber: string
  qrCodeData: string
  purchaseDate: string
  amountPaid: number
  paymentMethod: string
  quantity: number
  usedAt?: string
  attendeeName?: string | null
  attendeeEmail?: string | null
  createdAt: string
  updatedAt: string
  event: {
    id: string
    title: string
    eventDate: string
    startTime: string
    imageUrl?: string | null
    club: {
      id: string
      name: string
      address: string
      location: string
      logoUrl?: string | null
    }
  }
  ticketType?: {
    id: string
    name: string
    description?: string | null
    price: number
  } | null
  user: {
    id: string
    name: string
    email: string
  }
}

export default function TicketDetailClient({ ticket }: { ticket: TicketData }) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("")
  const [isGenerating, setIsGenerating] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const generateQR = async () => {
      try {
        setIsGenerating(true)
        const url = await generateTicketQR(ticket.id, ticket.eventId, ticket.userId)
        setQrCodeUrl(url)
      } catch (error) {
        console.error("Error generating QR code:", error)
      } finally {
        setIsGenerating(false)
      }
    }

    generateQR()
  }, [ticket])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  }

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }

  const getStatusBadge = (ticketStatus: string) => {
    const statuses = {
      ACTIVE: {
        color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
        label: "Active",
        icon: CheckCircle
      },
      USED: {
        color: "bg-gray-500/20 text-gray-400 border-gray-500/30", 
        label: "Used",
        icon: CheckCircle
      },
      CANCELLED: {
        color: "bg-red-500/20 text-red-400 border-red-500/30",
        label: "Cancelled", 
        icon: XCircle
      },
    }

    const status = statuses[ticketStatus as keyof typeof statuses] || statuses.ACTIVE
    const Icon = status.icon

    return (
      <Badge className={`${status.color} px-4 py-2 flex items-center gap-2 border rounded-full text-sm font-medium`}>
        <Icon className="w-4 h-4" />
        {status.label}
      </Badge>
    )
  }

  const downloadQRCode = () => {
    if (qrCodeUrl) {
      const link = document.createElement('a')
      link.href = qrCodeUrl
      link.download = `ticket-${ticket.ticketNumber}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  const copyTicketNumber = () => {
    navigator.clipboard.writeText(ticket.ticketNumber)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const shareTicket = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Ticket for ${ticket.event.title}`,
          text: `My ticket for ${ticket.event.title} on ${formatDate(ticket.event.eventDate)}`,
          url: window.location.href
        })
      } catch (error) {
        console.log('Error sharing:', error)
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const isEventUpcoming = new Date(ticket.event.eventDate) > new Date()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <div className="mb-8">
          <Link href="/dashboard/tickets">
            <Button
              variant="ghost"
              size="sm"
              className="text-gray-300 hover:text-white hover:bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 transition-all duration-300 hover:scale-105"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to My Tickets
            </Button>
          </Link>
        </div>

        <div className="max-w-4xl mx-auto">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-white mb-2">
                  {ticket.event.title}
                </h1>
                <div className="flex items-center gap-4">
                  {getStatusBadge(ticket.ticketStatus)}
                  {isEventUpcoming && ticket.ticketStatus === 'ACTIVE' && (
                    <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 px-4 py-2 rounded-full">
                      Upcoming Event
                    </Badge>
                  )}
                </div>
              </div>
              
              {/* Club Logo */}
              <div className="flex-shrink-0 ml-6">
                {ticket.event.club.logoUrl ? (
                  <Image
                    src={ticket.event.club.logoUrl}
                    alt={ticket.event.club.name}
                    width={60}
                    height={60}
                    className="rounded-full border-2 border-white/20"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-purple-500/20 border-2 border-white/20 flex items-center justify-center">
                    <Star className="w-8 h-8 text-white" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Ticket Information */}
            <div className="space-y-6">
              {/* Event Details Card */}
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-purple-400" />
                    Event Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-400">Date</div>
                      <div className="text-white font-medium">
                        {formatDate(ticket.event.eventDate)}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-400">Time</div>
                      <div className="text-white font-medium">
                        {formatTime(ticket.event.startTime)}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-400">Venue</div>
                      <div className="text-white font-medium">
                        {ticket.event.club.name}
                      </div>
                      <div className="text-sm text-gray-400">
                        {ticket.event.club.address}, {ticket.event.club.location}
                      </div>
                    </div>
                  </div>

                  {ticket.event.imageUrl && (
                    <div className="mt-4">
                      <div className="text-sm text-gray-400 mb-2">Event Image</div>
                      <Image
                        src={ticket.event.imageUrl}
                        alt={ticket.event.title}
                        width={400}
                        height={200}
                        className="w-full h-48 object-cover rounded-lg"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* User and Guest Information Card */}
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                    <User className="w-5 h-5 text-purple-400" />
                    User & Guest Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Ticket Owner Information */}
                  <div className="space-y-3">
                    <div className="text-sm text-purple-400 font-medium border-b border-white/10 pb-2">
                      Ticket Owner
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-purple-400" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-400">Name</div>
                        <div className="text-white font-medium">
                          {ticket.user.name || 'Not provided'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400">Email</div>
                        <div className="text-white font-medium">
                          {ticket.user.email || 'Not provided'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Attendee Information (if different from owner) */}
                  {(ticket.attendeeName || ticket.attendeeEmail) && (
                    <div className="space-y-3 pt-3 border-t border-white/10">
                      <div className="text-sm text-emerald-400 font-medium border-b border-white/10 pb-2">
                        Attendee Information
                      </div>
                      {ticket.attendeeName && (
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                            <User className="w-4 h-4 text-emerald-400" />
                          </div>
                          <div>
                            <div className="text-sm text-gray-400">Attendee Name</div>
                            <div className="text-white font-medium">
                              {ticket.attendeeName}
                            </div>
                          </div>
                        </div>
                      )}
                      {ticket.attendeeEmail && (
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-teal-500/20 flex items-center justify-center flex-shrink-0">
                            <svg className="w-4 h-4 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                          </div>
                          <div>
                            <div className="text-sm text-gray-400">Attendee Email</div>
                            <div className="text-white font-medium">
                              {ticket.attendeeEmail}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* No Attendee Info Message */}
                  {!ticket.attendeeName && !ticket.attendeeEmail && (
                    <div className="text-center py-4">
                      <div className="text-sm text-gray-400">
                        No specific attendee information provided. Ticket owner details will be used for verification.
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Ticket Information Card */}
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                    <Ticket className="w-5 h-5 text-purple-400" />
                    Ticket Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm text-gray-400">Ticket Number</div>
                      <div className="text-white font-medium flex items-center gap-2">
                        {ticket.ticketNumber}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={copyTicketNumber}
                          className="h-6 w-6 p-0 hover:bg-white/10"
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                        {copied && <span className="text-xs text-emerald-400">Copied!</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm text-gray-400">Purchase Date</div>
                      <div className="text-white font-medium">
                        {formatDateTime(ticket.purchaseDate)}
                      </div>
                    </div>
                  </div>

                  {ticket.ticketType && (
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm text-gray-400">Ticket Type</div>
                        <div className="text-white font-medium">
                          {ticket.ticketType.name} × {ticket.quantity}
                        </div>
                        {ticket.ticketType.description && (
                          <div className="text-sm text-gray-400">
                            {ticket.ticketType.description}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm text-gray-400">Amount Paid</div>
                      <div className="text-emerald-400 font-bold text-lg">
                        ₹{ticket.amountPaid.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {ticket.paymentMethod && (
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm text-gray-400">Payment Method</div>
                        <div className="text-white font-medium">
                          {ticket.paymentMethod}
                        </div>
                      </div>
                    </div>
                  )}

                  {ticket.usedAt && (
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm text-gray-400">Used At</div>
                        <div className="text-white font-medium">
                          {formatDateTime(ticket.usedAt)}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column - QR Code */}
            <div className="space-y-6">
              {/* QR Code Card */}
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-purple-400" />
                    Ticket QR Code
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                  {isGenerating ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400 mb-4"></div>
                      <p className="text-gray-400">Generating QR Code...</p>
                    </div>
                  ) : qrCodeUrl ? (
                    <div className="space-y-6">
                      <div className="bg-white p-4 rounded-xl inline-block">
                        <Image
                          src={qrCodeUrl}
                          alt="Ticket QR Code"
                          width={200}
                          height={200}
                          className="w-48 h-48"
                        />
                      </div>
                      
                      <div className="space-y-3">
                        <Button
                          onClick={downloadQRCode}
                          className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-xl py-3 font-medium transition-all duration-300 hover:scale-105"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download QR Code
                        </Button>
                        
                        <Button
                          onClick={shareTicket}
                          variant="outline"
                          className="w-full border-white/20 text-white hover:bg-white/10 rounded-xl py-3 font-medium transition-all duration-300 hover:scale-105"
                        >
                          <Share2 className="w-4 h-4 mr-2" />
                          Share Ticket
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                      <p className="text-red-400">Failed to generate QR code</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Important Information */}
              <Card className="bg-black/40 border-white/10 backdrop-blur-xl rounded-2xl overflow-hidden">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-semibold text-white flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-purple-400" />
                    Important Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-gray-300">
                      Show this QR code at the venue for entry
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-gray-300">
                      Keep your ticket safe and do not share with others
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-gray-300">
                      Arrive at least 30 minutes before the event starts
                    </div>
                  </div>
                  
                  {ticket.ticketStatus === 'ACTIVE' && isEventUpcoming && (
                    <div className="flex items-start gap-3">
                      <Sparkles className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-blue-300">
                        This ticket is valid for the upcoming event
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
