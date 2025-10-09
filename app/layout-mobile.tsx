'use client';

import { useEffect } from 'react';
import { useCapacitor } from '@/hooks/use-capacitor';
import { CapacitorStatusBar, CapacitorSplashScreen } from '@/lib/capacitor-plugins';

export function MobileLayout({ children }: { children: React.ReactNode }) {
  const { isNative, isReady } = useCapacitor();

  useEffect(() => {
    if (isNative && isReady) {
      CapacitorStatusBar.setStyle('light');
      CapacitorSplashScreen.hide();
    }
  }, [isNative, isReady]);

  if (!isReady) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900" />
      </div>
    );
  }

  return <>{children}</>;
}
