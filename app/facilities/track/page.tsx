'use client'

import { useState } from 'react'
import Nav from '@/components/layout/Nav'
import type { FacilityBooking } from '@/types'

function FeedbackWidget({ booking, email }: { booking: FacilityBooking; email: string }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [submitted, setSubmitted] = useState(!!booking.feedback_rating)
  const [loading, setLoading] = useState(false)

  if (submitted) {
    return (
      <div className="mt-3 text-xs text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2">
        ✓ Thank you for your feedback{booking.feedback_rating ? ` (${booking.feedback_rating}★)` : ''}
      </div>
    )
  }

  async function submit() {
    if (!rating) return
    setLoading(true)
    try {
      const res = await fetch(`/api/facilities/bookings/${booking.id}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, rating, comment }),
      })
      if (res.ok) setSubmitted(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-3 bg-white/60 rounded-xl px-3 py-3 space-y-2">
      <p className="text-xs font-semibold text-gray-600">How was your experience?</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map(s => (
          <button
            key={s}
            type="button"
            onClick={() => setRating(s)}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(0)}
            className="text-xl leading-none transition-transform hover:scale-110"
          >
            <span className={(hover || rating) >= s ? 'text-[#C9A84C]' : 'text-gray-300'}>★</span>
          </button>
        ))}
      </div>
      {rating > 0 && (
        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder="Any comments? (optional)"
          rows={2}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:border-[#1A3D2B] resize-none"
        />
      )}
      {rating > 0 && (
        <button
          onClick={submit}
          disabled={loading}
          className="px-4 py-1.5 rounded-lg bg-[#1A3D2B] text-white text-xs font-semibold hover:bg-[#153024] disabled:opacity-60 transition-colors"
        >
          {loading ? 'Submitting…' : 'Submit feedback'}
        </button>
      )}
    </div>
  )
}

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  pending:   { bg: 'bg-amber-50',  text: 'text-amber-700',  label: 'Pending review' },
  confirmed: { bg: 'bg-green-50',  text: 'text-green-700',  label: 'Confirmed' },
  rejected:  { bg: 'bg-red-50',    text: 'text-red-600',    label: 'Not approved' },
  cancelled: { bg: 'bg-gray-50',   text: 'text-gray-500',   label: 'Cancelled' },
}

function fmt(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export default function FacilitiesTrackPage() {
  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
  const [ref, setRef] = useState('')
  const [email, setEmail] = useState('')
  const [bookings, setBookings] = useState<FacilityBooking[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState<string | null>(null)

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    setError('')
    setBookings(null)
    try {
      const params = new URLSearchParams({ email: email.trim() })
      if (ref.trim()) params.set('ref', ref.trim())
      const res = await fetch(`/api/facilities/track?${params}`)
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Not found'); return }
      setBookings(data)
      if (data.length === 0) setError('No bookings found for this email.')
    } catch {
      setError('Network error, please try again')
    } finally {
      setLoading(false)
    }
  }

  async function handleCancel(booking: FacilityBooking) {
    if (!confirm(`Cancel booking for ${booking.facility_name} on ${fmt(booking.date)}?`)) return
    setCancelling(booking.id)
    try {
      const res = await fetch(`/api/facilities/bookings/${booking.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const data = await res.json()
      if (!res.ok) { alert(data.error ?? 'Cancel failed'); return }
      setBookings(bks => bks?.map(b => b.id === booking.id ? { ...b, status: 'cancelled' } : b) ?? null)
    } finally {
      setCancelling(null)
    }
  }

  return (
    <>
      <Nav mosqueName={mosqueName} />
      <main className="min-h-screen bg-[#F0F4F3] px-6 py-12">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <p className="text-[#C9A84C] text-xs font-semibold tracking-widest mb-1">FACILITIES</p>
            <h1 className="text-3xl font-bold text-[#1A3D2B]">Track My Booking</h1>
            <p className="text-gray-500 text-sm mt-1">Enter your email to view your booking status</p>
          </div>

          <form onSubmit={handleSearch} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Email address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                placeholder="ahmad@example.com"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Booking reference (optional)</label>
              <input
                type="text"
                value={ref}
                onChange={e => { setRef(e.target.value.toUpperCase()); setError('') }}
                placeholder="BKG-XXXXXX"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm font-mono focus:outline-none focus:border-[#1A3D2B]"
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#1A3D2B] text-white font-semibold text-sm hover:bg-[#153024] transition-colors disabled:opacity-60"
            >
              {loading ? 'Searching…' : 'Find my bookings'}
            </button>
          </form>

          {bookings && bookings.length > 0 && (
            <div className="space-y-3">
              {bookings.map(b => {
                const s = STATUS_STYLES[b.status] ?? STATUS_STYLES.pending
                return (
                  <div key={b.id} className={`rounded-2xl border border-gray-100 shadow-sm p-5 ${s.bg}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-[#1A3D2B] text-base">{b.facility_name}</p>
                        <p className="text-sm text-gray-600 mt-0.5">{fmt(b.date)} · {b.start_time}–{b.end_time}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{b.purpose}{b.pax ? ` · ${b.pax} pax` : ''}</p>
                        <p className="text-xs font-mono text-gray-400 mt-1">{b.id}</p>
                      </div>
                      <span className={`flex-shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold ${s.text} bg-white/60`}>
                        {s.label}
                      </span>
                    </div>
                    {b.admin_notes && (
                      <p className="mt-3 text-sm text-gray-700 bg-white/70 rounded-xl px-3 py-2">
                        <span className="font-semibold">Note from mosque:</span> {b.admin_notes}
                      </p>
                    )}
                    {b.status === 'pending' && (
                      <button
                        onClick={() => handleCancel(b)}
                        disabled={cancelling === b.id}
                        className="mt-3 text-xs text-red-500 hover:text-red-700 font-medium disabled:opacity-50"
                      >
                        {cancelling === b.id ? 'Cancelling…' : 'Cancel this request'}
                      </button>
                    )}
                    {b.status === 'confirmed' && b.date < new Date().toISOString().slice(0, 10) && (
                      <FeedbackWidget booking={b} email={email} />
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </>
  )
}
