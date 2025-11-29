"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function DeleteClubAction({ clubId }: { clubId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    if (!confirm('Delete this club and all its gallery images? This cannot be undone.')) return
    setError(null)
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/clubs/${clubId}`, {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'delete-club' })
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Failed to delete')
      } else {
        // refresh admin page
        router.refresh()
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button onClick={handleDelete} disabled={loading} className="px-2 py-1 bg-red-600 rounded text-white text-sm">
        {loading ? 'Deleting...' : 'Delete'}
      </button>
      {error && <div className="text-red-400 text-sm mt-1">{error}</div>}
    </>
  )
}
