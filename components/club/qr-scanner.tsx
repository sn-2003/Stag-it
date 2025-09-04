"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle, XCircle, Loader2, Camera, CameraOff, RotateCcw } from "lucide-react"
import { toast } from "sonner"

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
  timestamp?: string
}

export function QRScanner({ clubId }: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false)
  const [result, setResult] = useState<VerificationResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [hasUserInteracted, setHasUserInteracted] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  // Clean up camera stream
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop()
      })
      streamRef.current = null
    }
    
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
    }
    
    setIsScanning(false)
    setCameraActive(false)
  }, [])

  // Initialize QR code scanning
  const initQRScanner = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return
    
    const canvas = canvasRef.current
    const video = videoRef.current
    const ctx = canvas.getContext('2d')
    
    if (!ctx) return
    
    const scanQR = () => {
      if (!isScanning || !video.videoWidth || !video.videoHeight) {
        requestAnimationFrame(scanQR)
        return
      }
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      
      // Draw video frame to canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      // Here you would typically use a QR code scanning library
      // For example: const code = jsQR(imageData, width, height)
      
      // Continue scanning
      if (isScanning) {
        requestAnimationFrame(scanQR)
      }
    }
    
    scanQR()
    
    return () => {
      // Cleanup if needed
    }
  }, [isScanning])

  // Start camera
  const startCamera = useCallback(async () => {
    // Prevent multiple initialization attempts
    if (loading || cameraActive) return
    
    try {
      setLoading(true)
      setError(null)
      
      // Clean up any existing stream
      stopCamera()
      
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera not supported in this browser')
      }
      
      const video = videoRef.current
      if (!video) {
        throw new Error('Video element not found')
      }

      // Request camera access with constraints
      const constraints: MediaStreamConstraints = {
        video: { 
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
          aspectRatio: { ideal: 16/9 }
        },
        audio: false
      }
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      
      // Set video source
      video.srcObject = stream
      streamRef.current = stream
      
      // Wait for video to be ready
      await new Promise<void>((resolve) => {
        const onCanPlay = () => {
          video.removeEventListener('canplay', onCanPlay)
          resolve()
        }
        
        video.addEventListener('canplay', onCanPlay)
        
        // Fallback in case canplay doesn't fire
        const timeout = setTimeout(() => {
          video.removeEventListener('canplay', onCanPlay)
          resolve()
        }, 1000)
        
        // Cleanup
        return () => {
          clearTimeout(timeout)
          video.removeEventListener('canplay', onCanPlay)
        }
      })
      
      // Start playback
      try {
        await video.play()
        setCameraActive(true)
        setIsScanning(true)
        initQRScanner()
        setRetryCount(0)
      } catch (playError) {
        console.error('Error playing video:', playError)
        throw new Error('Failed to start video playback. Please ensure autoplay is allowed.')
      }
      
    } catch (err) {
      console.error('Error accessing camera:', err)
      const errorMessage = err instanceof Error ? err.message : 'Failed to access camera'
      setError(errorMessage)
      toast.error(errorMessage, {
        action: {
          label: 'Retry',
          onClick: () => {
            setRetryCount(prev => prev + 1)
            startCamera()
          }
        }
      })
      
      // Clean up on error
      stopCamera()
    } finally {
      setLoading(false)
    }
  }, [loading, cameraActive, stopCamera, initQRScanner])

  // Handle scan result (mock implementation)
  const handleScanResult = (success: boolean, data?: any) => {
    if (success) {
      setResult({
        success: true,
        ticket: {
          id: 'ticket-123',
          eventTitle: 'Sample Event',
          eventDate: '2023-12-31',
          eventTime: '20:00',
          userName: 'John Doe',
          userPhone: '+1234567890',
          verifiedAt: new Date().toISOString()
        },
        timestamp: new Date().toISOString()
      })
      toast.success('Ticket verified successfully!')
    } else {
      setResult({
        success: false,
        error: 'Invalid or expired QR code',
        timestamp: new Date().toISOString()
      })
      toast.error('Invalid or expired QR code')
    }
  }

  // Toggle camera on/off
  const toggleCamera = () => {
    if (cameraActive) {
      stopCamera()
    } else {
      startCamera()
    }
  }

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  // Retry camera initialization when retryCount changes
  useEffect(() => {
    if (retryCount > 0) {
      const timer = setTimeout(() => {
        startCamera()
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [retryCount, startCamera])

  // Handle initial user interaction (required for autoplay in some browsers)
  const handleUserInteraction = () => {
    if (!hasUserInteracted) {
      setHasUserInteracted(true)
      if (!cameraActive) {
        startCamera()
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold">QR Code Scanner</h2>
        <p className="text-gray-400">
          {cameraActive 
            ? 'Point the camera at a QR code to scan it' 
            : 'Click the button below to start the camera'}
        </p>
      </div>

      {/* Camera Feed */}
      <div 
        className="relative w-full bg-black rounded-xl overflow-hidden"
        style={{ height: '60vh', maxHeight: '600px' }}
        onClick={handleUserInteraction}
      >
        {/* Video Element */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
          style={{ transform: 'scaleX(-1)' }}
        />
        
        {/* Camera Not Active State */}
        {!cameraActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/80 p-6 text-center">
            <div className="p-4 bg-blue-500/10 rounded-full mb-4">
              <CameraOff className="h-8 w-8 text-blue-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-200 mb-2">
              {error ? 'Camera Error' : 'Camera Inactive'}
            </h3>
            <p className="text-sm text-gray-400 mb-4 max-w-md">
              {error || 'Click the button below to start the camera and scan QR codes'}
            </p>
            <Button
              onClick={startCamera}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {cameraActive ? 'Scanning...' : 'Starting...'}
                </>
              ) : (
                <>
                  <Camera className="mr-2 h-4 w-4" />
                  {cameraActive ? 'Scan QR Code' : 'Start Camera'}
                </>
              )}
            </Button>
            
            {error && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-4 text-sm text-gray-400 hover:text-white"
                onClick={() => {
                  setRetryCount(prev => prev + 1)
                  startCamera()
                }}
              >
                <RotateCcw className="mr-2 h-3.5 w-3.5" />
                Try Again
              </Button>
            )}
          </div>
        )}

        {/* Scanner Overlay */}
        {cameraActive && (
          <>
            <div className="absolute inset-0 border-2 border-blue-400/50 rounded-xl pointer-events-none">
              {/* Corner borders */}
              <div className="absolute top-6 left-6 w-8 h-8 border-l-2 border-t-2 border-blue-400 rounded-tl-lg"></div>
              <div className="absolute top-6 right-6 w-8 h-8 border-r-2 border-t-2 border-blue-400 rounded-tr-lg"></div>
              <div className="absolute bottom-6 left-6 w-8 h-8 border-l-2 border-b-2 border-blue-400 rounded-bl-lg"></div>
              <div className="absolute bottom-6 right-6 w-8 h-8 border-r-2 border-b-2 border-blue-400 rounded-br-lg"></div>
              
              {/* Scanning line */}
              <div className="absolute left-1/2 w-3/4 h-0.5 bg-blue-400/50 animate-pulse" 
                   style={{
                     top: '20%',
                     transform: 'translateX(-50%)',
                     boxShadow: '0 0 10px 2px rgba(96, 165, 250, 0.5)'
                   }}>
              </div>
            </div>
            
            {/* Loading indicator */}
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            )}
          </>
        )}
        
        {/* Hidden canvas for QR processing */}
        <canvas ref={canvasRef} className="hidden" />
      </div>
      
      {/* Camera Controls */}
      <div className="flex justify-center space-x-4">
        <Button
          onClick={toggleCamera}
          variant={cameraActive ? 'destructive' : 'default'}
          size="lg"
          className="gap-2"
        >
          {cameraActive ? (
            <>
              <CameraOff className="h-5 w-5" />
              Stop Camera
            </>
          ) : (
            <>
              <Camera className="h-5 w-5" />
              Start Camera
            </>
          )}
        </Button>
        
        {cameraActive && (
          <Button
            variant="outline"
            size="lg"
            className="gap-2"
            onClick={() => {
              // Simulate a successful scan for testing
              handleScanResult(Math.random() > 0.5)
            }}
          >
            <CheckCircle className="h-5 w-5" />
            Test Scan
          </Button>
        )}
      </div>

      {loading && (
        <div className="text-center">
          <div className="text-gray-400">Verifying ticket...</div>
        </div>
      )}
    </div>
  )
}
