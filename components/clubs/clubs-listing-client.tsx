"use client"

import dynamic from 'next/dynamic'

// Lazy load the heavy ClubsListing component in a client component
const ClubsListing = dynamic(
  () => import("./clubs-listing"),
  { 
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }
)

interface ClubsListingClientProps {
  clubs: any[]
  user: any
  pagination?: {
    currentPage: number
    totalPages: number
    totalCount: number
    limit: number
  }
}

export default function ClubsListingClient({ clubs, user, pagination }: ClubsListingClientProps) {
  return <ClubsListing clubs={clubs} user={user} pagination={pagination} />
}
