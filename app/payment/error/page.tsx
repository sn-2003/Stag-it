"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AlertTriangle, RefreshCw, ArrowLeft, Home, Bug, Copy, Shield, CreditCard } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useRouter } from "next/navigation"
import { Suspense } from "react"

function PaymentErrorContent() {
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
    const mailtoLink = `mailto:nikhil24112003@gmail.com?subject=${subject}&body=${body}`
    
    // Try to open the email client
    window.open(mailtoLink, '_blank')
    
    // Fallback: copy email to clipboard and show instructions
    setTimeout(() => {
      navigator.clipboard.writeText('nikhil24112003@gmail.com').then(() => {
        alert('Email client should open. If not, please email us at: nikhil24112003@gmail.com (email copied to clipboard)')
      }).catch(() => {
        alert('Please email us at: nikhil24112003@gmail.com')
      })
    }, 500)
  }

  const getSeverityColor = (severity: 'low' | 'medium' | 'high') => {
    switch (severity) {
      case 'low': return 'text-yellow-600 border-yellow-200'
      case 'medium': return 'text-orange-600 border-orange-200'
      case 'high': return 'text-red-600 border-red-200'
      default: return 'text-red-600 border-red-200'
    }
  }

  const getSeverityBg = (severity: 'low' | 'medium' | 'high') => {
    switch (severity) {
      case 'low': return 'bg-yellow-100'
      case 'medium': return 'bg-orange-100'
      case 'high': return 'bg-red-100'
      default: return 'bg-red-100'
    }
  }

  if (!errorDetails) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full space-y-6">
        {/* Main Error Card */}
        <Card className="bg-white shadow-lg border-0 overflow-hidden">
          <CardHeader className="text-center pb-6 bg-red-50 border-b">
            <div className={`w-16 h-16 ${getSeverityBg(errorDetails.severity)} rounded-full flex items-center justify-center mx-auto mb-4`}>
              <AlertTriangle className={`w-8 h-8 ${getSeverityColor(errorDetails.severity)}`} />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 mb-2">
              {errorDetails.title}
            </CardTitle>
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getSeverityBg(errorDetails.severity)} ${getSeverityColor(errorDetails.severity)}`}>
              {errorDetails.severity.toUpperCase()} SEVERITY
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6 p-6">
            {/* Error Description */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-slate-700 text-center leading-relaxed">
                {errorDetails.description}
              </p>
            </div>

            {/* Recommended Action */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-blue-700 font-semibold mb-2">Recommended Action:</h4>
              <p className="text-slate-700 text-sm leading-relaxed">
                {errorDetails.action}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button 
                onClick={handleRetry}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3"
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
                className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
              >
                Contact Support
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Technical Details */}
        {errorDetails.showTechnicalDetails && (
          <Card className="bg-white shadow-md border-0">
            <CardHeader className="pb-4 bg-slate-50 border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Bug className="w-5 h-5 text-amber-600" />
                  Technical Details
                </CardTitle>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleCopyErrorDetails}
                  className="border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-3 p-6">
              <div className="bg-slate-100 rounded-lg p-4 font-mono text-xs">
                <div className="space-y-2">
                  <div>
                    <span className="text-slate-500">Error Reason: </span>
                    <span className="text-slate-900">{reason || 'Unknown'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Timestamp: </span>
                    <span className="text-slate-900">{new Date().toISOString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">URL: </span>
                    <span className="text-slate-900 break-all">{window.location.href}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">User Agent: </span>
                    <span className="text-slate-900 break-all">{navigator.userAgent}</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-xs text-amber-800">
                  <strong>Please note:</strong> These technical details can help our support team diagnose the issue. Please include them when contacting support.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Support Information */}
        <Card className="bg-white shadow-md border-0">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-green-600" />
              <h3 className="text-lg font-semibold text-slate-900">Technical Support</h3>
            </div>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-3">
                <span className="text-blue-600 font-medium">Email:</span>
                <span>nikhil24112003@gmail.com</span>
              </div>
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-3">
                <span className="text-green-600 font-medium">Hours:</span>
                <span>24/7 for technical issues</span>
              </div>
              <div className="flex items-center gap-3 bg-slate-50 rounded-lg p-3">
                <span className="text-amber-600 font-medium">Response Time:</span>
                <span>Within 2 hours for technical errors</span>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-4">
                <p className="text-xs text-blue-800">
                  <strong>Please include:</strong> Technical details shown above when contacting support for faster resolution.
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

export default function PaymentError() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading error page...</p>
        </div>
      </div>
    }>
      <PaymentErrorContent />
    </Suspense>
  )
}
