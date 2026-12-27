'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { RamadanSlot } from '@/types'

const HOLD_KEY = 'ramadan_hold'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

type Step = 'grid' | 'form' | 'paying'

function SlotButton({ slot, loading, onSelect }: { slot: RamadanSlot; loading: boolean; onSelect: (s: RamadanSlot) => void }) {
  const isAvail = slot.status === 'AVAILABLE'
  const isHeld = slot.status === 'HELD'
  const isFull = slot.status === 'SPONSORED'
  const isPending = slot.status === 'CLAIMED_PENDING'
  const isSahur = slot.meal_type === 'SAHUR'
  return (
    <button
      disabled={(!isAvail && !isHeld) || loading}
      onClick={() => isAvail ? onSelect(slot) : undefined}
      title={isFull && slot.donor_name && !slot.donor_anonymous
        ? slot.donor_name
        : isPending
        ? 'Payment submitted — awaiting mosque verification'
        : isHeld
        ? (() => {
            if (!slot.hold_expires_at) return 'Reserved by another donor — will release shortly'
            const mins = Math.max(1, Math.ceil((slot.hold_expires_at - Math.floor(Date.now() / 1000)) / 60))
            return `Reserved by another donor — will release in ${mins} min`
          })()
        : undefined}
      className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-all border
        ${isFull ? 'bg-[#1A3D2B] border-[#1A3D2B] text-white' : ''}
        ${isPending ? 'bg-orange-200 border-orange-400 text-orange-700' : ''}
        ${isHeld ? 'bg-amber-100 border-amber-300 text-amber-700' : ''}
        ${isAvail && isSahur ? 'bg-blue-50 border-blue-300 text-blue-700 hover:border-blue-500 hover:bg-blue-100 cursor-pointer' : ''}
        ${isAvail && !isSahur ? 'bg-white border-gray-200 text-[#1A3D2B] hover:border-[#1A3D2B] hover:bg-emerald-50 cursor-pointer' : ''}
      `}
    >
      <span className="text-[9px]">{sgd(slot.amount)}</span>
      <span>{isFull ? '✓' : isPending ? '◎' : isHeld ? '⏱' : '+'}</span>
    </button>
  )
}

export default function SlotGrid({ slots, night, mosqueId }: { slots: RamadanSlot[]; night: number; mosqueId?: string }) {
  const router = useRouter()
  const [step, setStep] = useState<Step>('grid')
  const [selected, setSelected] = useState<RamadanSlot | null>(null)
  const [holdToken, setHoldToken] = useState('')
  const [holdExpiry, setHoldExpiry] = useState(0)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [orderRef, setOrderRef] = useState('')

  // Restore hold from localStorage on mount (page refresh during 15-min hold)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(HOLD_KEY)
      if (!saved) return
      const { slotId, holdToken: token, expiresAt } = JSON.parse(saved) as { slotId: string; holdToken: string; expiresAt: number }
      if (expiresAt <= Math.floor(Date.now() / 1000)) { localStorage.removeItem(HOLD_KEY); return }
      const slot = slots.find(s => s.id === slotId)
      if (!slot) { localStorage.removeItem(HOLD_KEY); return }
      setSelected(slot)
      setHoldToken(token)
      setHoldExpiry(expiresAt)
      startCountdown(expiresAt)
      setStep('form')
    } catch { localStorage.removeItem(HOLD_KEY) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const mealTypes = [...new Set(slots.map(s => s.meal_type))] as RamadanSlot['meal_type'][]
  const [activeMeal, setActiveMeal] = useState<RamadanSlot['meal_type'] | 'ALL'>('ALL')

  // Countdown timer while holding
  const startCountdown = (expiresAt: number) => {
    const tick = () => {
      const remaining = Math.max(0, expiresAt - Math.floor(Date.now() / 1000))
      setCountdown(remaining)
      if (remaining > 0) setTimeout(tick, 1000)
    }
    tick()
  }

  async function handleSelectSlot(slot: RamadanSlot) {
    if (slot.status !== 'AVAILABLE') return
    setSelected(slot)
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/ramadan/slots/${slot.id}/hold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mosque_id: mosqueId }),
      })
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? 'This slot is no longer available')
        setSelected(null)
        return
      }
      const data = await res.json()
      setHoldToken(data.hold_token)
      setHoldExpiry(data.expires_at)
      startCountdown(data.expires_at)
      try { localStorage.setItem(HOLD_KEY, JSON.stringify({ slotId: slot.id, holdToken: data.hold_token, expiresAt: data.expires_at })) } catch { /* storage unavailable */ }
      setStep('form')
    } catch {
      setError('Failed to reserve slot. Please try again.')
      setSelected(null)
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmitClaim(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !email.trim()) { setError('Name and email are required'); return }
    if (!selected) return

    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/ramadan/slots/${selected.id}/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hold_token: holdToken, donor_name: name.trim(), donor_email: email.trim(), donor_anonymous: anonymous, mosque_id: mosqueId ?? null }),
      })
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? 'Something went wrong')
        return
      }
      const data = await res.json()
      try { localStorage.removeItem(HOLD_KEY) } catch { /* ignore */ }
      setOrderRef(data.order_reference)
      setStep('paying')
      // Brief paying step shows status link, then auto-navigate
      setTimeout(() => router.push(`/pay/${data.order_reference}`), 2500)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const visibleSlots = activeMeal === 'ALL' ? slots : slots.filter(s => s.meal_type === activeMeal)
  const available = visibleSlots.filter(s => s.status === 'AVAILABLE').length
  const sponsored = visibleSlots.filter(s => s.status === 'SPONSORED').length
  const held = visibleSlots.filter(s => s.status === 'HELD').length
  const pending = visibleSlots.filter(s => s.status === 'CLAIMED_PENDING').length

  if (!slots.length) return null

  if (step === 'paying' && orderRef) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 text-center">
        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
          <svg className="w-5 h-5 text-emerald-600 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
          </svg>
        </div>
        <p className="font-semibold text-[#1A3D2B] mb-1">Redirecting to PayNow…</p>
        <p className="text-xs text-gray-400 mb-4">Save this link to track your sponsorship:</p>
        <a
          href={`/ramadan/status/${orderRef}`}
          className="text-xs font-mono text-[#1A3D2B] underline break-all"
          onClick={e => e.stopPropagation()}
        >
          /ramadan/status/{orderRef}
        </a>
      </div>
    )
  }

  if (step === 'form' && selected) {
    const mins = Math.floor(countdown / 60)
    const secs = countdown % 60
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => { setStep('grid'); setSelected(null); try { localStorage.removeItem(HOLD_KEY) } catch { /* ignore */ } }} className="text-gray-400 hover:text-gray-600 text-lg">←</button>
          <div>
            <p className="text-xs text-gray-400">Reserved for</p>
            <p className="font-bold text-[#1A3D2B] tabular-nums">
              {mins}:{String(secs).padStart(2, '0')}
            </p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-xs text-gray-400">Night {night} · {selected.meal_type}</p>
            <p className="font-bold text-[#1A3D2B]">{sgd(selected.amount)}</p>
          </div>
        </div>

        {countdown === 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-sm text-amber-800 mb-3">
            Your hold expired. Please select another slot.
          </div>
        )}

        <form onSubmit={handleSubmitClaim} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Your name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ahmad bin Abdullah"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 focus:border-[#1A3D2B]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="ahmad@email.com"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 focus:border-[#1A3D2B]"
              required
            />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => setAnonymous(a => !a)}
              className={`w-10 h-5 rounded-full transition-colors flex-shrink-0 ${anonymous ? 'bg-[#1A3D2B]' : 'bg-gray-200'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full m-0.5 transition-transform ${anonymous ? 'translate-x-5' : 'translate-x-0'}`} />
            </div>
            <span className="text-sm text-gray-600">Show as Anonymous on the board</span>
          </label>

          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          <button
            type="submit"
            disabled={loading || countdown === 0}
            className="w-full py-3.5 bg-[#1A3D2B] text-white font-bold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-40 transition-colors"
          >
            {loading ? 'Preparing payment…' : `Continue to PayNow · ${sgd(selected.amount)}`}
          </button>
          <p className="text-center text-xs text-gray-400">Payment instructions will appear on the next page.</p>
        </form>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-bold text-[#1A3D2B] text-sm">Sponsorship Slots</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            {available} available · {sponsored} sponsored{pending > 0 ? ` · ${pending} pending` : ''}{held > 0 ? ` · ${held} reserved` : ''}
          </p>
        </div>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${available > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
          {available > 0 ? 'Open' : 'Full'}
        </span>
      </div>

      {mealTypes.length > 1 && (
        <div className="flex gap-1.5 mb-3">
          {(['ALL', ...mealTypes] as const).map(t => (
            <button
              key={t}
              onClick={() => setActiveMeal(t)}
              className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${activeMeal === t ? 'bg-[#1A3D2B] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
            >
              {t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg mb-3">{error}</p>}

      {activeMeal === 'ALL' && mealTypes.length > 1
        ? mealTypes.map(meal => {
            const groupSlots = visibleSlots.filter(s => s.meal_type === meal)
            if (!groupSlots.length) return null
            return (
              <div key={meal} className="mb-3">
                <p className="text-xs font-semibold text-gray-500 mb-1.5">
                  {meal.charAt(0) + meal.slice(1).toLowerCase()}
                  {(() => {
                    const amounts = [...new Set(groupSlots.map(s => s.amount))]
                    return amounts.length === 1
                      ? ` — ${sgd(amounts[0])} per slot`
                      : ` — ${sgd(Math.min(...amounts))}–${sgd(Math.max(...amounts))} per slot`
                  })()}
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {groupSlots.map(slot => <SlotButton key={slot.id} slot={slot} loading={loading} onSelect={handleSelectSlot} />)}
                </div>
              </div>
            )
          })
        : (
          <div className="grid grid-cols-5 gap-1.5">
            {visibleSlots.map(slot => <SlotButton key={slot.id} slot={slot} loading={loading} onSelect={handleSelectSlot} />)}
          </div>
        )
      }

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
        <span className="text-[10px] text-gray-400 flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-white border border-gray-200" />Iftar</span>
        <span className="text-[10px] text-gray-400 flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-blue-50 border border-blue-300" />Sahur</span>
        <span className="text-[10px] text-gray-400 flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-amber-100 border border-amber-300" />Reserved (15 min)</span>
        <span className="text-[10px] text-gray-400 flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-orange-200 border border-orange-400" />Pending Verification</span>
        <span className="text-[10px] text-gray-400 flex items-center gap-1"><span className="inline-block w-3 h-3 rounded bg-[#1A3D2B]" />Sponsored</span>
      </div>
      <p className="text-xs text-gray-400 mt-1.5">Select an available slot to sponsor. Each slot is held for 15 minutes while you complete payment.</p>
    </div>
  )
}
