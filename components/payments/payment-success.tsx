"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle, Download, Share2, Calendar, MapPin, Clock } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface PaymentSuccessProps {
  ticket: any
  event: any
  payment: any
}

export default function PaymentSuccess({ ticket, event, payment }: PaymentSuccessProps) {
  const handleDownloadTicket = () => {
    // In a real app, this would generate and download a PDF ticket
    alert("Ticket download functionality would be implemented here")
  }

  const handleShareTicket = () => {
    if (navigator.share) {
      navigator.share({
        title: `My ticket for ${event.title}`,
        text: `I'm going to ${event.title} at ${event.clubs.name}!`,
        url: window.location.href,
      })
    } else {
      // Fallback for browsers that don't support Web Share API
      navigator.clipboard.writeText(window.location.href)
      alert("Link copied to clipboard!")
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-4">
      <Card className="bg-white/5 border-green-500/20 backdrop-blur-sm overflow-hidden">
        <CardContent className="p-8">
          {/* Success Header */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Payment Successful!</h1>
            <p className="text-gray-400">Your ticket has been confirmed</p>
          </div>

          {/* Ticket Details */}
          <div className="bg-gradient-to-r from-pink-500/10 to-purple-500/10 rounded-lg p-6 mb-6 border border-purple-500/20">
            <div className="flex items-center gap-4 mb-4">
              {event.clubs.logo_url && (
                <Image
                  src={event.clubs.logo_url || "/placeholder.svg"}
                  alt={event.clubs.name}
                  width={48}
                  height={48}
                  className="rounded-full"
                />
              )}
              <div>
                <h2 className="text-xl font-semibold text-white">{event.title}</h2>
                <p className="text-purple-300">{event.clubs.name}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-2 text-gray-300">
                <Calendar className="w-4 h-4" />
                <span>{new Date(event.event_date).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <Clock className="w-4 h-4" />
                <span>{event.start_time}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <MapPin className="w-4 h-4" />
                <span>{event.clubs.location}</span>
              </div>
            </div>
          </div>

          {/* Payment Details */}
          <div className="bg-white/5 rounded-lg p-4 mb-6">
            <h3 className="text-white font-semibold mb-3">Payment Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-300">
                <span>Ticket Number</span>
                <span className="font-mono">{ticket.ticket_number}</span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Amount Paid</span>
                <span>₹{payment.amount}</span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Payment Method</span>
                <span className="capitalize">{payment.payment_method}</span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Transaction Date</span>
                <span>{new Date(payment.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleDownloadTicket}
              className="flex-1 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white"
            >
              <Download className="w-4 h-4 mr-2" />
              Download Ticket
            </Button>
            <Button
              onClick={handleShareTicket}
              variant="outline"
              className="flex-1 border-purple-500/50 text-purple-400 hover:bg-purple-500/10 bg-transparent"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
          </div>

          {/* Navigation */}
          <div className="flex justify-center mt-6">
            <Link href="/dashboard/tickets">
              <Button variant="ghost" className="text-gray-400 hover:text-white">
                View All Tickets
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
