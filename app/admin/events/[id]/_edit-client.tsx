"use client"

import { useState, useEffect } from 'react'
import ClubSelect from '../_club-select'
import { useRouter } from 'next/navigation'

const EVENT_CATEGORIES = [
  'Party','Live Music','Theme Night','College Fest','DJ Night','Karaoke','Stand-up Comedy','Dance Night'
]

export default function EditEventForm({ initialEvent, clubs }: any) {
  const router = useRouter()
  const [form, setForm] = useState({
    title: initialEvent.title || '',
    description: initialEvent.description || '',
    eventDate: initialEvent.eventDate ? new Date(initialEvent.eventDate).toISOString().slice(0,10) : '',
    clubId: initialEvent.clubId || (clubs && clubs[0] && clubs[0].id) || '',
    startTime: initialEvent.startTime || '',
    endTime: initialEvent.endTime || '',
    maxCapacity: initialEvent.maxCapacity || '',
    eventType: initialEvent.eventType || 'REGULAR',
    paymentMethod: initialEvent.paymentMethod || 'PHONEPE',
    whatsappNumber: initialEvent.whatsappNumber || '',
    ageRestriction: initialEvent.ageRestriction || 18
  })
  const [categories, setCategories] = useState<string[]>([])
  const [ticketTypes, setTicketTypes] = useState<Array<any>>([])
  const [image, setImage] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    // populate categories from initialEvent
    if (initialEvent?.categories) {
      const cats = initialEvent.categories.map((c: any) => c.category?.name || c.name).filter(Boolean)
      setCategories(cats)
    }
    if (initialEvent?.ticketTypes) {
      setTicketTypes(initialEvent.ticketTypes.map((t: any) => ({ id: t.id, name: t.name, description: t.description, price: t.price?.toString?.() || String(t.price), maxQuantity: t.maxQuantity?.toString?.() || '' })))
    }
  }, [initialEvent])

  const handleChange = (k: string, v: any) => setForm(prev => ({ ...prev, [k]: v }))

  const toggleCategory = (cat: string) => setCategories(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat])
  const addCustomCategory = (e: React.FormEvent, val: string, setVal: (v: string) => void) => { e.preventDefault(); if (val.trim() && !categories.includes(val.trim())) { setCategories(prev => [...prev, val.trim()]); setVal('') } }

  const updateTicket = (i: number, field: string, value: string) => setTicketTypes(prev => prev.map((t: any, idx) => idx === i ? { ...t, [field]: value } : t))
  const addTicket = () => setTicketTypes(prev => [...prev, { name: '', description: '', price: '', maxQuantity: '' }])
  const removeTicket = (i: number) => setTicketTypes(prev => prev.filter((_, idx) => idx !== i))

  const [newCategory, setNewCategory] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    const fd = new FormData()
    Object.entries(form).forEach(([k,v]) => { if (v !== undefined && v !== null) fd.append(k, String(v)) })
    fd.append('categories', JSON.stringify(categories))
    fd.append('ticketTypes', JSON.stringify(ticketTypes))
    if (image) fd.append('image', image)
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/events/${initialEvent.id}`, { method: 'PUT', body: fd })
      const data = await res.json()
      if (!res.ok) setError(data?.error || 'Failed to update')
      else { setSuccess('Updated'); router.refresh() }
    } catch (err) { setError('Network error') } finally { setLoading(false) }
  }

  return (
    <div>
      {error && <div className="mb-4 text-red-400">{error}</div>}
      {success && <div className="mb-4 text-green-400">{success}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm">Club</label>
        {/* @ts-ignore */}
        <ClubSelect clubs={clubs || []} value={form.clubId} onChange={(id: string) => handleChange('clubId', id)} />
        <input value={form.title} onChange={e => handleChange('title', e.target.value)} placeholder="Title" className="w-full px-3 py-2 bg-black/40 rounded" />
        <input type="date" value={form.eventDate} onChange={e => handleChange('eventDate', e.target.value)} className="w-full px-3 py-2 bg-black/40 rounded" />
        <input value={form.startTime} onChange={e => handleChange('startTime', e.target.value)} placeholder="Start time" className="w-full px-3 py-2 bg-black/40 rounded" />
        <input value={form.endTime} onChange={e => handleChange('endTime', e.target.value)} placeholder="End time" className="w-full px-3 py-2 bg-black/40 rounded" />
        <input value={form.maxCapacity} onChange={e => handleChange('maxCapacity', e.target.value)} placeholder="Max capacity" className="w-full px-3 py-2 bg-black/40 rounded" />

        <label className="block">Categories</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {EVENT_CATEGORIES.map(cat => (
            <label key={cat} className="flex items-center space-x-2">
              <input type="checkbox" checked={categories.includes(cat)} onChange={() => toggleCategory(cat)} />
              <span className="text-sm">{cat}</span>
            </label>
          ))}
        </div>
        <div className="flex gap-2 mt-2">
          <input value={newCategory} onChange={e => setNewCategory(e.target.value)} placeholder="Add custom category" className="px-3 py-2 bg-black/40 rounded flex-1" />
          <button onClick={(e) => addCustomCategory(e, newCategory, setNewCategory)} className="px-3 py-2 bg-blue-600 text-white rounded">Add</button>
        </div>

        <textarea value={form.description} onChange={e => handleChange('description', e.target.value)} placeholder="Description" className="w-full px-3 py-2 bg-black/40 rounded" />

        <div>
          <label className="block mb-1">Payment Method</label>
          <label className="mr-4"><input type="radio" name="payment" checked={form.paymentMethod === 'PHONEPE'} onChange={() => handleChange('paymentMethod', 'PHONEPE')} /> PhonePe</label>
          <label><input type="radio" name="payment" checked={form.paymentMethod === 'WHATSAPP'} onChange={() => handleChange('paymentMethod', 'WHATSAPP')} /> WhatsApp</label>
          {form.paymentMethod === 'WHATSAPP' && (
            <input value={form.whatsappNumber} onChange={e => handleChange('whatsappNumber', e.target.value)} placeholder="WhatsApp number" className="w-full px-3 py-2 bg-black/40 rounded mt-2" />
          )}
        </div>

        <div className="space-y-2">
          <label>Event Type</label>
          <select value={form.eventType} onChange={e => handleChange('eventType', e.target.value)} className="w-full px-3 py-2 bg-black/40 rounded">
            <option value="REGULAR">Regular</option>
            <option value="SPECIAL">Special</option>
            <option value="PRIVATE">Private</option>
          </select>
        </div>

        <div className="space-y-2">
          <label>Age Restriction</label>
          <input type="number" min={0} value={String(form.ageRestriction)} onChange={e => handleChange('ageRestriction', e.target.value)} className="w-full px-3 py-2 bg-black/40 rounded" />
        </div>

        <div className="space-y-2">
          <label className="block mb-1">Ticket Types</label>
          <div className="space-y-2">
            {ticketTypes.map((t: any, i: number) => (
              <div key={i} className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <input value={t.name} onChange={e => updateTicket(i, 'name', e.target.value)} placeholder="Name" className="px-2 py-1 bg-black/40 rounded" />
                <input value={t.price} onChange={e => updateTicket(i, 'price', e.target.value)} placeholder="Price" className="px-2 py-1 bg-black/40 rounded" />
                <input value={t.maxQuantity} onChange={e => updateTicket(i, 'maxQuantity', e.target.value)} placeholder="Max qty (optional)" className="px-2 py-1 bg-black/40 rounded" />
                <input value={t.description} onChange={e => updateTicket(i, 'description', e.target.value)} placeholder="Description" className="px-2 py-1 bg-black/40 rounded" />
              </div>
            ))}
            <div className="mt-2">
              <button type="button" onClick={addTicket} className="px-3 py-2 bg-blue-600 text-white rounded">Add Ticket Type</button>
            </div>
          </div>
        </div>

        <div>
          <label className="block mb-1">Replace Image</label>
          <input type="file" accept="image/*" onChange={e => setImage(e.target.files?.[0] || null)} />
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-emerald-600 text-white rounded" disabled={loading}>{loading ? 'Updating...' : 'Update Event'}</button>
          <button type="button" onClick={() => router.push('/admin/events')} className="px-4 py-2 bg-white/6 rounded">Back</button>
        </div>
      </form>
    </div>
  )
}
