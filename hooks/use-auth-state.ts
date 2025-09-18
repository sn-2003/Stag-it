'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect } from 'react'

export function useAuthState() {
  const { data: session, status, update } = useSession()
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    // Update local authentication state when session changes
    setIsAuthenticated(!!session?.user)
  }, [session])

  const forceUpdate = async () => {
    // Force update the session state
    await update()
  }

  return {
    session,
    status,
    isAuthenticated,
    forceUpdate
  }
}
