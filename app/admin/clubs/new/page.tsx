"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export default function AdminClubsNewPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [form, setForm] = useState({
    name: '', location: '', address: '', phone: '', description: '', websiteUrl: '', instagramHandle: '', capacity: '', licenseNumber: '', mapLink: ''
  })

  const [logo, setLogo] = useState<File | null>(null)
  const [cover, setCover] = useState<File | null>(null)
  const [photos, setPhotos] = useState<File[]>([])

  const handleChange = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!form.name || !form.location || !form.address || !form.phone) {
      setError('Please fill required fields')
      return
    }

    const fd = new FormData()
    Object.entries(form).forEach(([k,v]) => { if (v) fd.append(k, v as any) })
    if (logo) fd.append('logo', logo)
    if (cover) fd.append('cover', cover)
    photos.forEach(p => fd.append('photos', p))

    setIsLoading(true)
    try {
      const res = await fetch('/api/admin/clubs', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Failed to create club')
      } else {
        setSuccess('Club created successfully')
        router.push('/admin/clubs')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Create Club</h2>

      {error && <div className="mb-4 text-red-400">{error}</div>}
      {success && <div className="mb-4 text-green-400">{success}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input value={form.name} onChange={e => handleChange('name', e.target.value)} placeholder="Club name" className="px-3 py-2 bg-black/40 rounded-md w-full" />
          <input value={form.location} onChange={e => handleChange('location', e.target.value)} placeholder="Location (city)" className="px-3 py-2 bg-black/40 rounded-md w-full" />
          <input value={form.phone} onChange={e => handleChange('phone', e.target.value)} placeholder="Phone" className="px-3 py-2 bg-black/40 rounded-md w-full" />
          <input value={form.capacity} onChange={e => handleChange('capacity', e.target.value)} placeholder="Capacity" className="px-3 py-2 bg-black/40 rounded-md w-full" />
        </div>

        <textarea value={form.address} onChange={e => handleChange('address', e.target.value)} placeholder="Full address" className="w-full px-3 py-2 bg-black/40 rounded-md" rows={2} />
        <textarea value={form.description} onChange={e => handleChange('description', e.target.value)} placeholder="Description" className="w-full px-3 py-2 bg-black/40 rounded-md" rows={3} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input value={form.websiteUrl} onChange={e => handleChange('websiteUrl', e.target.value)} placeholder="Website URL" className="px-3 py-2 bg-black/40 rounded-md w-full" />
          <input value={form.instagramHandle} onChange={e => handleChange('instagramHandle', e.target.value)} placeholder="Instagram handle" className="px-3 py-2 bg-black/40 rounded-md w-full" />
        </div>

        <input value={form.licenseNumber} onChange={e => handleChange('licenseNumber', e.target.value)} placeholder="License number" className="px-3 py-2 bg-black/40 rounded-md w-full" />
        <input value={form.mapLink} onChange={e => handleChange('mapLink', e.target.value)} placeholder="Map link (optional)" className="px-3 py-2 bg-black/40 rounded-md w-full" />

        <div>
          <label className="block mb-1">Logo</label>
          <input type="file" accept="image/*" onChange={e => setLogo(e.target.files?.[0] || null)} />
        </div>

        <div>
          <label className="block mb-1">Cover Image</label>
          <input type="file" accept="image/*" onChange={e => setCover(e.target.files?.[0] || null)} />
        </div>

        <div>
          <label className="block mb-1">Gallery Photos (multiple)</label>
          <input type="file" accept="image/*" multiple onChange={e => setPhotos(Array.from(e.target.files || []))} />
        </div>

        <div className="flex gap-2">
          <button type="submit" disabled={isLoading} className="px-4 py-2 bg-emerald-600 rounded-md text-white">{isLoading ? 'Creating...' : 'Create Club'}</button>
          <button type="button" onClick={() => router.push('/admin')} className="px-4 py-2 bg-white/6 rounded-md">Cancel</button>
        </div>
      </form>
    </div>
  )
}
