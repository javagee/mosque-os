'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { BoardConfig, BoardSlot, BoardPeriodSummary, BoardActivity } from '@/lib/board-store'
import { BOARD_ACTIVITY_LABELS, formatFridayDate } from '@/lib/board-store'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

const ACTIVITIES: BoardActivity[] = ['JAMUAN', 'REFRESHMENT', 'NASI_AMAL', 'WELFARE', 'GENERAL']

type Props = {
  config: BoardConfig
  summaries: BoardPeriodSummary[]
  pendingSlots: BoardSlot[]
  slotsByPeriod: Record<string, BoardSlot[]>
  upcomingFridays: string[]
}

export default function JumaatAdminConfig({ config: initial, summaries, pendingSlots, slotsByPeriod, upcomingFridays }: Props) {
  const router = useRouter()
  const [config, setConfig] = useState(initial)
  const [defaultTargetStr, setDefaultTargetStr] = useState(String(initial.default_target / 100))
  const [label, setLabel] = useState(initial.label ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Slot creation state
  const [slotDate, setSlotDate] = useState(upcomingFridays[0] ?? '')
  const [slotActivity, setSlotActivity] = useState<BoardActivity>('JAMUAN')
  const [slotDenominations, setSlotDenominations] = useState<{ amount: string; qty: string }[]>([{ amount: '80', qty: '10' }])
  const [creatingSlots, setCreatingSlots] = useState(false)
  const [slotsCreated, setSlotsCreated] = useState(0)

  // Verify state
  const [verifyingSlot, setVerifyingSlot] = useState<string | null>(null)

  async function handleSave() {
    setSaving(true)
    await fetch('/api/admin/jumaat/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...config,
        default_target: Math.round(parseFloat(defaultTargetStr || '300') * 100),
        label: label.trim() || undefined,
      }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => { setSaved(false); router.refresh() }, 1500)
  }

  async function handleCreateSlots(e: React.FormEvent) {
    e.preventDefault()
    setCreatingSlots(true)
    setSlotsCreated(0)
    let total = 0
    for (const denom of slotDenominations) {
      const amount_cents = Math.round(parseFloat(denom.amount || '0') * 100)
      const qty = parseInt(denom.qty || '0')
      if (!amount_cents || !qty) continue
      const res = await fetch(`/api/admin/jumaat/periods/${slotDate}/slots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_cents, quantity: qty, activity: slotActivity }),
      })
      if (res.ok) { const data = await res.json(); total += data.created ?? 0 }
    }
    setSlotsCreated(total)
    setCreatingSlots(false)
    router.refresh()
  }

  async function handleVerify(slotId: string) {
    setVerifyingSlot(slotId)
    await fetch(`/api/admin/jumaat/slots/${slotId}/verify`, { method: 'POST' })
    setVerifyingSlot(null)
    router.refresh()
  }

  const statusColor = (s: BoardPeriodSummary['status']) =>
    s === 'sponsored' ? 'bg-[#1A3D2B] text-white' : s === 'partial' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-white text-gray-700'

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1A3D2B]">Jumaat Board</h1>
        <p className="text-sm text-gray-500 mt-1">Configure Friday sponsorship slots and verify donor payments.</p>
      </div>

      {/* Pending verifications */}
      {pendingSlots.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <h2 className="font-bold text-amber-800 mb-3">Pending Verification ({pendingSlots.length})</h2>
          <div className="space-y-3">
            {pendingSlots.map(slot => (
              <div key={slot.id} className="bg-white rounded-xl border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-800">{slot.donor_name ?? 'Unknown'} · {sgd(slot.amount)}</p>
                  <p className="text-xs text-gray-500">{slot.donor_email} · {slot.period} · {slot.activity ? BOARD_ACTIVITY_LABELS[slot.activity] : ''}</p>
                  <p className="text-xs font-mono text-gray-400 mt-0.5">{slot.order_reference}</p>
                </div>
                <button
                  onClick={() => handleVerify(slot.id)}
                  disabled={verifyingSlot === slot.id}
                  className="px-4 py-2 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-40"
                >
                  {verifyingSlot === slot.id ? 'Verifying…' : 'Verify & Approve'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Config */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h2 className="font-bold text-[#1A3D2B]">Board Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Board label</label>
            <input
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="e.g. Jumaat Board 2027"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Default target per Friday (S$)</label>
            <input
              type="number"
              min="10"
              value={defaultTargetStr}
              onChange={e => setDefaultTargetStr(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20"
            />
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-40"
        >
          {saved ? 'Saved ✓' : saving ? 'Saving…' : 'Save Settings'}
        </button>
      </div>

      {/* Create slots */}
      <div id="create-slots" className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-bold text-[#1A3D2B] mb-4">Create Donation Slots</h2>
        <form onSubmit={handleCreateSlots} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Friday</label>
              <select
                value={slotDate}
                onChange={e => setSlotDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20"
              >
                {upcomingFridays.map(d => (
                  <option key={d} value={d}>{formatFridayDate(d)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Activity type</label>
              <select
                value={slotActivity}
                onChange={e => setSlotActivity(e.target.value as BoardActivity)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20"
              >
                {ACTIVITIES.map(a => (
                  <option key={a} value={a}>{BOARD_ACTIVITY_LABELS[a]}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Denominations */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-2">Denominations</label>
            <div className="space-y-2">
              {slotDenominations.map((d, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <span className="text-sm text-gray-400 w-6">S$</span>
                  <input
                    type="number"
                    min="1"
                    value={d.amount}
                    onChange={e => setSlotDenominations(prev => prev.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))}
                    placeholder="80"
                    className="w-28 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20"
                  />
                  <span className="text-sm text-gray-400">×</span>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={d.qty}
                    onChange={e => setSlotDenominations(prev => prev.map((x, j) => j === i ? { ...x, qty: e.target.value } : x))}
                    placeholder="10"
                    className="w-20 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20"
                  />
                  <span className="text-xs text-gray-400">slots</span>
                  {slotDenominations.length > 1 && (
                    <button type="button" onClick={() => setSlotDenominations(prev => prev.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600 text-sm">✕</button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSlotDenominations(prev => [...prev, { amount: '50', qty: '5' }])}
              className="mt-2 text-xs text-[#1A3D2B] font-semibold hover:underline"
            >
              + Add denomination
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={creatingSlots || !slotDate}
              className="px-5 py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-40"
            >
              {creatingSlots ? 'Creating…' : 'Create Slots'}
            </button>
            {slotsCreated > 0 && <p className="text-sm text-emerald-700 font-semibold">{slotsCreated} slots created ✓</p>}
          </div>
        </form>
      </div>

      {/* Friday overview grid */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-bold text-[#1A3D2B] mb-4">Upcoming Fridays</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="pb-2 font-semibold">Date</th>
                <th className="pb-2 font-semibold">Status</th>
                <th className="pb-2 font-semibold">Raised / Target</th>
                <th className="pb-2 font-semibold">Slots</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {summaries.filter(s => upcomingFridays.includes(s.period)).map(s => {
                const slots = slotsByPeriod[s.period] ?? []
                return (
                  <tr key={s.period} className="hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-800">{formatFridayDate(s.period)}</td>
                    <td className="py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${statusColor(s.status)}`}>
                        {s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                      </span>
                    </td>
                    <td className="py-3 text-gray-600">{sgd(s.raised)} / {sgd(s.target)}</td>
                    <td className="py-3 text-gray-500">
                      {s.available_slots} available · {s.total_slots - s.available_slots} taken
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
