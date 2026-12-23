'use client'

import { useState, useRef } from 'react'
import type { Facility, FacilityBooking } from '@/types'
import { FACILITY_TYPES, FACILITY_AMENITIES } from '@/types'

async function uploadImage(file: File): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Upload failed')
  return data.url as string
}

function fmtDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-600',
  cancelled: 'bg-gray-100 text-gray-500',
}

const EMPTY_FORM = { name: '', type: '', description: '', building: '', level: '', room: '', capacity: '', image_url: '', open_time: '', close_time: '', min_notice_hours: '', price_per_hour: '', price_flat: '', amenities: [] as string[] }

function facilityToForm(f: Facility): typeof EMPTY_FORM {
  return {
    name: f.name,
    type: f.type ?? '',
    description: f.description ?? '',
    building: f.building ?? '',
    level: f.level ?? '',
    room: f.room ?? '',
    capacity: f.capacity != null ? String(f.capacity) : '',
    image_url: f.image_url ?? '',
    open_time: f.open_time ?? '',
    close_time: f.close_time ?? '',
    min_notice_hours: f.min_notice_hours != null ? String(f.min_notice_hours) : '',
    price_per_hour: f.price_per_hour != null ? String(f.price_per_hour / 100) : '',
    price_flat: f.price_flat != null ? String(f.price_flat / 100) : '',
    amenities: f.amenities ?? [],
  }
}

function FacilityForm({ editingFacility, onSaved, onCancel }: {
  editingFacility: Facility | null
  onSaved: (f: Facility) => void
  onCancel: () => void
}) {
  const [form, setForm] = useState(editingFacility ? facilityToForm(editingFacility) : EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const isEdit = editingFacility != null

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  function toggleAmenity(a: string) {
    setForm(f => ({
      ...f,
      amenities: f.amenities.includes(a) ? f.amenities.filter(x => x !== a) : [...f.amenities, a],
    }))
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const url = await uploadImage(file)
      setForm(f => ({ ...f, image_url: url }))
    } catch {
      setError('Image upload failed. Check your Supabase storage settings.')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError('Name is required'); return }
    setLoading(true)
    setError('')
    const payload = {
      name: form.name,
      type: form.type || undefined,
      description: form.description || undefined,
      building: form.building || undefined,
      level: form.level || undefined,
      room: form.room || undefined,
      capacity: form.capacity ? Number(form.capacity) : undefined,
      image_url: form.image_url || undefined,
      amenities: form.amenities.length ? form.amenities : undefined,
      open_time: form.open_time || undefined,
      close_time: form.close_time || undefined,
      min_notice_hours: form.min_notice_hours ? Number(form.min_notice_hours) : undefined,
      price_per_hour: form.price_per_hour !== '' ? Math.round(parseFloat(form.price_per_hour) * 100) : undefined,
      price_flat: form.price_flat !== '' ? Math.round(parseFloat(form.price_flat) * 100) : undefined,
    }
    try {
      const url = isEdit ? `/api/admin/facilities/${editingFacility!.id}` : '/api/admin/facilities'
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Failed'); return }
      onSaved(data)
    } catch {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-[#1A3D2B] text-base">{isEdit ? 'Edit facility' : 'Add facility'}</h2>
        <button type="button" onClick={onCancel} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Name *</label>
          <input required value={form.name} onChange={set('name')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
            placeholder="Prayer Hall" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Type</label>
          <select value={form.type} onChange={set('type')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]">
            <option value="">Select type…</option>
            {FACILITY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Description</label>
          <input value={form.description} onChange={set('description')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
            placeholder="Brief description" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Building</label>
          <input value={form.building} onChange={set('building')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
            placeholder="Main Block" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Level</label>
            <input value={form.level} onChange={set('level')}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
              placeholder="L2" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Room</label>
            <input value={form.room} onChange={set('room')}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
              placeholder="R-01" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Capacity (pax)</label>
          <input type="number" min={1} value={form.capacity} onChange={set('capacity')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
            placeholder="e.g. 200" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Min notice (hours)</label>
          <input type="number" min={0} value={form.min_notice_hours} onChange={set('min_notice_hours')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
            placeholder="e.g. 48" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Rate / hour (SGD, 0 = free)</label>
          <input type="number" min={0} step="0.01" value={form.price_per_hour} onChange={set('price_per_hour')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
            placeholder="e.g. 50.00" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Flat rate / session (SGD, 0 = free)</label>
          <input type="number" min={0} step="0.01" value={form.price_flat} onChange={set('price_flat')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
            placeholder="e.g. 200.00" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Opens</label>
          <input type="time" value={form.open_time} onChange={set('open_time')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Closes</label>
          <input type="time" value={form.close_time} onChange={set('close_time')}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-2">Amenities included</label>
        <div className="flex flex-wrap gap-2">
          {FACILITY_AMENITIES.map(a => (
            <button key={a} type="button" onClick={() => toggleAmenity(a)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                form.amenities.includes(a)
                  ? 'bg-[#1A3D2B] text-white border-[#1A3D2B]'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-[#1A3D2B]'
              }`}>
              {a}
            </button>
          ))}
        </div>
      </div>

      <div className="col-span-2">
        <label className="block text-xs font-semibold text-gray-600 mb-1.5">Facility Image</label>
        <div className="flex items-center gap-2 mb-2">
          <label className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
            uploading ? 'bg-gray-100 text-gray-400 border-gray-200' : 'bg-white border-[#1A3D2B] text-[#1A3D2B] hover:bg-emerald-50'
          }`}>
            {uploading
              ? <><span className="inline-block w-3.5 h-3.5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />Uploading…</>
              : <>📷 Upload photo</>}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} disabled={uploading} />
          </label>
          {form.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.image_url} alt="preview" className="w-10 h-10 rounded-lg object-cover border border-gray-200" />
          )}
        </div>
        <div className="flex items-center gap-2">
          <input type="url" value={form.image_url} onChange={set('image_url')}
            className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
            placeholder="Or paste a public image URL…" />
          {form.image_url && (
            <button type="button" onClick={() => setForm(f => ({ ...f, image_url: '' }))}
              className="text-gray-400 hover:text-red-500 text-lg leading-none">×</button>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-[#1A3D2B] text-white font-semibold text-sm hover:bg-[#153024] transition-colors disabled:opacity-60">
          {loading ? (isEdit ? 'Saving…' : 'Adding…') : (isEdit ? 'Save changes' : 'Add facility')}
        </button>
        <button type="button" onClick={onCancel} className="text-sm text-gray-400 hover:text-gray-600">Cancel</button>
      </div>
    </form>
  )
}

function BookingCard({ booking: initial }: { booking: FacilityBooking }) {
  const [booking, setBooking] = useState(initial)
  const [loading, setLoading] = useState<'confirmed' | 'rejected' | null>(null)

  async function update(status: 'confirmed' | 'rejected') {
    setLoading(status)
    try {
      const res = await fetch(`/api/admin/facilities/bookings/${booking.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (res.ok) setBooking(await res.json())
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="p-4 border-b border-amber-100 last:border-b-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-semibold text-sm text-gray-900">{booking.facility_name}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {fmtDate(booking.date)} · {booking.start_time} – {booking.end_time}
            {booking.pax ? ` · ${booking.pax} pax` : ''}
          </p>
          <p className="text-xs text-gray-600 mt-1"><span className="font-medium">Purpose:</span> {booking.purpose}</p>
          <p className="text-xs text-gray-500 mt-0.5">{booking.organizer_name} · {booking.organizer_email}</p>
          <p className="text-xs font-mono text-gray-300 mt-1">{booking.id}</p>
        </div>
        {booking.status === 'pending' && (
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={() => update('confirmed')}
              disabled={loading !== null}
              className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition-colors disabled:opacity-60"
            >
              {loading === 'confirmed' ? '…' : 'Approve'}
            </button>
            <button
              onClick={() => update('rejected')}
              disabled={loading !== null}
              className="px-3 py-1.5 rounded-lg bg-red-100 text-red-600 text-xs font-semibold hover:bg-red-200 transition-colors disabled:opacity-60"
            >
              {loading === 'rejected' ? '…' : 'Reject'}
            </button>
          </div>
        )}
        {booking.status !== 'pending' && (
          <span className={`flex-shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold ${STATUS_STYLES[booking.status]}`}>
            {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
          </span>
        )}
      </div>
    </div>
  )
}

export default function AdminFacilitiesClient({
  facilities: initFacilities,
  pendingBookings,
  allBookings,
}: {
  facilities: Facility[]
  pendingBookings: FacilityBooking[]
  allBookings: FacilityBooking[]
}) {
  const [facilities, setFacilities] = useState(initFacilities)
  const [showForm, setShowForm] = useState(false)
  const [editingFacility, setEditingFacility] = useState<Facility | null>(null)

  function openAdd() { setEditingFacility(null); setShowForm(true) }
  function openEdit(f: Facility) { setEditingFacility(f); setShowForm(true) }
  function closeForm() { setShowForm(false); setEditingFacility(null) }

  function handleSaved(saved: Facility) {
    setFacilities(list =>
      editingFacility
        ? list.map(f => f.id === saved.id ? saved : f)
        : [...list, saved]
    )
    closeForm()
  }

  return (
    <div className="space-y-6">
      {showForm ? (
        <FacilityForm editingFacility={editingFacility} onSaved={handleSaved} onCancel={closeForm} />
      ) : (
        <div className="flex justify-end">
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A3D2B] text-white font-semibold text-sm hover:bg-[#153024] transition-colors"
          >
            <span className="text-lg leading-none">+</span> Add facility
          </button>
        </div>
      )}

      {pendingBookings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-amber-200 flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h2 className="font-semibold text-amber-800 text-sm">{pendingBookings.length} pending booking{pendingBookings.length > 1 ? 's' : ''}</h2>
          </div>
          {pendingBookings.map(b => <BookingCard key={b.id} booking={b} />)}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50">
          <h2 className="font-semibold text-[#1A3D2B] text-sm">All bookings</h2>
        </div>
        {allBookings.length === 0 ? (
          <div className="px-5 py-10 text-center text-gray-400 text-sm">No bookings yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  {['Facility', 'Date', 'Time', 'Purpose', 'Organizer', 'Status'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allBookings.map(b => (
                  <tr key={b.id} className="border-b border-gray-50">
                    <td className="px-5 py-3.5 text-sm font-medium text-gray-800">{b.facility_name}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-600 whitespace-nowrap">{fmtDate(b.date)}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-600 whitespace-nowrap">{b.start_time} – {b.end_time}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-600 max-w-[160px] truncate">{b.purpose}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-600">{b.organizer_name}</td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${STATUS_STYLES[b.status]}`}>
                        {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {facilities.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
            <h2 className="font-semibold text-[#1A3D2B] text-sm">Facilities ({facilities.length})</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {facilities.map(f => (
              <div key={f.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm text-gray-900">{f.name}</p>
                  {f.description && <p className="text-xs text-gray-400 truncate">{f.description}</p>}
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {f.capacity && <span className="text-xs text-gray-400">{f.capacity} pax</span>}
                  {(f.price_per_hour != null || f.price_flat != null) && (
                    <span className="text-xs text-[#1A3D2B] font-semibold">
                      {f.price_per_hour != null && f.price_per_hour > 0 ? `S$${(f.price_per_hour/100).toFixed(0)}/hr` : ''}
                      {f.price_flat != null && f.price_flat > 0 ? `${f.price_per_hour ? ' · ' : ''}S$${(f.price_flat/100).toFixed(0)} flat` : ''}
                      {(f.price_per_hour === 0 && f.price_flat === 0) ? 'Free' : ''}
                    </span>
                  )}
                  <button
                    onClick={() => openEdit(f)}
                    className="text-xs font-semibold text-gray-400 hover:text-[#1A3D2B] px-2.5 py-1 rounded-lg border border-gray-200 hover:border-[#1A3D2B] transition-colors"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
