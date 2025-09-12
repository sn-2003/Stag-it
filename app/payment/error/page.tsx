"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AlertTriangle, RefreshCw, ArrowLeft, Home, Bug, Copy } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useRouter } from "next/navigation"

export default function PaymentError() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [reason, setReason] = useState<string>("")
  const [errorDetails, setErrorDetails] = useState<{
    title: string
    description: string
    action: string
    severity: 'low' | 'medium' | 'high'
    showTechnicalDetails: boolean
  } | null>(null)

  useEffect(() => {
    const reasonParam = searchParams.get("reason")
    if (reasonParam) {
      setReason(decodeURIComponent(reasonParam))
      
      // Determine error details based on error reason
      const errorMap: Record<string, { title: string; description: string; action: string; severity: 'low' | 'medium' | 'high'; showTechnicalDetails: boolean }> = {
        'Unknown error': {
          title: 'System Error',
          description: 'An unexpected error occurred while processing your payment. Our team has been notified.',
          action: 'Please try again later or contact support if the issue persists.',
          severity: 'high',
          showTechnicalDetails: true
        },
        'Payment not found': {
          title: 'Payment Record Not Found',
          description: 'We could not find your payment record in our system.',
          action: 'Please check your order details or contact support with your transaction information.',
          severity: 'medium',
          showTechnicalDetails: true
        },
        'Invalid payment status': {
          title: 'Invalid Payment Status',
          description: 'The payment status is invalid or corrupted.',
          action: 'Please refresh the page or try again. If the problem continues, contact support.',
          severity: 'medium',
          showTechnicalDetails: true
        },
        'Configuration error': {
          title: 'Payment Configuration Error',
          description: 'There is an issue with our payment system configuration.',
          action: 'Our technical team has been notified. Please try again later.',
          severity: 'high',
          showTechnicalDetails: true
        },
        'Database error': {
          title: 'Database Connection Error',
          description: 'We are experiencing technical difficulties with our database.',
          action: 'Please try again in a few minutes. If the problem persists, contact support.',
          severity: 'high',
          showTechnicalDetails: true
        },
        'Network timeout': {
          title: 'Network Timeout',
          description: 'The request timed out while connecting to our payment processor.',
          action: 'Please check your internet connection and try again.',
          severity: 'low',
          showTechnicalDetails: true
        },
        'Authentication failed': {
          title: 'Authentication Error',
          description: 'We could not verify your session. Please log in again.',
          action: 'Please log out and log back in, then try your payment again.',
          severity: 'medium',
          showTechnicalDetails: true
        }
      }

      setErrorDetails(errorMap[reasonParam] || {
        title: 'System Error',
        description: 'An unexpected error occurred while processing your payment.',
        action: 'Please try again later or contact support if the issue persists.',
        severity: 'high',
        showTechnicalDetails: true
      })
    }
  }, [searchParams])

  const handleRetry = () => {
    router.push('/events')
  }

  const handleGoHome = () => {
    router.push('/')
  }

  const handleCopyErrorDetails = () => {
    const errorText = `Error Details:\nReason: ${reason}\nTimestamp: ${new Date().toISOString()}\nURL: ${window.location.href}`
    navigator.clipboard.writeText(errorText)
    alert('Error details copied to clipboard!')
  }

  const handleContactSupport = () => {
    const subject = encodeURIComponent('Payment System Error')
    const body = encodeURIComponent(`Error Details:\nReason: ${reason}\nTimestamp: ${new Date().toISOString()}\nURL: ${window.location.href}\n\nPlease describe what you were trying to do:`)
    window.location.href = `mailto:support@stag-it.com?subject=${subject}&body=${body}`
  }

  const getSeverityColor = (severity: 'low' | 'medium' | 'high') => {
    switch (severity) {
      case 'low': return 'text-yellow-400 border-yellow-400/20'
      case 'medium': return 'text-orange-400 border-orange-400/20'
      case 'high': return 'text-red-400 border-red-400/20'
      default: return 'text-red-400 border-red-400/20'
    }
  }

  const getSeverityBg = (severity: 'low' | 'medium' | 'high') => {
    switch (severity) {
      case 'low': return 'bg-yellow-500/10'
      case 'medium': return 'bg-orange-500/10'
      case 'high': return 'bg-red-500/10'
      default: return 'bg-red-500/10'
    }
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
        {/* Main Error Card */}
        <Card className="bg-white/5 border-red-500/20 backdrop-blur-sm overflow-hidden">
          <CardHeader className="text-center pb-6">
            <div className={`w-20 h-20 ${getSeverityBg(errorDetails.severity)} rounded-full flex items-center justify-center mx-auto mb-4`}>
              <AlertTriangle className={`w-10 h-10 ${getSeverityColor(errorDetails.severity)}`} />
            </div>
            <CardTitle className="text-3xl font-bold text-white mb-2">
              {errorDetails.title}
            </CardTitle>
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getSeverityBg(errorDetails.severity)} ${getSeverityColor(errorDetails.severity)}`}>
              {errorDetails.severity.toUpperCase()} SEVERITY
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Error Description */}
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
              <p className="text-gray-300 text-center">
                {errorDetails.description}
              </p>
            </div>

            {/* Recommended Action */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <h4 className="text-blue-400 font-semibold mb-2">Recommended Action:</h4>
              <p className="text-gray-300 text-sm">
                {errorDetails.action}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button 
                onClick={handleRetry}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
              
              <Button 
                variant="outline" 
                onClick={handleGoHome}
                className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
              >
                <Home className="w-4 h-4 mr-2" />
                Go to Homepage
              </Button>

              <Button 
                variant="outline"
                onClick={handleContactSupport}
                className="w-full border-blue-600 text-blue-400 hover:bg-blue-600/10"
              >
                Contact Support
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Technical Details */}
        {errorDetails.showTechnicalDetails && (
          <Card className="bg-white/5 border-gray-600/20 backdrop-blur-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-white flex items-center gap-2">
                  <Bug className="w-5 h-5 text-yellow-400" />
                  Technical Details
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleCopyErrorDetails}
                  className="text-gray-400 hover:text-white"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-3">
              <div className="bg-gray-900/50 rounded-lg p-4 font-mono text-xs">
                <div className="space-y-2">
                  <div>
                    <span className="text-gray-400">Error Reason: </span>
                    <span className="text-white">{reason || 'Unknown'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Timestamp: </span>
                    <span className="text-white">{new Date().toISOString()}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">URL: </span>
                    <span className="text-white break-all">{window.location.href}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">User Agent: </span>
                    <span className="text-white break-all">{navigator.userAgent}</span>
                  </div>
                </div>
              </div>
              
              <p className="text-xs text-gray-400">
                These technical details can help our support team diagnose the issue. Please include them when contacting support.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Support Information */}
        <Card className="bg-white/5 border-gray-600/20 backdrop-blur-sm">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Technical Support</h3>
            <div className="space-y-3 text-sm text-gray-300">
              <div className="flex items-center gap-2">
                <span className="text-blue-400">Email:</span>
                <span>support@stag-it.com</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-green-400">Hours:</span>
                <span>24/7 for technical issues</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-yellow-400">Response Time:</span>
                <span>Within 2 hours for technical errors</span>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                For technical errors, please include the technical details shown above when contacting support.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
