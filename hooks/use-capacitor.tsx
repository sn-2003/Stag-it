'use client';

import { useEffect, useState } from 'react';
import {
  isNative,
  platform,
  CapacitorApp,
  CapacitorNetwork,
  CapacitorStatusBar,
  CapacitorSplashScreen
} from '@/lib/capacitor-plugins';

export function useCapacitor() {
  const [isReady, setIsReady] = useState(false);
  const [networkStatus, setNetworkStatus] = useState<any>(null);

  useEffect(() => {
    const initCapacitor = async () => {
      if (isNative) {
        try {
          await CapacitorSplashScreen.hide();

          const status = await CapacitorNetwork.getStatus();
          setNetworkStatus(status);

          const networkListener = CapacitorNetwork.addNetworkListener((status) => {
            setNetworkStatus(status);
          });

          setIsReady(true);

          return () => {
            networkListener.remove();
          };
        } catch (error) {
          console.error('Error initializing Capacitor:', error);
          setIsReady(true);
        }
      } else {
        setIsReady(true);
      }
    };

    initCapacitor();
  }, []);

  return {
    isNative,
    platform,
    isReady,
    networkStatus,
    isOnline: networkStatus?.connected ?? true,
  };
}

export function useBackButton(callback: () => void) {
  useEffect(() => {
    if (isNative) {
      const listener = CapacitorApp.addBackButtonListener(callback);
      return () => listener.remove();
    }
  }, [callback]);
}

export function useAppState(callback: (isActive: boolean) => void) {
  useEffect(() => {
    if (isNative) {
      const listener = CapacitorApp.addAppStateListener(({ isActive }) => {
        callback(isActive);
      });
      return () => listener.remove();
    }
  }, [callback]);
}
