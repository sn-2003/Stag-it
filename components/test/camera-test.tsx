"use client"

import { useEffect, useRef, useState } from 'react';

export default function CameraTest() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'active' | 'error'>('idle');
  const [browserInfo, setBrowserInfo] = useState<{
    userAgent: string;
    isHttps: boolean;
    mediaDevicesSupported: boolean;
  } | null>(null);

  useEffect(() => {
    // This code only runs on the client side
    setBrowserInfo({
      userAgent: navigator.userAgent,
      isHttps: window.location.protocol === 'https:',
      mediaDevicesSupported: 'mediaDevices' in navigator
    });
  }, []);

  const startCamera = async () => {
    try {
      setStatus('loading');
      setError(null);
      
      const constraints = {
        video: { 
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStatus('active');
      }
    } catch (err) {
      console.error('Camera error:', err);
      setError(err instanceof Error ? err.message : 'Failed to access camera');
      setStatus('error');
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-4">Camera Test</h1>
      
      <div className="mb-4">
        <button
          onClick={startCamera}
          disabled={status === 'loading' || status === 'active'}
          className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
        >
          {status === 'loading' ? 'Starting...' : 'Start Camera'}
        </button>
      </div>

      <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />
        {status === 'idle' && (
          <div className="absolute inset-0 flex items-center justify-center text-white bg-black/50">
            Camera feed will appear here
          </div>
        )}
        {status === 'error' && (
          <div className="absolute inset-0 flex items-center justify-center text-red-500 bg-black/50 p-4">
            {error || 'Camera error'}
          </div>
        )}
      </div>

      <div className="mt-4 p-4 bg-gray-100 rounded">
        <h2 className="font-semibold mb-2">Status: {status}</h2>
        {error && <p className="text-red-600">Error: {error}</p>}
        <div className="mt-2 text-sm text-gray-600">
          {browserInfo ? (
            <>
              <p>Browser: {browserInfo.userAgent}</p>
              <p>HTTPS: {browserInfo.isHttps ? 'Yes' : 'No'}</p>
              <p>MediaDevices supported: {browserInfo.mediaDevicesSupported ? 'Yes' : 'No'}</p>
            </>
          ) : (
            <p>Loading browser information...</p>
          )}
        </div>
      </div>
    </div>
  );
}
