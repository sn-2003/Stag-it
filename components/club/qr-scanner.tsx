"use client"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { QrCode, Camera, CheckCircle, XCircle, User, Calendar, Clock } from "lucide-react"

interface QRScannerProps {
  clubId: string
}

interface VerificationResult {
  success: boolean
  error?: string
  ticket?: {
    id: string
    eventTitle: string
    eventDate: string
    eventTime: string
    userName: string
    userPhone: string
    verifiedAt: string
  }
  usedAt?: string
}

export function QRScanner({ clubId }: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false)
  const [result, setResult] = useState<VerificationResult | null>(null)
  const [loading, setLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [])

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }, // Use back camera on mobile
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        streamRef.current = stream
        setIsScanning(true)
        setResult(null)

        // Start scanning for QR codes
        scanForQR()
      }
    } catch (error) {
      console.error("Error accessing camera:", error)
      alert("Unable to access camera. Please check permissions.")
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setIsScanning(false)
  }

  const scanForQR = () => {
    if (!isScanning || !videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    const context = canvas.getContext("2d")

    if (!context || video.readyState !== video.HAVE_ENOUGH_DATA) {
      setTimeout(scanForQR, 100)
      return
    }

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    context.drawImage(video, 0, 0, canvas.width, canvas.height)

    // In a real implementation, you'd use a QR code detection library here
    // For now, we'll simulate manual QR input
    setTimeout(scanForQR, 100)
  }

  const verifyQRCode = async (qrData: string) => {
    setLoading(true)
    try {
      const response = await fetch("/api/tickets/verify-qr", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          qrData,
          clubId,
        }),
      })

      const result = await response.json()
      setResult(result)

      if (result.success) {
        // Stop scanning on successful verification
        stopCamera()
      }
    } catch (error) {
      console.error("Verification error:", error)
      setResult({
        success: false,
        error: "Network error. Please try again.",
      })
    } finally {
      setLoading(false)
    }
  }

  // Manual QR input for testing
  const handleManualInput = () => {
    const qrInput = prompt("Enter QR code data for testing:")
    if (qrInput) {
      verifyQRCode(qrInput)
    }
  }

  const formatDateTime = (date: string | Date, time: string) => {
    const eventDate = new Date(date)
    const formattedDate = eventDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    })
    const formattedTime = new Date(`2000-01-01T${time}`).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    return `${formattedDate} at ${formattedTime}`
  }

  return (
    <div className="space-y-6">
      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-pink-500" />
            QR Code Scanner
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isScanning ? (
            <div className="text-center space-y-4">
              <div className="w-64 h-64 bg-gray-800 rounded-lg mx-auto flex items-center justify-center">
                <Camera className="h-16 w-16 text-gray-600" />
              </div>
              <div className="space-y-2">
                <Button
                  onClick={startCamera}
                  className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Start Scanning
                </Button>
                <Button
                  onClick={handleManualInput}
                  variant="outline"
                  className="w-full border-gray-700 hover:bg-gray-800 bg-transparent"
                >
                  Manual Input (Testing)
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <video ref={videoRef} autoPlay playsInline className="w-full h-64 bg-black rounded-lg object-cover" />
                <canvas ref={canvasRef} className="hidden" />
                <div className="absolute inset-0 border-2 border-pink-500 rounded-lg pointer-events-none">
                  <div className="absolute top-4 left-4 w-8 h-8 border-l-4 border-t-4 border-pink-500"></div>
                  <div className="absolute top-4 right-4 w-8 h-8 border-r-4 border-t-4 border-pink-500"></div>
                  <div className="absolute bottom-4 left-4 w-8 h-8 border-l-4 border-b-4 border-pink-500"></div>
                  <div className="absolute bottom-4 right-4 w-8 h-8 border-r-4 border-b-4 border-pink-500"></div>
                </div>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-400 mb-2">Point camera at QR code to scan</p>
                <Button
                  onClick={stopCamera}
                  variant="outline"
                  className="border-gray-700 hover:bg-gray-800 bg-transparent"
                >
                  Stop Scanning
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Verification Result */}
      {result && (
        <Card
          className={`border-2 ${
            result.success ? "border-green-500/30 bg-green-500/5" : "border-red-500/30 bg-red-500/5"
          }`}
        >
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              {result.success ? (
                <CheckCircle className="h-8 w-8 text-green-400 flex-shrink-0 mt-1" />
              ) : (
                <XCircle className="h-8 w-8 text-red-400 flex-shrink-0 mt-1" />
              )}

              <div className="flex-1">
                {result.success && result.ticket ? (
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-lg font-semibold text-green-400 mb-1">✓ Valid Ticket</h3>
                      <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Entry Approved</Badge>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-pink-500" />
                          <span className="font-medium">{result.ticket.userName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-pink-500" />
                          <span>{result.ticket.eventTitle}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-pink-500" />
                          <span>{formatDateTime(result.ticket.eventDate, result.ticket.eventTime)}</span>
                        </div>
                        <div className="text-gray-400">Phone: {result.ticket.userPhone}</div>
                      </div>
                    </div>

                    <div className="text-xs text-gray-500">
                      Verified at {new Date(result.ticket.verifiedAt).toLocaleString("en-IN")}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold text-red-400">✗ Invalid Ticket</h3>
                    <p className="text-red-300">{result.error}</p>
                    {result.usedAt && (
                      <p className="text-sm text-gray-400">
                        Previously used on {new Date(result.usedAt).toLocaleString("en-IN")}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-700">
              <Button
                onClick={() => {
                  setResult(null)
                  if (!isScanning) startCamera()
                }}
                className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
              >
                Scan Next Ticket
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading && (
        <div className="text-center">
          <div className="text-gray-400">Verifying ticket...</div>
        </div>
      )}
    </div>
  )
}
