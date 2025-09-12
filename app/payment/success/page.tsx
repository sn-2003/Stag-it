"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle, Home, Ticket, Calendar, MapPin, Clock, CreditCard, Shield } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useRouter } from "next/navigation"
import { Suspense } from "react"

interface PaymentData {
  id: string
  amount: number
  phonepeTransactionId: string
  completedAt: string
  ticket?: {
    id: string
    ticketNumber: string
  } | null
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

function PaymentSuccessContent() {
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

      if (data.payment) {
        setPayment(data.payment)
        setEvent(data.payment.event)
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
    if (payment?.ticket) {
      router.push(`/dashboard/tickets/${payment.ticket.id}`)
    } else {
      router.push('/dashboard/tickets')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-400"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full space-y-6">
        {/* Success Header */}
        <Card className="bg-white shadow-lg border-0 overflow-hidden">
          <CardHeader className="text-center pb-6 bg-green-50 border-b">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 mb-2">
              Payment Successful!
            </CardTitle>
            <p className="text-slate-600 text-sm font-mono">
              {payment ? `Order ID: ${orderId}` : 'Your payment has been processed successfully!'}
            </p>
            {payment && (
              <p className="text-slate-500 text-xs font-mono">
                Transaction ID: {payment.phonepeTransactionId}
              </p>
            )}
          </CardHeader>
          
          <CardContent className="space-y-6 p-6">
            {/* Payment Summary */}
            {payment && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-slate-700 font-medium">Amount Paid:</span>
                  <span className="text-2xl font-bold text-green-700">₹{payment.amount}</span>
                </div>
                <div className="flex justify-between items-center text-sm text-slate-600">
                  <span>Payment Date:</span>
                  <span>{new Date(payment.completedAt).toLocaleString()}</span>
                </div>
              </div>
            )}

            

            {/* Success Message */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 text-center font-medium">
                🎉 Your tickets have been generated and are ready! You can view all your tickets in your dashboard.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button 
                onClick={handleViewTickets}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3"
              >
                <Ticket className="w-4 h-4 mr-2" />
                View My Ticket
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
        <Card className="bg-white shadow-md border-0">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-green-600" />
              <h3 className="text-lg font-semibold text-slate-900">What's Next?</h3>
            </div>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-start gap-3 bg-green-50 rounded-lg p-3">
                <span className="text-green-600 mt-1 font-bold">✓</span>
                <span>Your ticket is now ready! Click below to view your ticket with QR code</span>
              </div>
              <div className="flex items-start gap-3 bg-blue-50 rounded-lg p-3">
                <span className="text-blue-600 mt-1">•</span>
                <span>Please arrive at least 30 minutes before the event start time</span>
              </div>
              <div className="flex items-start gap-3 bg-blue-50 rounded-lg p-3">
                <span className="text-blue-600 mt-1">•</span>
                <span>Bring a valid ID proof along with your ticket for verification</span>
              </div>
              <div className="flex items-start gap-3 bg-blue-50 rounded-lg p-3">
                <span className="text-blue-600 mt-1">•</span>
                <span>Tickets are non-transferable and non-refundable</span>
              </div>
              <div className="flex items-start gap-3 bg-blue-50 rounded-lg p-3">
                <span className="text-blue-600 mt-1">•</span>
                <span>In case of any issues, contact support at nikhil24112003@gmail.com</span>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Security Note */}
        <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-1">
          <CreditCard className="w-3 h-3" />
          <span>Your payment information is secure and encrypted</span>
        </div>
      </div>
    </div>
  )
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading success page...</p>
        </div>
      </div>
    }>
      <PaymentSuccessContent />
    </Suspense>
  )
}
