'use client'

import { useState } from 'react'
import { BOOKING_PURPOSES } from '@/types'

type Step = 'form' | 'review' | 'done'

interface FormData {
  date: string
  start_time: string
  end_time: string
  purpose: string
  organizer_name: string
  organizer_email: string
  organizer_phone: string
  pax: string
  special_requirements: string
}

const EMPTY: FormData = {
  date: '', start_time: '', end_time: '', purpose: '',
  organizer_name: '', organizer_email: '', organizer_phone: '',
  pax: '', special_requirements: '',
}

function fmt(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export default function FacilityBookingForm({
  facilityId,
  facilityName,
  openTime,
  closeTime,
  minNoticeHours,
}: {
  facilityId: string
  facilityName: string
  openTime?: string
  closeTime?: string
  minNoticeHours?: number
}) {
  const [step, setStep] = useState<Step>('form')
  const [form, setForm] = useState<FormData>(EMPTY)
  const [loading, setLoading] = useState(false)
  const [bookingId, setBookingId] = useState('')
  const [error, setError] = useState('')

  const set = (k: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  function minDate() {
    if (!minNoticeHours) return new Date().toISOString().slice(0, 10)
    const d = new Date(Date.now() + minNoticeHours * 36e5)
    return d.toISOString().slice(0, 10)
  }

  function validateAndReview(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (form.end_time <= form.start_time) { setError('End time must be after start time'); return }
    if (openTime && form.start_time < openTime) { setError(`Facility opens at ${openTime}`); return }
    if (closeTime && form.end_time > closeTime) { setError(`Facility closes at ${closeTime}`); return }
    setStep('review')
  }

  async function handleSubmit() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/facilities/${facilityId}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, pax: form.pax ? Number(form.pax) : undefined }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Submission failed'); setStep('form'); return }
      setBookingId(data.id)
      setStep('done')
    } catch {
      setError('Network error, please try again')
      setStep('form')
    } finally {
      setLoading(false)
    }
  }

  const inp = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#1A3D2B]'

  if (step === 'done') {
    return (
      <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center space-y-2">
        <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto">
          <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="font-bold text-green-800 text-lg">Booking request submitted</p>
        <p className="text-green-700 text-sm">We&apos;ll confirm within 24 hours. Check your email for details.</p>
        <p className="text-green-600 text-xs font-mono">Reference: {bookingId}</p>
        <a href="/facilities/track" className="inline-block mt-2 text-xs text-[#1A3D2B] underline underline-offset-2">
          Track your booking →
        </a>
      </div>
    )
  }

  if (step === 'review') {
    return (
      <div className="space-y-5">
        <div className="bg-[#1A3D2B]/5 rounded-2xl p-5 space-y-3">
          <p className="text-xs font-semibold text-[#1A3D2B] uppercase tracking-wider">Review your request</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <div><span className="text-gray-500">Facility</span><p className="font-medium text-gray-800">{facilityName}</p></div>
            <div><span className="text-gray-500">Date</span><p className="font-medium text-gray-800">{fmt(form.date)}</p></div>
            <div><span className="text-gray-500">Time</span><p className="font-medium text-gray-800">{form.start_time} – {form.end_time}</p></div>
            <div><span className="text-gray-500">Pax</span><p className="font-medium text-gray-800">{form.pax || '—'}</p></div>
            <div><span className="text-gray-500">Purpose</span><p className="font-medium text-gray-800">{form.purpose}</p></div>
            <div><span className="text-gray-500">Name</span><p className="font-medium text-gray-800">{form.organizer_name}</p></div>
            <div><span className="text-gray-500">Email</span><p className="font-medium text-gray-800">{form.organizer_email}</p></div>
            {form.organizer_phone && <div><span className="text-gray-500">Phone</span><p className="font-medium text-gray-800">{form.organizer_phone}</p></div>}
            {form.special_requirements && (
              <div className="col-span-2"><span className="text-gray-500">Special requirements</span><p className="font-medium text-gray-800">{form.special_requirements}</p></div>
            )}
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-3">
          <button
            onClick={() => setStep('form')}
            className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
          >
            ← Edit
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 py-3 rounded-xl bg-[#1A3D2B] text-white font-semibold text-sm hover:bg-[#153024] transition-colors disabled:opacity-60"
          >
            {loading ? 'Submitting…' : 'Confirm & submit'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={validateAndReview} className="space-y-4">
      {(openTime || closeTime) && (
        <p className="text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2">
          Operating hours: {openTime ?? '—'} – {closeTime ?? '—'}
          {minNoticeHours ? ` · Min ${minNoticeHours}h notice required` : ''}
        </p>
      )}

      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1.5">Purpose *</label>
        <select required value={form.purpose} onChange={set('purpose')} className={inp}>
          <option value="">Select activity type…</option>
          {BOOKING_PURPOSES.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Date *</label>
          <input required type="date" value={form.date} onChange={set('date')} min={minDate()} className={inp} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Number of pax</label>
          <input type="number" min={1} value={form.pax} onChange={set('pax')} className={inp} placeholder="e.g. 50" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Start time *</label>
          <input required type="time" value={form.start_time} onChange={set('start_time')} min={openTime} className={inp} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">End time *</label>
          <input required type="time" value={form.end_time} onChange={set('end_time')} max={closeTime} className={inp} />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1.5">Your name *</label>
        <input required value={form.organizer_name} onChange={set('organizer_name')} className={inp} placeholder="Ahmad bin Abdullah" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Email *</label>
          <input required type="email" value={form.organizer_email} onChange={set('organizer_email')} className={inp} placeholder="ahmad@example.com" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Phone (optional)</label>
          <input type="tel" value={form.organizer_phone} onChange={set('organizer_phone')} className={inp} placeholder="+65 9123 4567" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1.5">Special requirements (optional)</label>
        <textarea
          value={form.special_requirements}
          onChange={set('special_requirements')}
          rows={2}
          className={`${inp} resize-none`}
          placeholder="e.g. Wheelchair access needed, extra chairs required"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        className="w-full py-3 rounded-xl bg-[#1A3D2B] text-white font-semibold text-sm hover:bg-[#153024] transition-colors"
      >
        Review request →
      </button>
    </form>
  )
}
