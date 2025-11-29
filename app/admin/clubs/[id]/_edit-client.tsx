"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function EditClubForm({ initialClub }: any) {
  const router = useRouter()
  const [form, setForm] = useState({
    name: initialClub.name || '',
    location: initialClub.location || '',
    address: initialClub.address || '',
    phone: initialClub.phone || '',
    description: initialClub.description || '',
    websiteUrl: initialClub.websiteUrl || '',
    instagramHandle: initialClub.instagramHandle || '',
    capacity: initialClub.capacity || '',
    licenseNumber: initialClub.licenseNumber || '',
    mapLink: initialClub.mapLink || ''
  })

  const [logo, setLogo] = useState<File | null>(null)
  const [cover, setCover] = useState<File | null>(null)
  const [newPhotos, setNewPhotos] = useState<File[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [gallery, setGallery] = useState(initialClub.galleryImages || [])

  const handleChange = (k: string, v: any) => setForm(prev => ({ ...prev, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => { if (v !== undefined && v !== null) fd.append(k, String(v)) })
    if (logo) fd.append('logo', logo)
    if (cover) fd.append('cover', cover)
    newPhotos.forEach(p => fd.append('photos', p))

    setIsLoading(true)
    try {
      const res = await fetch(`/api/admin/clubs/${initialClub.id}`, { method: 'PUT', body: fd })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Failed to update club')
      } else {
        setSuccess('Club updated')
        // refresh UI or navigate
        router.refresh()
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleDeleteImage(imageId: string) {
    if (!confirm('Delete this image?')) return
    setIsLoading(true)
    try {
      const res = await fetch(`/api/admin/clubs/${initialClub.id}`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'delete-image', imageId }) })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Failed to delete image')
      } else {
        setGallery(g => g.filter((it: any) => it.id !== imageId))
        setSuccess('Image removed')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div>
      {error && <div className="mb-4 text-red-400">{error}</div>}
      {success && <div className="mb-4 text-green-400">{success}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input value={form.name} onChange={e => handleChange('name', e.target.value)} placeholder="Club name" className="px-3 py-2 bg-black/40 rounded-md w-full" />
          <input value={form.location} onChange={e => handleChange('location', e.target.value)} placeholder="Location (city)" className="px-3 py-2 bg-black/40 rounded-md w-full" />
          <input value={form.phone || ''} onChange={e => handleChange('phone', e.target.value)} placeholder="Phone" className="px-3 py-2 bg-black/40 rounded-md w-full" />
          <input value={form.capacity || ''} onChange={e => handleChange('capacity', e.target.value)} placeholder="Capacity" className="px-3 py-2 bg-black/40 rounded-md w-full" />
        </div>

        <textarea value={form.address} onChange={e => handleChange('address', e.target.value)} placeholder="Full address" className="w-full px-3 py-2 bg-black/40 rounded-md" rows={2} />
        <textarea value={form.description} onChange={e => handleChange('description', e.target.value)} placeholder="Description" className="w-full px-3 py-2 bg-black/40 rounded-md" rows={3} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input value={form.websiteUrl} onChange={e => handleChange('websiteUrl', e.target.value)} placeholder="Website URL" className="px-3 py-2 bg-black/40 rounded-md w-full" />
          <input value={form.instagramHandle} onChange={e => handleChange('instagramHandle', e.target.value)} placeholder="Instagram handle" className="px-3 py-2 bg-black/40 rounded-md w-full" />
        </div>

        <input value={form.licenseNumber || ''} onChange={e => handleChange('licenseNumber', e.target.value)} placeholder="License number" className="px-3 py-2 bg-black/40 rounded-md w-full" />
        <input value={form.mapLink || ''} onChange={e => handleChange('mapLink', e.target.value)} placeholder="Map link (optional)" className="px-3 py-2 bg-black/40 rounded-md w-full" />

        <div>
          <label className="block mb-1">Replace Logo</label>
          <input type="file" accept="image/*" onChange={e => setLogo(e.target.files?.[0] || null)} />
        </div>

        <div>
          <label className="block mb-1">Replace Cover Image</label>
          <input type="file" accept="image/*" onChange={e => setCover(e.target.files?.[0] || null)} />
        </div>

        <div>
          <label className="block mb-1">Add Gallery Photos (multiple)</label>
          <input type="file" accept="image/*" multiple onChange={e => setNewPhotos(Array.from(e.target.files || []))} />
        </div>

        <div>
          <h3 className="font-medium mb-2">Existing Gallery</h3>
          <div className="grid grid-cols-3 gap-3">
            {gallery.map((g: any) => (
              <div key={g.id} className="relative">
                <img src={g.imageUrl} alt={g.caption || 'gallery'} className="h-24 w-full object-cover rounded" />
                <button type="button" onClick={() => handleDeleteImage(g.id)} className="absolute top-1 right-1 bg-red-600 px-2 py-1 text-xs rounded">Delete</button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button type="submit" disabled={isLoading} className="px-4 py-2 bg-emerald-600 rounded-md text-white">{isLoading ? 'Updating...' : 'Update Club'}</button>
          <button type="button" onClick={() => router.push('/admin/clubs')} className="px-4 py-2 bg-white/6 rounded-md">Back</button>
        </div>
      </form>
    </div>
  )
}
