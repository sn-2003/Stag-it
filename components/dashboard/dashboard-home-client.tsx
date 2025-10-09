"use client"

import dynamic from 'next/dynamic'
import DashboardSkeleton from './dashboard-skeleton'

// Lazy load the heavy DashboardHome component in a client component
const DashboardHome = dynamic(
  () => import("./dashboard-home"),
  { 
    ssr: false,
    loading: () => <DashboardSkeleton />
  }
)

interface DashboardHomeClientProps {
  user: any
  profile: any
  events: any[]
  clubs: any[]
}

export default function DashboardHomeClient({ user, profile, events, clubs }: DashboardHomeClientProps) {
  return <DashboardHome user={user} profile={profile} events={events} clubs={clubs} />
}
