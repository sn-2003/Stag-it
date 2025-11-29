"use server"

import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import EventRowActions from './_row-actions'

export default async function AdminEventsIndex() {
  const events = await prisma.event.findMany({
    take: 50,
    orderBy: { eventDate: 'desc' },
    include: { club: { select: { id: true, name: true } } }
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Events</h2>
        <div className="flex gap-2">
          <Link href="/admin" className="px-3 py-2 bg-white/6 rounded-md">Admin</Link>
          <Link href="/admin/events/new" className="px-3 py-2 bg-emerald-600 rounded-md text-white">New Event</Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-auto text-left">
          <thead>
            <tr>
              <th className="px-3 py-2">Title</th>
              <th className="px-3 py-2">Club</th>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Max</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {events.map(ev => (
              <tr key={ev.id} className="border-t border-white/6">
                <td className="px-3 py-2">{ev.title}</td>
                <td className="px-3 py-2">{ev.club?.name || '—'}</td>
                <td className="px-3 py-2">{new Date(ev.eventDate).toLocaleString()}</td>
                <td className="px-3 py-2">{ev.maxCapacity || '-'}</td>
                <td className="px-3 py-2">{ev.status}</td>
                <td className="px-3 py-2">
                  {/* Small client row actions: Edit + Delete */}
                  {/* @ts-ignore */}
                  <EventRowActions eventId={ev.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
