'use client';

import { useEffect } from 'react';
import { useCapacitor } from '@/hooks/use-capacitor';
import { CapacitorStatusBar, CapacitorSplashScreen } from '@/lib/capacitor-plugins';

export function MobileLayout({ children }: { children: React.ReactNode }) {
  const { isNative, isReady } = useCapacitor();

  useEffect(() => {
    if (isNative && isReady) {
      // Set status bar style to light (white text)
      CapacitorStatusBar.setStyle('light');
      // Make sure the status bar is visible
      CapacitorStatusBar.show();
      // Hide splash screen
      CapacitorSplashScreen.hide();
      // Add 'ready' class to html element when app is ready
      document.documentElement.classList.add('ready');
    }
  }, [isNative, isReady]);

  if (!isReady) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900" />
      </div>
    );
  }

  return (
    <div className="root-layout">
      {children}
    </div>
  );
}
