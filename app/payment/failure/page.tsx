"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { XCircle, RefreshCw, ArrowLeft, HelpCircle, Clock, AlertTriangle } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useRouter } from "next/navigation"

interface PaymentFailureProps {
  orderId: string
  code: string
}

export default function PaymentFailure() {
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

  const handleRetry = () => {
    if (orderId) {
      // Navigate back to the event page with retry parameters
      router.push(`/events/${orderId}?retry=true`)
    } else {
      router.push('/events')
    }
  }

  const handleContactSupport = () => {
    // Open support email or redirect to support page
    window.location.href = 'mailto:support@stag-it.com?subject=Payment%20Failure&body=Order%20ID:%20' + orderId + '%0AError%20Code:%20' + errorCode
  }

  if (!errorDetails) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-pink-900 to-red-900 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-pink-900 to-red-900 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-6">
        {/* Main Failure Card */}
        <Card className="bg-white/5 border-red-500/20 backdrop-blur-sm overflow-hidden">
          <CardHeader className="text-center pb-6">
            <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-10 h-10 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold text-white mb-2">
              {errorDetails.title}
            </CardTitle>
            <p className="text-gray-400">
              Order ID: {orderId || 'Unknown'}
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Error Description */}
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
              <p className="text-gray-300 text-center">
                {errorDetails.description}
              </p>
            </div>

            {/* Error Code */}
            {errorCode && (
              <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
                <AlertTriangle className="w-4 h-4" />
                <span>Error Code: {errorCode}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              {errorDetails.retryable && (
                <Button 
                  onClick={handleRetry}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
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
                  className="w-full border-blue-600 text-blue-400 hover:bg-blue-600/10"
                >
                  <HelpCircle className="w-4 h-4 mr-2" />
                  Contact Support
                </Button>
              )}
            </div>

            {/* Retry Information */}
            {errorDetails.retryable && (
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                <div className="flex items-center gap-2 text-blue-400 mb-2">
                  <Clock className="w-4 h-4" />
                  <span className="font-semibold">Retry Information</span>
                </div>
                <ul className="text-sm text-gray-300 space-y-1">
                  <li>• You can retry your payment up to 3 times</li>
                  <li>• Please wait 15 minutes between retry attempts</li>
                  <li>• Ensure you have sufficient funds</li>
                  <li>• Check your internet connection</li>
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Support Information */}
        <Card className="bg-white/5 border-gray-600/20 backdrop-blur-sm">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Need Help?</h3>
            <div className="space-y-3 text-sm text-gray-300">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-blue-400" />
                <span>Email: support@stag-it.com</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-green-400" />
                <span>Support Hours: 9 AM - 9 PM IST</span>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                Please include your Order ID ({orderId}) and Error Code ({errorCode}) when contacting support.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
