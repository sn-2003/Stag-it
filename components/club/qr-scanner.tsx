"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { CheckCircle, XCircle, Loader2, Camera, CameraOff, RotateCcw, ScanLine } from "lucide-react"
import { toast } from "sonner"

// Extend the global Window interface to include BarcodeDetector
declare global {
  interface Window {
    BarcodeDetector?: {
      new (options?: { formats: string[] }): {
        detect: (image: ImageBitmapSource) => Promise<Array<{
          format: string;
          rawValue: string;
          boundingBox: DOMRectReadOnly;
          cornerPoints: { x: number; y: number }[];
        }>>;
      };
      getSupportedFormats(): Promise<string[]>;
    };
  }
}

// Type for the BarcodeDetector instance
type BarcodeDetector = {
  detect: (image: ImageBitmapSource) => Promise<Array<{
    format: string;
    rawValue: string;
    boundingBox: DOMRectReadOnly;
    cornerPoints: { x: number; y: number }[];
  }>>;
};

interface DetectedBarcode {
  format: string;
  rawValue: string;
  boundingBox: DOMRectReadOnly;
  cornerPoints: { x: number; y: number }[];
}

interface QRScannerProps {
  clubId: string
}

interface VerificationResult {
  success: boolean;
  ticket?: {
    id: string;
    eventTitle: string;
    userName: string;
    verifiedAt: string;
    [key: string]: any;
  };
  error?: string;
  timestamp?: string;
  eventTitle?: string;
  userName?: string;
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
  const [retryCount, setRetryCount] = useState(0);
  const [isTestMode, setIsTestMode] = useState(false);

  // Clean up camera stream
  const stopCamera = useCallback((): void => {
    // Store refs in local variables to avoid issues with stale closures
    const stream = streamRef.current;
    const video = videoRef.current;
    
    if (stream) {
      stream.getTracks().forEach((track: MediaStreamTrack) => {
        track.stop();
      });
      streamRef.current = null;
    }
    
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    
    // Use functional updates to avoid dependency on the latest state
    setIsScanning((prev) => false);
    setCameraActive((prev) => false);
  }, [])

  // Check if BarcodeDetector is supported
  const [barcodeDetector, setBarcodeDetector] = useState<BarcodeDetector | null>(null);
  const [isDetectorSupported, setIsDetectorSupported] = useState<boolean>(false);
  const [isCheckingSupport, setIsCheckingSupport] = useState(true);
  // Use a more compatible approach for animation frame handling
  const animationFrameId = useRef<number | null>(null);

  // Initialize BarcodeDetector
  useEffect(() => {
    const checkBarcodeDetector = async () => {
      try {
        if (window.BarcodeDetector) {
          const supportedFormats = await window.BarcodeDetector.getSupportedFormats();
          if (supportedFormats.includes('qr_code')) {
            const detector = new window.BarcodeDetector({
              formats: ['qr_code']
            });
            setBarcodeDetector(detector);
            setIsDetectorSupported(true);
          } else {
            console.warn('QR code detection not supported by this browser');
          }
        } else {
          console.warn('BarcodeDetector API not supported by this browser');
        }
      } catch (error) {
        console.error('Error initializing BarcodeDetector:', error);
      } finally {
        setIsCheckingSupport(false);
      }
    };

    checkBarcodeDetector();
  }, []);

  // Initialize QR code scanning
  const initQRScanner = useCallback(() => {
    // In test mode, we don't need to initialize the scanner
    if (isTestMode) return;
    
    if (!videoRef.current || !canvasRef.current || !barcodeDetector) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;
    
    const detectQR = async () => {
      if (!isScanning || !video.videoWidth || !video.videoHeight) {
        animationFrameId.current = requestAnimationFrame(detectQR);
        return;
      }
      
      try {
        // Set canvas dimensions to match video
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        // Draw video frame to canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Create an ImageBitmap from the canvas
        const imageBitmap = await createImageBitmap(canvas);
        
        try {
          // Detect QR codes
          const barcodes = await barcodeDetector.detect(imageBitmap);
          
          // If we found a QR code
          if (barcodes && barcodes.length > 0) {
            const qrCode = barcodes[0];
            if (qrCode.rawValue) {
              // Process the QR code data
              handleQRCodeDetected(qrCode.rawValue);
              return; // Stop scanning after successful detection
            }
          }
        } catch (detectError) {
          console.error('Error detecting QR code:', detectError);
        } finally {
          // Clean up
          imageBitmap.close();
        }
      } catch (error) {
        console.error('Error in QR detection loop:', error);
      }
      
      // Continue scanning if still active
      if (isScanning) {
        animationFrameId.current = requestAnimationFrame(detectQR);
      } else {
        animationFrameId.current = null;
      }
    };
    
    // Start detection
    animationFrameId.current = requestAnimationFrame(detectQR);
    
    // Cleanup function
    return () => {
      if (animationFrameId.current !== null) {
        cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
      }
    };
  }, [isScanning, barcodeDetector]);

  // Start camera
  const startCamera = useCallback(async () => {
    // Prevent multiple initialization attempts
    if (loading || cameraActive) return;
    
    // In test mode, we don't need to access the camera
    if (isTestMode) {
      setCameraActive(true);
      setIsScanning(true);
      return;
    }
    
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
        const timeout = window.setTimeout(() => {
          video.removeEventListener('canplay', onCanPlay)
          resolve()
        }, 1000)
        
        // Cleanup
        return () => {
          window.clearTimeout(timeout)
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

  // Handle detected QR code
  const handleQRCodeDetected = async (qrData: string) => {
    if (loading) return;
    setLoading(true);
    setIsScanning(false);
    
    try {
      // Parse the QR code data
      let ticketData;
      try {
        ticketData = JSON.parse(qrData);
      } catch (parseError) {
        throw new Error('Invalid QR code format');
      }
      
      // Get the current club ID from the URL or props
      const pathParts = window.location.pathname.split('/');
      const clubId = pathParts[pathParts.length - 1];
      
      // Call the verification API
      const response = await fetch('/api/tickets/verify-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          qrData: ticketData,
          clubId: clubId,
        }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to verify ticket');
      }
      
      // Ticket is valid
      setResult({
        success: true,
        ticket: {
          ...ticketData,
          verifiedAt: new Date().toISOString(),
          eventTitle: result.event?.title || 'Unknown Event',
          userName: result.user?.name || 'Unknown User',
        },
        timestamp: new Date().toISOString()
      });
      
      toast.success('Ticket verified successfully!');
      
    } catch (error: any) {
      console.error('Error verifying ticket:', error);
      setResult({
        success: false,
        error: error?.message || 'Failed to verify ticket',
        timestamp: new Date().toISOString()
      });
      toast.error(error?.message || 'Failed to verify ticket');
    } finally {
      setLoading(false);
      // Auto-resume scanning after 3 seconds
      const resumeTimer = setTimeout(() => {
        setIsScanning(true);
      }, 3000);
      
      // Cleanup function for the timer
      return () => {
        clearTimeout(resumeTimer);
      };
    }
  };
  
  // Toggle camera on/off
  const toggleCamera = () => {
    if (cameraActive) {
      stopCamera()
    } else {
      startCamera()
    }
  }

  // Toggle test mode
  const toggleTestMode = useCallback(() => {
    setIsTestMode(prev => !prev);
    if (cameraActive) {
      stopCamera();
      startCamera();
    }
  }, [cameraActive, stopCamera, startCamera]);

  // Handle test scan
  const handleTestScan = useCallback(() => {
    if (loading) return;
    
    const testData = JSON.stringify({
      id: `test-${Date.now()}`,
      eventId: 'test-event',
      userId: 'test-user',
      eventTitle: 'Test Event',
      userName: 'Test User'
    });
    
    handleQRCodeDetected(testData);
  }, [loading, handleQRCodeDetected]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      if (animationFrameId.current !== null) {
        cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
      }
    };
  }, [stopCamera]);

  // Retry camera initialization when retryCount changes
  useEffect(() => {
    if (retryCount > 0) {
      const timer = window.setTimeout(() => {
        startCamera()
      }, 500)
      return () => window.clearTimeout(timer)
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

      {!isDetectorSupported && !isCheckingSupport && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                Your browser doesn't support the Barcode Detection API. For the best experience, use the latest version of Chrome, Edge, or Opera on Android.
              </p>
            </div>
          </div>
        </div>
      )}
      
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
        <canvas 
          ref={canvasRef} 
          className="hidden" 
          width="640" 
          height="480"
        />
      </div>

      {/* Camera Controls */}
      <div className="flex flex-col items-center space-y-4">
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleCamera}
            disabled={loading}
            className="flex items-center gap-2"
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-4 w-4" />
                Stop Camera
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                Start Camera
              </>
            )}
          </Button>
          
          <Button
            variant={isTestMode ? "default" : "outline"}
            size="sm"
            onClick={toggleTestMode}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <ScanLine className="h-4 w-4" />
            {isTestMode ? 'Test Mode On' : 'Test Mode'}
          </Button>
          
          {isTestMode && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                // Simulate a successful scan for testing
                handleQRCodeDetected(JSON.stringify({
                  id: `test-${Math.random().toString(36).substr(2, 9)}`,
                  eventTitle: 'Test Event',
                  eventDate: new Date().toISOString().split('T')[0],
                  eventTime: '20:00',
                  userName: 'Test User',
                  userPhone: '+1234567890'
                }));
              }}
              disabled={loading || !isDetectorSupported}
              className="flex items-center gap-2"
            >
              <ScanLine className="h-5 w-5" />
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
    </div>
  )
}
