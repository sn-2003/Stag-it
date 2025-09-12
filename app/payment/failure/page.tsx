"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { XCircle, RefreshCw, ArrowLeft, HelpCircle, Clock, AlertTriangle, CreditCard, Shield } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useRouter } from "next/navigation"
import { Suspense } from "react"

interface PaymentFailureProps {
  orderId: string
  code: string
}

function PaymentFailureContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [orderId, setOrderId] = useState<string>("")
  const [errorCode, setErrorCode] = useState<string>("")
  const [errorDetails, setErrorDetails] = useState<{
    title: string
    description: string
    retryable: boolean
    supportNeeded: boolean
  } | null>(null)

  useEffect(() => {
    const orderIdParam = searchParams.get("orderId")
    const codeParam = searchParams.get("code")
    
    if (orderIdParam) setOrderId(orderIdParam)
    if (codeParam) setErrorCode(codeParam)

    // Determine error details based on error code
    if (codeParam) {
      const errorMap: Record<string, { title: string; description: string; retryable: boolean; supportNeeded: boolean }> = {
        'PAYMENT_FAILED': {
          title: 'Payment Failed',
          description: 'Your payment could not be processed. This could be due to insufficient funds, network issues, or bank restrictions.',
          retryable: true,
          supportNeeded: false
        },
        'PAYMENT_CANCELLED': {
          title: 'Payment Cancelled',
          description: 'You cancelled the payment process. No charges were made to your account.',
          retryable: true,
          supportNeeded: false
        },
        'INSUFFICIENT_FUNDS': {
          title: 'Insufficient Funds',
          description: 'Your payment method has insufficient funds to complete this transaction.',
          retryable: false,
          supportNeeded: false
        },
        'TIMEOUT': {
          title: 'Payment Timeout',
          description: 'The payment process took too long to complete. Please try again.',
          retryable: true,
          supportNeeded: false
        },
        'NETWORK_ERROR': {
          title: 'Network Error',
          description: 'There was a network issue during payment processing. Please check your connection and try again.',
          retryable: true,
          supportNeeded: false
        },
        'INVALID_PAYMENT_METHOD': {
          title: 'Invalid Payment Method',
          description: 'The selected payment method is invalid or not supported.',
          retryable: true,
          supportNeeded: false
        },
        'MAX_RETRIES_EXCEEDED': {
          title: 'Maximum Retries Exceeded',
          description: 'You have reached the maximum number of retry attempts for this payment.',
          retryable: false,
          supportNeeded: true
        },
        'RETRY_TOO_SOON': {
          title: 'Please Wait Before Retrying',
          description: 'You must wait 15 minutes between retry attempts. Please try again later.',
          retryable: false,
          supportNeeded: false
        }
      }

      setErrorDetails(errorMap[codeParam] || {
        title: 'Payment Failed',
        description: 'An unknown error occurred during payment processing.',
        retryable: false,
        supportNeeded: true
      })
    }
  }, [searchParams])

  const handleRetry = async () => {
    if (orderId) {
      try {
        // Fetch payment details to get the event ID
        const response = await fetch(`/api/payments/check-status?orderId=${orderId}`)
        const data = await response.json()
        
        if (data.payment?.event?.id) {
          // Navigate to the correct event page with retry parameters
          router.push(`/events/${data.payment.event.id}?retry=true&paymentId=${data.payment.id}`)
        } else {
          // Fallback to events page if can't get event details
          router.push('/events')
        }
      } catch (error) {
        console.error('Error fetching payment details for retry:', error)
        router.push('/events')
      }
    } else {
      router.push('/events')
    }
  }

  const handleContactSupport = () => {
    // Open support email or redirect to support page
    window.location.href = 'mailto:nikhil24112003@gmail.com?subject=Payment%20Failure&body=Order%20ID:%20' + orderId + '%0AError%20Code:%20' + errorCode
  }

  if (!errorDetails) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-400"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full space-y-6">
        {/* Main Failure Card */}
        <Card className="bg-white shadow-lg border-0 overflow-hidden">
          <CardHeader className="text-center pb-6 bg-red-50 border-b">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-red-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 mb-2">
              {errorDetails.title}
            </CardTitle>
            <p className="text-slate-600 text-sm font-mono">
              Order ID: {orderId || 'Unknown'}
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6 p-6">
            {/* Error Description */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-slate-700 text-center leading-relaxed">
                {errorDetails.description}
              </p>
            </div>

            {/* Error Code */}
            {errorCode && (
              <div className="flex items-center justify-center gap-2 text-sm text-slate-600 bg-slate-50 rounded-lg py-2 px-4">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span className="font-medium">Error Code: {errorCode}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              {errorDetails.retryable && (
                <Button 
                  onClick={handleRetry}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Retry Payment
                </Button>
              )}
              
              <Button 
                variant="outline" 
                onClick={() => router.push('/events')}
                className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Browse Events
              </Button>

              {errorDetails.supportNeeded && (
                <Button 
                  variant="outline"
                  onClick={handleContactSupport}
                  className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 font-medium py-3"
                >
                  <HelpCircle className="w-4 h-4 mr-2" />
                  Contact Support
                </Button>
              )}
            </div>

            {/* Retry Information */}
            {errorDetails.retryable && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-blue-700 mb-3">
                  <Clock className="w-4 h-4" />
                  <span className="font-semibold">Retry Information</span>
                </div>
                <ul className="text-sm text-slate-700 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 mt-1">•</span>
                    <span>You can retry your payment up to 3 times</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 mt-1">•</span>
                    <span>Please wait 15 minutes between retry attempts</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 mt-1">•</span>
                    <span>Ensure you have sufficient funds</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 mt-1">•</span>
                    <span>Check your internet connection</span>
                  </li>
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Support Information */}
        <Card className="bg-white shadow-md border-0">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-slate-900">Need Help?</h3>
            </div>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-3">
                <HelpCircle className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <div>
                  <span className="font-medium">Email:</span> nikhil24112003@gmail.com
                </div>
              </div>
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-3">
                <Clock className="w-4 h-4 text-green-600 flex-shrink-0" />
                <div>
                  <span className="font-medium">Support Hours:</span> 9 AM - 9 PM IST
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-4">
                <p className="text-xs text-amber-800">
                  <strong>Please include:</strong> Order ID ({orderId}) and Error Code ({errorCode}) when contacting support.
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

export default function PaymentFailure() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading failure page...</p>
        </div>
      </div>
    }>
      <PaymentFailureContent />
    </Suspense>
  )
}
