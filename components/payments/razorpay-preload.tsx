'use client';

import { useEffect } from 'react';
import Script from 'next/script';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function RazorpayPreload() {
  // Preload Razorpay SDK when the component mounts
  useEffect(() => {
    // This effect runs on the client side after the component mounts
    // The actual loading is handled by the Script component below
  }, []);

  return (
    <>
      {/* Preload Razorpay SDK */}
      <Script
        id="razorpay-sdk"
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive" // Load after the page becomes interactive
        onLoad={() => {
          console.log('Razorpay SDK loaded successfully');
        }}
        onError={(e) => {
          console.error('Razorpay SDK failed to load', e);
        }}
      />
    </>
  );
}
