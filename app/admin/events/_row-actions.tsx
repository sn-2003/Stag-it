"use client"

import Link from 'next/link'
import DeleteEventAction from './_delete-action'

export default function EventRowActions({ eventId }: { eventId: string }) {
  return (
    <div className="flex items-center gap-2">
      <Link href={`/admin/events/${eventId}`} className="px-2 py-1 bg-white/6 rounded">Edit</Link>
      <DeleteEventAction eventId={eventId} />
    </div>
  )
}
