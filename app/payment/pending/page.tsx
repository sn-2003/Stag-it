"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Clock, RefreshCw, ArrowLeft, XCircle, CheckCircle, AlertCircle, Loader2 } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useRouter } from "next/navigation"

interface PaymentStatus {
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  message: string
  estimatedTime?: string
}

export default function PaymentPending() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [orderId, setOrderId] = useState<string>("")
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [pollCount, setPollCount] = useState(0)
  const [timeElapsed, setTimeElapsed] = useState(0)
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true)

  const MAX_POLL_COUNT = 60 // Poll for up to 5 minutes (60 * 5 seconds)
  const POLL_INTERVAL = 5000 // Poll every 5 seconds

  useEffect(() => {
    const orderIdParam = searchParams.get("orderId")
    if (orderIdParam) {
      setOrderId(orderIdParam)
    }
  }, [searchParams])

  useEffect(() => {
    if (!orderId) return

    const checkPaymentStatus = async () => {
      try {
        const response = await fetch(`/api/payments/check-status?orderId=${orderId}`)
        const data = await response.json()

        if (data.success) {
          setPaymentStatus({
            status: data.payment.paymentStatus,
            message: data.message || 'Payment is being processed',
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
      router.push('/events')
    }
  }

  const toggleAutoRefresh = () => {
    setAutoRefreshEnabled(!autoRefreshEnabled)
  }

  const getStatusIcon = () => {
    if (isLoading) {
      return <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
    }
    
    switch (paymentStatus?.status) {
      case 'COMPLETED':
        return <CheckCircle className="w-10 h-10 text-green-400" />
      case 'FAILED':
      case 'CANCELLED':
        return <XCircle className="w-10 h-10 text-red-400" />
      default:
        return <Clock className="w-10 h-10 text-yellow-400" />
    }
  }

  const getStatusColor = () => {
    if (isLoading) {
      return 'bg-blue-500/10 border-blue-500/20'
    }
    
    switch (paymentStatus?.status) {
      case 'COMPLETED':
        return 'bg-green-500/10 border-green-500/20'
      case 'FAILED':
      case 'CANCELLED':
        return 'bg-red-500/10 border-red-500/20'
      default:
        return 'bg-yellow-500/10 border-yellow-500/20'
    }
  }

  const getProgressPercentage = () => {
    const maxTime = 300 // 5 minutes
    return Math.min(100, (timeElapsed / maxTime) * 100)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-pink-900 to-red-900 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-6">
        {/* Main Pending Card */}
        <Card className="bg-white/5 border-yellow-500/20 backdrop-blur-sm overflow-hidden">
          <CardHeader className="text-center pb-6">
            <div className={`w-20 h-20 ${getStatusColor()} rounded-full flex items-center justify-center mx-auto mb-4`}>
              {getStatusIcon()}
            </div>
            <CardTitle className="text-3xl font-bold text-white mb-2">
              {isLoading ? 'Checking Payment Status' : 'Payment Processing'}
            </CardTitle>
            <p className="text-gray-400">
              Order ID: {orderId || 'Unknown'}
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Status Message */}
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
              <p className="text-gray-300 text-center">
                {isLoading ? 'Please wait while we check your payment status...' : paymentStatus?.message}
              </p>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-gray-400">
                <span>Processing Time</span>
                <span>{getEstimatedTimeRemaining()} remaining</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-yellow-500 to-orange-500 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${getProgressPercentage()}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>0:00</span>
                <span>5:00</span>
              </div>
            </div>

            {/* Auto Refresh Status */}
            <div className="flex items-center justify-between bg-gray-800/50 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <RefreshCw className={`w-4 h-4 ${autoRefreshEnabled ? 'text-green-400' : 'text-gray-400'}`} />
                <span className="text-sm text-gray-300">
                  Auto Refresh {autoRefreshEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleAutoRefresh}
                className="text-gray-400 hover:text-white"
              >
                {autoRefreshEnabled ? 'Disable' : 'Enable'}
              </Button>
            </div>

            {/* Polling Status */}
            {autoRefreshEnabled && (
              <div className="text-center text-sm text-gray-400">
                Checking status automatically... ({pollCount}/{MAX_POLL_COUNT} checks)
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button 
                onClick={handleManualRefresh}
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white disabled:opacity-50"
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
                className="w-full border-red-600 text-red-400 hover:bg-red-600/10"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Cancel Payment
              </Button>
            </div>

            {/* Warning for long pending */}
            {timeElapsed > 120 && (
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-4">
                <div className="flex items-center gap-2 text-orange-400 mb-2">
                  <AlertCircle className="w-4 h-4" />
                  <span className="font-semibold">Taking Longer Than Expected</span>
                </div>
                <p className="text-sm text-gray-300">
                  Your payment is taking longer than usual to process. This can happen due to bank processing times or network issues. 
                  If it doesn't complete soon, please contact support.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* What's Happening */}
        <Card className="bg-white/5 border-gray-600/20 backdrop-blur-sm">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-white mb-4">What's Happening?</h3>
            <div className="space-y-4 text-sm text-gray-300">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs text-white font-bold">1</span>
                </div>
                <div>
                  <p className="font-medium text-white">Payment Initiated</p>
                  <p className="text-gray-400">You've completed the payment process with PhonePe</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs text-white font-bold">2</span>
                </div>
                <div>
                  <p className="font-medium text-white">Bank Processing</p>
                  <p className="text-gray-400">Your bank is processing the transaction (usually 1-5 minutes)</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs text-white font-bold">3</span>
                </div>
                <div>
                  <p className="font-medium text-white">Confirmation</p>
                  <p className="text-gray-400">Once confirmed, you'll receive your tickets automatically</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Support Information */}
        <Card className="bg-white/5 border-gray-600/20 backdrop-blur-sm">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Need Help?</h3>
            <div className="space-y-3 text-sm text-gray-300">
              <div className="flex items-center gap-2">
                <span className="text-blue-400">Email:</span>
                <span>support@stag-it.com</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-green-400">Hours:</span>
                <span>24/7 for payment issues</span>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                Include your Order ID ({orderId}) when contacting support for faster assistance.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
