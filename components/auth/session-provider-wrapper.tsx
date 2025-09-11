'use client';

import { SessionProvider } from 'next-auth/react';

export default function SessionProviderWrapper({
  children,
  session
}: {
  children: React.ReactNode;
  session: any;
}) {
  return (
    <SessionProvider 
      session={session}
      basePath="/api/auth"
      refetchInterval={10 * 60} // Refetch session every 10 minutes (balanced approach)
      refetchOnWindowFocus={true} // Keep refetch on focus for critical functions
      refetchWhenOffline={false} // Don't refetch when offline
    >
      {children}
    </SessionProvider>
  );
}
