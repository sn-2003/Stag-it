"use server"

import { prisma } from "@/lib/prisma"
import Link from "next/link"
import RowActions from './_row-actions'

export default async function AdminClubsIndex() {
  // List recent clubs (limit 50)
  const clubs = await prisma.club.findMany({
    take: 50,
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, location: true, isVerified: true, createdAt: true, logoUrl: true }
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Clubs</h2>
        <div className="flex gap-2">
          <Link href="/admin" className="px-3 py-2 bg-white/6 rounded-md">Admin</Link>
          <Link href="/admin/clubs/new" className="px-3 py-2 bg-emerald-600 rounded-md text-white">New Club</Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full table-auto text-left">
          <thead>
            <tr>
              <th className="px-3 py-2">Logo</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Location</th>
              <th className="px-3 py-2">Verified</th>
              <th className="px-3 py-2">Created</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {clubs.map(c => (
              <tr key={c.id} className="border-t border-white/6">
                <td className="px-3 py-2 w-24">
                  {c.logoUrl ? <img src={c.logoUrl} alt={`${c.name} logo`} className="h-12 w-12 object-cover rounded" /> : <div className="h-12 w-12 bg-white/6 rounded" />}
                </td>
                <td className="px-3 py-2">{c.name}</td>
                <td className="px-3 py-2">{c.location}</td>
                <td className="px-3 py-2">{c.isVerified ? 'Yes' : 'No'}</td>
                <td className="px-3 py-2">{new Date(c.createdAt).toLocaleString()}</td>
                <td className="px-3 py-2">
                  {/* RowActions is a client component (Edit + Delete) */}
                  {/* @ts-ignore */}
                  <RowActions clubId={c.id} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
