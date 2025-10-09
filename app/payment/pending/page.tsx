"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Clock, RefreshCw, ArrowLeft, XCircle, CheckCircle, AlertCircle, Loader2, CreditCard, Shield } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useRouter } from "next/navigation"
import { Suspense } from "react"

interface PaymentStatus {
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  message: string
  estimatedTime?: string
}

function PaymentPendingContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [orderId, setOrderId] = useState<string>("")
  const [eventId, setEventId] = useState<string>("")
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [pollCount, setPollCount] = useState(0)
  const [timeElapsed, setTimeElapsed] = useState(0)
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true)

  const MAX_POLL_COUNT = 60 // Poll for up to 5 minutes (60 * 5 seconds)
  const POLL_INTERVAL = 5000 // Poll every 5 seconds

  useEffect(() => {
    const orderIdParam = searchParams.get("orderId")
    const eventIdParam = searchParams.get("eventId")
    if (orderIdParam) {
      setOrderId(orderIdParam)
    }
    if (eventIdParam) {
      setEventId(eventIdParam)
    }
  }, [searchParams])

  useEffect(() => {
    if (!orderId) return

    const checkPaymentStatus = async () => {
      try {
        const response = await fetch(`/api/payments/check-status?orderId=${orderId}`)
        const data = await response.json()

        if (data.payment) {
          setPaymentStatus({
            status: data.payment.paymentStatus,
            message: 'Payment is being processed',
            estimatedTime: data.estimatedTime
          })

          // Redirect if payment is completed or failed
          if (data.payment.paymentStatus === 'COMPLETED') {
            router.push(`/payment/success?orderId=${orderId}&paymentId=${data.payment.id}`)
            return
          } else if (data.payment.paymentStatus === 'FAILED' || data.payment.paymentStatus === 'CANCELLED') {
            router.push(`/payment/failure?orderId=${orderId}&code=${data.payment.errorCode || 'PAYMENT_FAILED'}`)
            return
          }
        } else {
          setPaymentStatus({
            status: 'PENDING',
            message: 'Unable to fetch payment status. Please wait...'
          })
        }
      } catch (error) {
        console.error('Error checking payment status:', error)
        setPaymentStatus({
          status: 'PENDING',
          message: 'Network error while checking status. Please wait...'
        })
      } finally {
        setIsLoading(false)
      }
    }

    // Initial check
    checkPaymentStatus()

    // Set up polling
    let pollInterval: NodeJS.Timeout
    if (autoRefreshEnabled && pollCount < MAX_POLL_COUNT) {
      pollInterval = setInterval(() => {
        setPollCount(prev => prev + 1)
        checkPaymentStatus()
      }, POLL_INTERVAL)
    }

    // Set up timer
    const timer = setInterval(() => {
      setTimeElapsed(prev => prev + 1)
    }, 1000)

    return () => {
      if (pollInterval) clearInterval(pollInterval)
      clearInterval(timer)
    }
  }, [orderId, pollCount, autoRefreshEnabled, router])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const getEstimatedTimeRemaining = () => {
    const totalEstimatedTime = 300 // 5 minutes in seconds
    const remaining = Math.max(0, totalEstimatedTime - timeElapsed)
    return formatTime(remaining)
  }

  const handleManualRefresh = () => {
    setPollCount(0)
    setTimeElapsed(0)
    setIsLoading(true)
    // Trigger immediate re-check
    setTimeout(() => {
      window.location.reload()
    }, 100)
  }

  const handleCancelPayment = () => {
    if (confirm('Are you sure you want to cancel this payment? You may need to start over.')) {
      if (eventId) {
        router.push(`/events/${eventId}`)
      } else {
        router.push('/events')
      }
    }
  }

  const toggleAutoRefresh = () => {
    setAutoRefreshEnabled(!autoRefreshEnabled)
  }

  const getStatusIcon = () => {
    if (isLoading) {
      return <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
    }
    
    switch (paymentStatus?.status) {
      case 'COMPLETED':
        return <CheckCircle className="w-8 h-8 text-green-600" />
      case 'FAILED':
      case 'CANCELLED':
        return <XCircle className="w-8 h-8 text-red-600" />
      default:
        return <Clock className="w-8 h-8 text-yellow-600" />
    }
  }

  const getStatusColor = () => {
    if (isLoading) {
      return 'bg-blue-100 border-blue-200'
    }
    
    switch (paymentStatus?.status) {
      case 'COMPLETED':
        return 'bg-green-100 border-green-200'
      case 'FAILED':
      case 'CANCELLED':
        return 'bg-red-100 border-red-200'
      default:
        return 'bg-yellow-100 border-yellow-200'
    }
  }

  const getProgressPercentage = () => {
    const maxTime = 300 // 5 minutes
    return Math.min(100, (timeElapsed / maxTime) * 100)
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full space-y-6">
        {/* Main Pending Card */}
        <Card className="bg-white shadow-lg border-0 overflow-hidden">
          <CardHeader className="text-center pb-6 bg-yellow-50 border-b">
            <div className={`w-16 h-16 ${getStatusColor()} rounded-full flex items-center justify-center mx-auto mb-4`}>
              {getStatusIcon()}
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 mb-2">
              {isLoading ? 'Checking Payment Status' : 'Payment Processing'}
            </CardTitle>
            <p className="text-slate-600 text-sm font-mono">
              Order ID: {orderId || 'Unknown'}
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6 p-6">
            {/* Status Message */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-slate-700 text-center leading-relaxed">
                {isLoading ? 'Please wait while we check your payment status...' : paymentStatus?.message}
              </p>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-slate-600">
                <span className="font-medium">Processing Time</span>
                <span className="text-yellow-600 font-medium">{getEstimatedTimeRemaining()} remaining</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-yellow-500 to-orange-500 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${getProgressPercentage()}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>0:00</span>
                <span>5:00</span>
              </div>
            </div>

            {/* Auto Refresh Status */}
            <div className="flex items-center justify-between bg-slate-50 rounded-lg p-3 border border-slate-200">
              <div className="flex items-center gap-2">
                <RefreshCw className={`w-4 h-4 ${autoRefreshEnabled ? 'text-green-600' : 'text-slate-400'}`} />
                <span className="text-sm text-slate-700">
                  Auto Refresh {autoRefreshEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleAutoRefresh}
                className="text-gray-400 hover:text-white"
              >
                {autoRefreshEnabled ? 'Disable' : 'Enable'}
              </Button>
            </div>

            {/* Polling Status */}
            {autoRefreshEnabled && (
              <div className="text-center text-sm text-slate-500 bg-blue-50 rounded-lg py-2 px-4">
                Checking status automatically... ({pollCount}/{MAX_POLL_COUNT} checks)
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button 
                onClick={handleManualRefresh}
                disabled={isLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 font-medium py-3"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                {isLoading ? 'Checking...' : 'Check Status Now'}
              </Button>
              
              <Button 
                variant="outline" 
                onClick={() => router.push('/events')}
                className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Browse Other Events
              </Button>

              <Button 
                variant="outline"
                onClick={handleCancelPayment}
                className="w-full border-red-600 text-red-400 hover:bg-white-600/10"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Cancel Payment
              </Button>
            </div>

            {/* Warning for long pending */}
            {timeElapsed > 120 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-amber-700 mb-2">
                  <AlertCircle className="w-4 h-4" />
                  <span className="font-semibold">Taking Longer Than Expected</span>
                </div>
                <p className="text-sm text-slate-700">
                  Your payment is taking longer than usual to process. This can happen due to bank processing times or network issues. 
                  If it doesn't complete soon, please contact support.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* What's Happening */}
        <Card className="bg-white shadow-md border-0">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-slate-900">What's Happening?</h3>
            </div>
            <div className="space-y-4 text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs text-white font-bold">1</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900">Payment Initiated</p>
                  <p className="text-slate-600">You've completed the payment process with PhonePe</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-yellow-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs text-white font-bold">2</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900">Bank Processing</p>
                  <p className="text-slate-600">Your bank is processing the transaction (usually 1-5 minutes)</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs text-white font-bold">3</span>
                </div>
                <div>
                  <p className="font-medium text-slate-900">Confirmation</p>
                  <p className="text-slate-600">Once confirmed, you'll receive your tickets automatically</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Support Information */}
        <Card className="bg-white shadow-md border-0">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-green-600" />
              <h3 className="text-lg font-semibold text-slate-900">Need Help?</h3>
            </div>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-3">
                <span className="text-blue-600 font-medium">Email:</span>
                <span>nikhil24112003@gmail.com</span>
              </div>
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-3">
                <span className="text-green-600 font-medium">Hours:</span>
                <span>24/7 for payment issues</span>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-4">
                <p className="text-xs text-amber-800">
                  <strong>Please include:</strong> Order ID ({orderId}) when contacting support for faster assistance.
                </p>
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

export default function PaymentPending() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading payment status...</p>
        </div>
      </div>
    }>
      <PaymentPendingContent />
    </Suspense>
  )
}
