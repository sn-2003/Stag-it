'use client';

import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from '@/components/theme-provider';
import { useEffect, useState, useRef } from 'react';
import GoogleAnalytics from '@/components/analytics/google-analytics';
import RazorpayPreload from '@/components/payments/razorpay-preload';
import { Toaster } from 'sonner';
import './globals.css';

function RootLayoutContent({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div className="min-h-screen bg-background">
        {/* Empty loading state */}
      </div>
    );
  }

  return <>{children}</>;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style>{`
          html {
            font-family: ${GeistSans.style.fontFamily};
            --font-sans: ${GeistSans.variable};
            --font-mono: ${GeistMono.variable};
          }
        `}</style>
        {/* Razorpay script is loaded dynamically when needed */}
      </head>
      <body className={`${GeistSans.variable} ${GeistMono.variable} min-h-screen`}>
        <GoogleAnalytics />
        <RazorpayPreload />
        <Toaster position="top-right" richColors closeButton />
        <SessionProvider
          basePath="/api/auth"
          refetchInterval={5 * 60} // Refetch session every 5 minutes
          refetchOnWindowFocus={true}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            {children}
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
