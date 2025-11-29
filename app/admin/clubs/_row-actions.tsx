"use client"

import Link from 'next/link'
import DeleteClubAction from './_delete-action'

export default function RowActions({ clubId }: { clubId: string }) {
  return (
    <div className="flex items-center gap-2">
      <Link href={`/admin/clubs/${clubId}`} className="px-2 py-1 bg-white/6 rounded">Edit</Link>
      <DeleteClubAction clubId={clubId} />
    </div>
  )
}
