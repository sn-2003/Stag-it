'use client';

import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { useEffect, useState, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { MobileLayout } from './layout-mobile';
import './globals.css';

// Lazy load Google Analytics
const GoogleAnalytics = dynamic(
  () => import('@/components/analytics/google-analytics'),
  { ssr: false }
);

// Loading component for Suspense fallback
function LoadingFallback() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );
}

function RootLayoutContent({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent hydration mismatch
  if (!mounted) {
    return <LoadingFallback />;
  }

  return (
    <Suspense fallback={<LoadingFallback />}>
      {children}
    </Suspense>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <style>{`
          html {
            font-family: ${GeistSans.style.fontFamily};
            --font-sans: ${GeistSans.variable};
            --font-mono: ${GeistMono.variable};
          }
        `}</style>
      </head>
      <body className={`${GeistSans.variable} ${GeistMono.variable} min-h-screen`}>
        <style jsx global>{`
          /* Hide content until the app is fully ready */
          html, body, #__next {
            opacity: 0;
            transition: opacity 0.3s ease-in-out;
            margin: 0;
            padding: 0;
            width: 100%;
            min-height: 100%;
          }
          html.ready, html.ready body, html.ready #__next {
            opacity: 1;
          }
          /* Ensure root layout takes full height and handles safe areas */
          .root-layout {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            width: 100%;
          }
        `}</style>
        <SessionProvider
          basePath="/api/auth"
          refetchInterval={0} // Disable automatic refetching to avoid conflicts
          refetchOnWindowFocus={true}
          refetchWhenOffline={false}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <MobileLayout>
              {children}
            </MobileLayout>
          </ThemeProvider>
        </SessionProvider>
        <Toaster />
        {/* Load analytics after page is interactive */}
        <GoogleAnalytics />
      </body>
    </html>
  );
}
