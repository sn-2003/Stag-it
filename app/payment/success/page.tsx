"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle, Home, Ticket, Calendar, MapPin, Clock } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useRouter } from "next/navigation"

interface PaymentData {
  id: string
  amount: number
  phonepeTransactionId: string
  completedAt: string
}

interface EventData {
  title: string
  date: string
  time: string
  venue: string
  clubs: {
    name: string
  }
}

export default function PaymentSuccessPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [orderId, setOrderId] = useState<string>("")
  const [payment, setPayment] = useState<PaymentData | null>(null)
  const [event, setEvent] = useState<EventData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const orderIdParam = searchParams.get("orderId")
    const paymentIdParam = searchParams.get("paymentId")
    
    if (orderIdParam) setOrderId(orderIdParam)

    if (orderIdParam || paymentIdParam) {
      fetchPaymentDetails()
    }
  }, [searchParams])

  const fetchPaymentDetails = async () => {
    try {
      const params = new URLSearchParams()
      if (orderId) params.append('orderId', orderId)
      if (searchParams.get('paymentId')) params.append('paymentId', searchParams.get('paymentId')!)

      const response = await fetch(`/api/payments/check-status?${params}`)
      const data = await response.json()

      if (data.success) {
        setPayment(data.payment)
        setEvent(data.event)
      }
    } catch (error) {
      console.error('Error fetching payment details:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoHome = () => {
    router.push('/')
  }

  const handleViewTickets = () => {
    router.push('/dashboard/tickets')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-pink-900 to-red-900 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-pink-900 to-red-900 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-6">
        {/* Success Header */}
        <Card className="bg-white/5 border-green-500/20 backdrop-blur-sm overflow-hidden">
          <CardHeader className="text-center pb-6">
            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold text-white mb-2">
              Payment Successful!
            </CardTitle>
            <p className="text-gray-400">
              {payment ? `Order ID: ${orderId} | Transaction ID: ${payment.phonepeTransactionId}` : 'Your payment has been processed successfully!'}
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Payment Summary */}
            {payment && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-300">Amount Paid:</span>
                  <span className="text-2xl font-bold text-white">₹{payment.amount}</span>
                </div>
                <div className="flex justify-between items-center text-sm text-gray-400">
                  <span>Payment Date:</span>
                  <span>{new Date(payment.completedAt).toLocaleString()}</span>
                </div>
              </div>
            )}

            {/* Event Details */}
            {event && (
              <div className="bg-gradient-to-r from-pink-500/10 to-purple-500/10 rounded-lg p-6 border border-purple-500/20">
                <h3 className="text-xl font-bold text-white mb-4">{event.title}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-300">
                    <Calendar className="w-4 h-4 text-purple-400" />
                    <span>{new Date(event.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <Clock className="w-4 h-4 text-blue-400" />
                    <span>{event.time}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <MapPin className="w-4 h-4 text-red-400" />
                    <span>{event.venue}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <span className="w-4 h-4 bg-green-400 rounded-full"></span>
                    <span>{event.clubs?.name}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Success Message */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <p className="text-gray-300 text-center">
                🎉 Your tickets have been generated and are ready! You can view all your tickets in your dashboard.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button 
                onClick={handleViewTickets}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
              >
                <Ticket className="w-4 h-4 mr-2" />
                View My Tickets
              </Button>
              
              <Button 
                variant="outline" 
                onClick={handleGoHome}
                className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
              >
                <Home className="w-4 h-4 mr-2" />
                Go to Homepage
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Information */}
        <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-white mb-4">What's Next?</h3>
            <div className="space-y-3 text-sm text-gray-300">
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <span>Your tickets are now available in your dashboard</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Please arrive at least 30 minutes before the event start time</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Bring a valid ID proof along with your ticket for verification</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>Tickets are non-transferable and non-refundable</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400 mt-1">•</span>
                <span>In case of any issues, contact support at support@stag-it.com</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
