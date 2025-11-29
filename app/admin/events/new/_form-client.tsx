"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import ClubSelect from '../_club-select'

const EVENT_CATEGORIES = [
  'Party','Live Music','Theme Night','College Fest','DJ Night','Karaoke','Stand-up Comedy','Dance Night'
]

export default function NewEventForm({ clubs }: { clubs: Array<{ id: string, name: string }> }) {
  const router = useRouter()
  const [form, setForm] = useState({ title: '', clubId: clubs?.[0]?.id || '', description: '', eventDate: '', startTime: '', endTime: '', maxCapacity: '', eventType: 'REGULAR', paymentMethod: 'PHONEPE', whatsappNumber: '', ageRestriction: '18' })
  const [categories, setCategories] = useState<string[]>([])
  const [newCategory, setNewCategory] = useState('')
  const [ticketTypes, setTicketTypes] = useState<Array<{ name: string, description?: string, price: string, maxQuantity?: string }>>([
    { name: 'Stag', description: 'Single entry', price: '', maxQuantity: '' },
    { name: 'Couple', description: 'Entry for two', price: '', maxQuantity: '' }
  ])
  const [image, setImage] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleChange = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const toggleCategory = (cat: string) => setCategories(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat])
  const addCustomCategory = (e: React.FormEvent) => { e.preventDefault(); if (newCategory.trim() && !categories.includes(newCategory.trim())) { setCategories(prev => [...prev, newCategory.trim()]); setNewCategory('') } }

  const updateTicket = (i: number, field: string, value: string) => setTicketTypes(prev => prev.map((t, idx) => idx === i ? { ...t, [field]: value } : t))
  const addTicket = () => setTicketTypes(prev => [...prev, { name: '', description: '', price: '', maxQuantity: '' }])
  const removeTicket = (i: number) => setTicketTypes(prev => prev.filter((_, idx) => idx !== i))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!form.title || !form.clubId || !form.eventDate || !form.startTime) {
      setError('Please fill title, club, date and start time')
      return
    }
    if (categories.length === 0) {
      setError('Please select at least one category')
      return
    }
    const validTickets = ticketTypes.filter(t => t.name && t.price)
    if (validTickets.length === 0) {
      setError('Please add at least one ticket type with name and price')
      return
    }

    const fd = new FormData()
    Object.entries(form).forEach(([k,v]) => { if (v) fd.append(k, String(v)) })
    fd.append('categories', JSON.stringify(categories))
    fd.append('ticketTypes', JSON.stringify(validTickets))
    if (image) fd.append('image', image)

    setLoading(true)
    try {
      const res = await fetch('/api/admin/events', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) setError(data?.error || 'Failed to create event')
      else router.push('/admin/events')
    } catch (err) {
      setError('Network error')
    } finally { setLoading(false) }
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Create Event</h2>
      {error && <div className="mb-4 text-red-400">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <input value={form.title} onChange={e => handleChange('title', e.target.value)} placeholder="Title" className="w-full px-3 py-2 bg-black/40 rounded" />

        <label className="block text-sm">Club</label>
        <ClubSelect clubs={clubs} value={form.clubId} onChange={(id) => handleChange('clubId', id)} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <input type="date" value={form.eventDate} onChange={e => handleChange('eventDate', e.target.value)} className="w-full px-3 py-2 bg-black/40 rounded" />
          <input value={form.startTime} onChange={e => handleChange('startTime', e.target.value)} placeholder="Start time (e.g., 21:00)" className="w-full px-3 py-2 bg-black/40 rounded" />
        </div>
        <input value={form.endTime} onChange={e => handleChange('endTime', e.target.value)} placeholder="End time (optional)" className="w-full px-3 py-2 bg-black/40 rounded" />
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
          <button onClick={addCustomCategory} className="px-3 py-2 bg-blue-600 text-white rounded">Add</button>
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
          <input type="number" min={0} value={form.ageRestriction} onChange={e => handleChange('ageRestriction', e.target.value)} className="w-full px-3 py-2 bg-black/40 rounded" />
        </div>

        <div className="space-y-2">
          <label className="block mb-1">Ticket Types</label>
          <div className="space-y-2">
            {ticketTypes.map((t, i) => (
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
          <label className="block mb-1">Image</label>
          <input type="file" accept="image/*" onChange={e => setImage(e.target.files?.[0] || null)} />
        </div>

        <div className="flex gap-2">
          <button className="px-4 py-2 bg-emerald-600 text-white rounded" disabled={loading}>{loading ? 'Creating...' : 'Create Event'}</button>
          <button type="button" onClick={() => router.push('/admin/events')} className="px-4 py-2 bg-white/6 rounded">Cancel</button>
        </div>
      </form>
    </div>
  )
}
