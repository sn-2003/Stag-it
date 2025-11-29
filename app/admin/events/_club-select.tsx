"use client"

import { useState, useMemo, useRef, useEffect } from 'react'

type Club = { id: string; name: string }

export default function ClubSelect({ clubs, value, onChange }: { clubs: Club[], value?: string, onChange: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement | null>(null)

  const filtered = useMemo(() => {
    if (!query) return clubs.slice(0, 50)
    const q = query.toLowerCase()
    return clubs.filter(c => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)).slice(0, 50)
  }, [clubs, query])

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('click', onDoc)
    return () => document.removeEventListener('click', onDoc)
  }, [])

  const selected = clubs.find(c => c.id === value)

  return (
    <div className="relative" ref={ref}>
      <div className="flex gap-2">
        <input
          className="w-full px-3 py-2 bg-black/40 rounded"
          placeholder={selected ? selected.name : 'Select club...'}
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
        />
        <button type="button" onClick={() => { setQuery(''); setOpen(s => !s) }} className="px-3 py-2 bg-white/6 rounded">{selected ? 'Clear' : 'Open'}</button>
      </div>

      {open && (
        <div className="absolute z-50 mt-1 max-h-48 w-full overflow-auto bg-slate-800 border border-white/6 rounded shadow">
          {filtered.length === 0 && <div className="p-2 text-sm text-gray-400">No clubs</div>}
          {filtered.map(c => (
            <div key={c.id} className="px-3 py-2 hover:bg-white/6 cursor-pointer" onClick={() => { onChange(c.id); setOpen(false); setQuery('') }}>
              <div className="text-sm">{c.name}</div>
              <div className="text-xs text-gray-400">{c.id}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
