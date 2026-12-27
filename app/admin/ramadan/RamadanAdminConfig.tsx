'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { RamadanConfig, RamadanNightData, RamadanSlot, AuditEvent } from '@/types'

const DENOM_KEY = 'ramadan_admin_denominations'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

function computeGap(night: RamadanNightData, slots: RamadanSlot[]): number {
  if (!slots.length) return 0
  const slotTotal = slots.reduce((s, sl) => s + sl.amount, 0)
  return Math.max(0, night.target - slotTotal)
}

export default function RamadanAdminConfig({
  config: initialConfig,
  nights,
  pendingSlots = [],
  slotsByNight = {},
}: {
  config: RamadanConfig
  nights: RamadanNightData[]
  pendingSlots?: RamadanSlot[]
  slotsByNight?: Record<number, RamadanSlot[]>
}) {
  const router = useRouter()
  const [config, setConfig] = useState(initialConfig)
  const [defaultTargetStr, setDefaultTargetStr] = useState(String(initialConfig.default_target / 100))
  const [hijriMonth, setHijriMonth] = useState(initialConfig.hijri_month ?? '')
  const [firstDay, setFirstDay] = useState(initialConfig.first_day_of_ramadan ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [confirmingNight, setConfirmingNight] = useState<string | null>(null)
  const [slotNight, setSlotNight] = useState('1')
  const [slotNightTo, setSlotNightTo] = useState('1')
  const [slotDenominations, setSlotDenominations] = useState<{ amount: string; qty: string }[]>(() => {
    try {
      const saved = sessionStorage.getItem(DENOM_KEY)
      if (saved) return JSON.parse(saved)
    } catch { /* ignore */ }
    return [{ amount: '400', qty: '25' }]
  })
  useEffect(() => {
    try { sessionStorage.setItem(DENOM_KEY, JSON.stringify(slotDenominations)) } catch { /* ignore */ }
  }, [slotDenominations])
  const [slotApplyAll, setSlotApplyAll] = useState(false)
  const [slotMealType, setSlotMealType] = useState<'IFTAR' | 'SAHUR' | 'GENERAL'>('IFTAR')
  const [slotDate, setSlotDate] = useState('')
  const [creatingSlots, setCreatingSlots] = useState(false)
  const [slotsCreated, setSlotsCreated] = useState(0)
  const [slotsSkipped, setSlotsSkipped] = useState<number[]>([])
  const [verifyingSlot, setVerifyingSlot] = useState<string | null>(null)
  const [expenseNight, setExpenseNight] = useState('1')
  const [expenseLabel, setExpenseLabel] = useState('')
  const [expenseAmount, setExpenseAmount] = useState('')
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([])
  const [auditLoaded, setAuditLoaded] = useState(false)
  const [overrideNight, setOverrideNight] = useState('27')
  const [overrideAmountStr, setOverrideAmountStr] = useState('')

  async function loadAudit() {
    if (auditLoaded) return
    const res = await fetch('/api/admin/ramadan/audit')
    if (res.ok) setAuditEvents(await res.json())
    setAuditLoaded(true)
  }

  function handleAddExpense(e: React.FormEvent) {
    e.preventDefault()
    const night = parseInt(expenseNight)
    const amount = Math.round(parseFloat(expenseAmount) * 100)
    if (!expenseLabel.trim() || !amount) return
    setConfig(c => ({
      ...c,
      night_expenses: {
        ...c.night_expenses,
        [night]: [...(c.night_expenses?.[night] ?? []), { label: expenseLabel.trim(), amount_cents: amount }],
      },
    }))
    setExpenseLabel('')
    setExpenseAmount('')
  }

  function handleRemoveExpense(night: number, idx: number) {
    setConfig(c => ({
      ...c,
      night_expenses: {
        ...c.night_expenses,
        [night]: (c.night_expenses?.[night] ?? []).filter((_, i) => i !== idx),
      },
    }))
  }

  function handleSetOverride(e: React.FormEvent) {
    e.preventDefault()
    const night = parseInt(overrideNight)
    const amount = Math.round(parseFloat(overrideAmountStr) * 100)
    if (!night || !amount) return
    setConfig(c => ({ ...c, night_targets: { ...c.night_targets, [night]: amount } }))
    setOverrideAmountStr('')
  }

  function handleRemoveOverride(night: number) {
    setConfig(c => {
      const { [night]: _, ...rest } = c.night_targets ?? {}
      return { ...c, night_targets: rest as Record<number, number> }
    })
  }

  async function handleSave() {
    setSaving(true)
    setSaved(false)
    const updated: RamadanConfig = {
      ...config,
      default_target: Math.round(parseFloat(defaultTargetStr || '100') * 100),
      hijri_month: hijriMonth.trim() || undefined,
      first_day_of_ramadan: firstDay.trim() || undefined,
    }
    await fetch('/api/admin/ramadan/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    })
    setConfig(updated)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    router.refresh()
  }

  async function handleConfirmSponsor(nightNum: number, sponsorId: string, orderRef: string) {
    setConfirmingNight(sponsorId)
    await fetch('/api/ramadan/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: orderRef }),
    })
    setConfirmingNight(null)
    router.refresh()
  }

  async function handleCreateSlots(e: React.FormEvent) {
    e.preventDefault()
    setCreatingSlots(true)
    setSlotsCreated(0)
    setSlotsSkipped([])
    const nightList = slotApplyAll
      ? Array.from({ length: 30 }, (_, i) => i + 1)
      : Array.from(
          { length: Math.max(1, parseInt(slotNightTo) - parseInt(slotNight) + 1) },
          (_, i) => parseInt(slotNight) + i
        )
    let total = 0
    const failed: number[] = []
    for (const n of nightList) {
      let civilDate = slotDate
      if (slotApplyAll && firstDay) {
        const d = new Date(firstDay + 'T00:00:00')
        d.setDate(d.getDate() + (n - 1))
        civilDate = d.toISOString().slice(0, 10)
      }
      if (!civilDate) { failed.push(n); continue }
      let nightOk = true
      for (const denom of slotDenominations) {
        const amount_cents = Math.round(parseFloat(denom.amount || '0') * 100)
        const qty = parseInt(denom.qty || '0')
        if (!amount_cents || !qty) continue
        // retry up to 2 times on failure
        let res: Response | null = null
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            res = await fetch(`/api/admin/ramadan/nights/${n}/slots`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ amount_cents, quantity: qty, meal_type: slotMealType, meal_civil_date: civilDate }),
            })
            if (res.ok) break
          } catch { /* network error — retry */ }
          if (attempt < 2) await new Promise(r => setTimeout(r, 600))
        }
        if (res?.ok) { const data = await res.json(); total += data.created ?? 0 }
        else nightOk = false
      }
      if (!nightOk) failed.push(n)
    }
    setSlotsCreated(total)
    setSlotsSkipped(failed)
    router.refresh()
    setCreatingSlots(false)
  }

  function fillGap(nightNum: number, gapCents: number) {
    setSlotApplyAll(false)
    setSlotNight(String(nightNum))
    setSlotNightTo(String(nightNum))
    setSlotDenominations([{ amount: String(gapCents / 100), qty: '1' }])
    document.getElementById('create-cash-slots')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function handleVerifySlot(slotId: string) {
    setVerifyingSlot(slotId)
    await fetch(`/api/admin/ramadan/slots/${slotId}/verify`, { method: 'POST' })
    setVerifyingSlot(null)
    router.refresh()
  }

  const pendingNights = nights.filter(n => n.sponsors.some(s => s.status === 'pending'))

  // Funding gap: nights where slot total < nightly target
  const gapNights = nights.filter(n => {
    const slots = slotsByNight[n.night] ?? []
    return slots.length > 0 && computeGap(n, slots) > 0
  })

  // Denomination totals for the slot creation form
  const denomTotal = slotDenominations.reduce((sum, d) => {
    const a = Math.round(parseFloat(d.amount || '0') * 100)
    const q = parseInt(d.qty || '0') || 0
    return sum + (isNaN(a) ? 0 : a * q)
  }, 0)
  const totalSlotsPerNight = slotDenominations.reduce((sum, d) => sum + (parseInt(d.qty || '0') || 0), 0)

  return (
    <div className="space-y-6">
      {/* Requires Attention */}
      {(pendingSlots.length > 0 || gapNights.length > 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <h2 className="font-bold text-amber-800 text-sm mb-3">Requires Attention</h2>
          <div className="space-y-2">
            {pendingSlots.length > 0 && (
              <div className="flex items-center justify-between bg-white rounded-xl px-4 py-3">
                <span className="text-sm text-gray-700">Payments awaiting verification</span>
                <span className="text-xl font-bold text-amber-600">{pendingSlots.length}</span>
              </div>
            )}
            {gapNights.length > 0 && (
              <div className="flex items-center justify-between bg-white rounded-xl px-4 py-3">
                <span className="text-sm text-gray-700">Nights below fundraising target</span>
                <span className="text-xl font-bold text-red-600">{gapNights.length}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Config card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-bold text-[#1A3D2B] mb-4">Board Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Active toggle */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
            <div>
              <p className="text-sm font-semibold text-gray-800">Board active</p>
              <p className="text-xs text-gray-400">Show board to public</p>
            </div>
            <button
              onClick={() => setConfig(c => ({ ...c, active: !c.active }))}
              className={`w-11 h-6 rounded-full transition-colors ${config.active ? 'bg-[#1A3D2B]' : 'bg-gray-300'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full m-0.5 transition-transform shadow ${config.active ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* Default target */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Default nightly target (S$)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">S$</span>
              <input
                type="number"
                min="1"
                value={defaultTargetStr}
                onChange={e => setDefaultTargetStr(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20"
              />
            </div>
          </div>

          {/* First day of Ramadan */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">First day of Ramadan <span className="font-normal text-gray-400">(civil date)</span></label>
            <input
              type="date"
              value={firstDay}
              onChange={e => setFirstDay(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20"
            />
            <p className="text-xs text-gray-400 mt-1">Used to auto-compute dates when applying slots to all 30 nights.</p>
          </div>

          {/* 30-day total */}
          <div className="flex items-center gap-6 p-3 bg-gray-50 rounded-xl">
            <div>
              <p className="text-xs text-gray-400">Daily target</p>
              <p className="text-lg font-bold text-[#1A3D2B]">{sgd(Math.round(parseFloat(defaultTargetStr || '0') * 100))}</p>
            </div>
            <div className="text-gray-300 text-xl">×30</div>
            <div>
              <p className="text-xs text-gray-400">30-day target</p>
              <p className="text-lg font-bold text-[#1A3D2B]">{sgd(Math.round(parseFloat(defaultTargetStr || '0') * 100) * 30)}</p>
            </div>
          </div>

          {/* Hijri month label */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-500 mb-1">Hijri month label <span className="font-normal text-gray-400">(optional)</span></label>
            <input
              type="text"
              value={hijriMonth}
              onChange={e => setHijriMonth(e.target.value)}
              placeholder="Ramadan 1446"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving…' : 'Save settings'}
          </button>
          {saved && <span className="text-sm text-emerald-600 font-semibold">Saved!</span>}
        </div>
      </div>

      {/* Night target overrides */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-bold text-[#1A3D2B] mb-1">Night Target Overrides</h2>
        <p className="text-xs text-gray-400 mb-4">Override the default nightly target for specific nights (e.g. Night 27, Laylatul Qadr). Saved with board settings.</p>

        {Object.keys(config.night_targets ?? {}).length > 0 && (
          <div className="space-y-1 mb-3">
            {Object.entries(config.night_targets ?? {})
              .sort(([a], [b]) => parseInt(a) - parseInt(b))
              .map(([night, amount]) => (
                <div key={night} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-1.5">
                  <span className="text-sm text-gray-700">Night {night}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-gray-700">{sgd(amount)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveOverride(parseInt(night))}
                      className="text-xs text-red-400 hover:text-red-600"
                    >Remove</button>
                  </div>
                </div>
              ))}
          </div>
        )}

        <form onSubmit={handleSetOverride} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Night (1–30)</label>
            <select value={overrideNight} onChange={e => setOverrideNight(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 bg-white">
              {Array.from({ length: 30 }, (_, i) => i + 1).map(n => <option key={n} value={n}>Night {n}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Target (S$)</label>
            <input type="number" min="1" placeholder={String(config.default_target / 100)} value={overrideAmountStr} onChange={e => setOverrideAmountStr(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" required />
          </div>
          <div className="col-span-2 sm:col-span-2 flex items-end gap-3">
            <button type="submit"
              className="px-4 py-2 bg-gray-800 text-white text-sm font-semibold rounded-xl hover:bg-gray-700 transition-colors">
              Set override
            </button>
            <span className="text-xs text-gray-400">Click &quot;Save settings&quot; above to persist.</span>
          </div>
        </form>
      </div>

      {/* Pending confirmations */}
      {pendingNights.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <h2 className="font-bold text-amber-800 mb-3 text-sm">
            Pending Payment Verification ({pendingNights.reduce((s, n) => s + n.sponsors.filter(sp => sp.status === 'pending').length, 0)})
          </h2>
          <div className="space-y-3">
            {pendingNights.map(n =>
              n.sponsors.filter(s => s.status === 'pending').map(s => (
                <div key={s.id} className="bg-white rounded-xl p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">Night {n.night} — {s.anonymous ? 'Anonymous' : s.donor_name}</p>
                    <p className="text-xs text-gray-500">{s.donor_email} · {sgd(s.amount)}</p>
                    {s.order_reference && (
                      <p className="text-xs font-mono text-gray-400">{s.order_reference}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleConfirmSponsor(n.night, s.id, s.order_reference!)}
                    disabled={confirmingNight === s.id || !s.order_reference}
                    className="px-3 py-1.5 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {confirmingNight === s.id ? 'Confirming…' : 'Confirm'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Funding gap alert */}
      {gapNights.length > 0 && (
        <div className="bg-red-50 border-2 border-red-400 rounded-2xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-red-600 text-sm font-bold">!</span>
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-red-800 text-sm mb-1">Funding Gap — Review Required</h2>
              <p className="text-xs text-red-600 mb-3">
                {gapNights.length} night{gapNights.length > 1 ? 's have' : ' has'} slots that do not cover the nightly target. Create additional slots or adjust the target.
              </p>
              <div className="space-y-2">
                {gapNights.map(n => {
                  const slots = slotsByNight[n.night] ?? []
                  const slotTotal = slots.reduce((s, sl) => s + sl.amount, 0)
                  const gap = n.target - slotTotal
                  return (
                    <div key={n.night} className="bg-white rounded-xl px-3 py-2 flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-gray-800">Night {n.night}</p>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span>Target: <strong>{sgd(n.target)}</strong></span>
                        <span>Slots: <strong>{sgd(slotTotal)}</strong></span>
                        <span className="font-bold text-red-600">Gap: {sgd(gap)}</span>
                        <button
                          type="button"
                          onClick={() => fillGap(n.night, gap)}
                          className="ml-1 px-2.5 py-1 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap"
                        >
                          Fill Gap ↓
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Cash Slots */}
      <div id="create-cash-slots" className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-bold text-[#1A3D2B] mb-1">Create Cash Slots</h2>
        <p className="text-xs text-gray-400 mb-4">Batch-create fixed-amount slots with multiple denominations per night.</p>
        <form onSubmit={handleCreateSlots} className="space-y-4">
          {/* Apply to */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-2">Apply to</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setSlotApplyAll(true)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${slotApplyAll ? 'bg-[#1A3D2B] text-white border-[#1A3D2B]' : 'border-gray-200 text-gray-600 hover:border-[#1A3D2B]'}`}>
                All 30 nights
              </button>
              <button type="button" onClick={() => setSlotApplyAll(false)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${!slotApplyAll ? 'bg-[#1A3D2B] text-white border-[#1A3D2B]' : 'border-gray-200 text-gray-600 hover:border-[#1A3D2B]'}`}>
                Night range
              </button>
            </div>
            {slotApplyAll && !firstDay && (
              <p className="text-xs text-amber-600 mt-1.5">Set &quot;First day of Ramadan&quot; in Board Settings above to auto-compute dates for all 30 nights.</p>
            )}
          </div>

          {/* Night range selector */}
          {!slotApplyAll && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Night from</label>
                <select value={slotNight} onChange={e => { setSlotNight(e.target.value); if (parseInt(e.target.value) > parseInt(slotNightTo)) setSlotNightTo(e.target.value) }}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 bg-white">
                  {Array.from({ length: 30 }, (_, i) => i + 1).map(n => <option key={n} value={n}>Night {n}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Night to</label>
                <select value={slotNightTo} onChange={e => setSlotNightTo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 bg-white">
                  {Array.from({ length: 30 }, (_, i) => i + 1).filter(n => n >= parseInt(slotNight)).map(n => <option key={n} value={n}>Night {n}</option>)}
                </select>
              </div>
            </div>
          )}

          {/* Meal type + civil date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">Meal type</label>
              <select value={slotMealType} onChange={e => setSlotMealType(e.target.value as 'IFTAR' | 'SAHUR' | 'GENERAL')}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20">
                <option value="IFTAR">Iftar (4 PM cutoff)</option>
                <option value="SAHUR">Sahur (D-3 cutoff)</option>
                <option value="GENERAL">General</option>
              </select>
            </div>
            {!slotApplyAll ? (
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Civil date (YYYY-MM-DD)</label>
                <input type="date" value={slotDate} onChange={e => setSlotDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" required />
              </div>
            ) : firstDay ? (
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Night 1 date</label>
                <p className="px-3 py-2 text-sm text-gray-600 bg-gray-50 rounded-xl">{firstDay} (auto)</p>
              </div>
            ) : null}
          </div>

          {/* Denomination rows */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-2">Denominations</label>
            <div className="space-y-2">
              <div className="grid grid-cols-[1fr_1fr_80px_24px] gap-2 px-1">
                <span className="text-xs text-gray-400">Amount (S$)</span>
                <span className="text-xs text-gray-400">Quantity</span>
                <span className="text-xs text-gray-400">Subtotal</span>
                <span />
              </div>
              {slotDenominations.map((d, i) => {
                const a = Math.round(parseFloat(d.amount || '0') * 100)
                const q = parseInt(d.qty || '0') || 0
                const sub = isNaN(a) ? 0 : a * q
                return (
                  <div key={i} className="grid grid-cols-[1fr_1fr_80px_24px] gap-2 items-center">
                    <input type="number" min="1" value={d.amount}
                      onChange={e => setSlotDenominations(prev => prev.map((r, j) => j === i ? { ...r, amount: e.target.value } : r))}
                      className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" />
                    <input type="number" min="1" max="100" value={d.qty}
                      onChange={e => setSlotDenominations(prev => prev.map((r, j) => j === i ? { ...r, qty: e.target.value } : r))}
                      className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" />
                    <span className="text-sm text-gray-600 whitespace-nowrap">{sgd(sub)}</span>
                    <button type="button" onClick={() => setSlotDenominations(prev => prev.filter((_, j) => j !== i))}
                      className="text-red-400 hover:text-red-600 text-sm font-bold leading-none">✕</button>
                  </div>
                )
              })}
              <button type="button"
                onClick={() => setSlotDenominations(prev => [...prev, { amount: '', qty: '' }])}
                className="w-full py-2 border border-dashed border-gray-300 rounded-xl text-sm text-gray-400 hover:border-[#1A3D2B] hover:text-[#1A3D2B] transition-colors">
                + Add denomination
              </button>
            </div>

            {/* Summary */}
            {denomTotal > 0 && (
              <div className="mt-3 p-3 bg-gray-50 rounded-xl space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Daily slot value</span>
                  <span className="font-semibold">{sgd(denomTotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Slots per night</span>
                  <span className="font-semibold">{totalSlotsPerNight}</span>
                </div>
                {slotApplyAll && (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Total slots (30 nights)</span>
                      <span className="font-semibold">{totalSlotsPerNight * 30}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Total fundraising value</span>
                      <span className="font-semibold">{sgd(denomTotal * 30)}</span>
                    </div>
                  </>
                )}
                <div className="pt-1 border-t border-gray-200">
                  {denomTotal === config.default_target ? (
                    <span className="text-xs text-emerald-600 font-semibold">✓ Matches daily target ({sgd(config.default_target)})</span>
                  ) : (
                    <span className="text-xs text-amber-600 font-semibold">
                      ⚠ {sgd(Math.abs(denomTotal - config.default_target))} {denomTotal > config.default_target ? 'over' : 'under'} daily target ({sgd(config.default_target)})
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <button type="submit" disabled={creatingSlots || (slotApplyAll && !firstDay)}
            className="w-full py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-50 transition-colors">
            {creatingSlots ? 'Creating…' : slotApplyAll ? 'Create Slots for All 30 Nights' : 'Create Slots'}
          </button>
        </form>
        {(slotsCreated > 0 || slotsSkipped.length > 0) && (
          <div className="mt-3 space-y-1">
            {slotsCreated > 0 && <p className="text-sm text-emerald-600 font-semibold">{slotsCreated} slot(s) created.</p>}
            {slotsSkipped.length > 0 && (
              <p className="text-sm text-red-600 font-semibold">
                Nights skipped (no date or API error): {slotsSkipped.join(', ')}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Pending slot verifications */}
      {pendingSlots.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <h2 className="font-bold text-amber-800 mb-3 text-sm">
            Pending Slot Verifications ({pendingSlots.length})
          </h2>
          <div className="space-y-3">
            {pendingSlots.map(slot => (
              <div key={slot.id} className="bg-white rounded-xl p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    Night {slot.night} · {slot.meal_type} · {sgd(slot.amount)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {slot.donor_anonymous ? 'Anonymous' : slot.donor_name} · {slot.donor_email}
                  </p>
                  {slot.order_reference && (
                    <p className="text-xs font-mono text-gray-400">{slot.order_reference}</p>
                  )}
                </div>
                <button
                  onClick={() => handleVerifySlot(slot.id)}
                  disabled={verifyingSlot === slot.id}
                  className="px-3 py-1.5 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {verifyingSlot === slot.id ? 'Verifying…' : 'Mark Sponsored'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Planned expenses editor */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-bold text-[#1A3D2B] mb-1">Planned Expenses</h2>
        <p className="text-xs text-gray-400 mb-4">Non-binding per-night budget line items. Saved with board settings.</p>

        {/* Existing line items */}
        {Object.entries(config.night_expenses ?? {}).filter(([, lines]) => lines.length > 0).map(([night, lines]) => (
          <div key={night} className="mb-3">
            <p className="text-xs font-semibold text-gray-500 mb-1">Night {night}</p>
            <div className="space-y-1">
              {lines.map((line, i) => (
                <div key={i} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-1.5">
                  <span className="text-sm text-gray-700">{line.label}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-gray-700">{sgd(line.amount_cents)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveExpense(parseInt(night), i)}
                      className="text-xs text-red-400 hover:text-red-600"
                    >Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        <form onSubmit={handleAddExpense} className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Night</label>
            <select value={expenseNight} onChange={e => setExpenseNight(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 bg-white">
              {Array.from({ length: 30 }, (_, i) => i + 1).map(n => <option key={n} value={n}>Night {n}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-500 mb-1">Label</label>
            <input type="text" placeholder="e.g. Food & beverage" value={expenseLabel} onChange={e => setExpenseLabel(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Amount (S$)</label>
            <input type="number" min="0.01" step="0.01" placeholder="150" value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20" required />
          </div>
          <div className="col-span-2 sm:col-span-4 flex gap-3 items-center">
            <button type="submit"
              className="px-4 py-2 bg-gray-800 text-white text-sm font-semibold rounded-xl hover:bg-gray-700 transition-colors">
              Add line item
            </button>
            <span className="text-xs text-gray-400">Click &quot;Save settings&quot; above to persist changes.</span>
          </div>
          <div className="col-span-2 sm:col-span-4 flex gap-3 items-center flex-wrap pt-3 border-t border-gray-100">
            <button type="button"
              onClick={() => {
                const srcNight = parseInt(expenseNight)
                const lines = config.night_expenses?.[srcNight] ?? []
                if (!lines.length) return
                setConfig(c => ({
                  ...c,
                  night_expenses: Object.fromEntries(
                    Array.from({ length: 30 }, (_, i) => [i + 1, lines])
                  ),
                }))
              }}
              className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-200 transition-colors">
              Apply Night {expenseNight} expenses → All 30 nights
            </button>
            <span className="text-xs text-gray-400">Then click &quot;Save settings&quot; to persist.</span>
          </div>
        </form>
      </div>

      {/* Audit log */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-[#1A3D2B]">Audit Log</h2>
          {!auditLoaded && (
            <button onClick={loadAudit}
              className="text-xs font-semibold text-[#1A3D2B] hover:underline">
              Load events
            </button>
          )}
        </div>
        {!auditLoaded && (
          <p className="text-xs text-gray-400">Click &quot;Load events&quot; to fetch the audit trail.</p>
        )}
        {auditLoaded && auditEvents.length === 0 && (
          <p className="text-xs text-gray-400">No events recorded yet.</p>
        )}
        {auditEvents.length > 0 && (
          <div className="space-y-1 max-h-96 overflow-y-auto">
            {auditEvents.slice(0, 50).map(ev => (
              <div key={ev.id} className="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-semibold text-[#1A3D2B] bg-emerald-50 px-1.5 py-0.5 rounded">{ev.action}</span>
                    <span className="text-xs text-gray-500 truncate">{ev.entity_type} / {ev.entity_id}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-400">{new Date(ev.timestamp).toLocaleString('en-SG', { timeZone: 'Asia/Singapore' })}</span>
                    <span className="text-xs text-gray-300">·</span>
                    <span className="text-xs text-gray-400">{ev.actor}</span>
                    {ev.note && <span className="text-xs text-gray-400 italic truncate">{ev.note}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Nights overview table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-[#1A3D2B] text-sm">All 30 Nights</h2>
          <a
            href="/api/admin/ramadan/export"
            download
            className="text-xs font-semibold text-[#1A3D2B] hover:underline"
          >
            Export CSV ↓
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-400 border-b border-gray-50">
                <th className="text-left px-5 py-3 font-semibold">Night</th>
                <th className="text-left px-5 py-3 font-semibold">Status</th>
                <th className="text-right px-5 py-3 font-semibold">Slots</th>
                <th className="text-right px-5 py-3 font-semibold">Gap</th>
                <th className="text-right px-5 py-3 font-semibold">Raised</th>
                <th className="text-right px-5 py-3 font-semibold">Target</th>
              </tr>
            </thead>
            <tbody>
              {nights.map(n => {
                const slots = slotsByNight[n.night] ?? []
                const sponsored = slots.filter(s => s.status === 'SPONSORED').length
                const gap = computeGap(n, slots)
                return (
                  <tr key={n.night} className={`border-b border-gray-50 hover:bg-gray-50 ${gap > 0 ? 'bg-red-50/40' : ''}`}>
                    <td className="px-5 py-2.5 font-semibold text-[#1A3D2B]">Night {n.night}</td>
                    <td className="px-5 py-2.5">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        n.status === 'sponsored' ? 'bg-emerald-100 text-emerald-700' :
                        n.status === 'partial' ? 'bg-amber-100 text-amber-700' :
                        'bg-gray-100 text-gray-500'
                      }`}>
                        {n.status === 'sponsored' ? 'Sponsored' : n.status === 'partial' ? 'Partial' : 'Available'}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-right text-gray-700">
                      {slots.length > 0 ? `${sponsored}/${slots.length}` : '—'}
                    </td>
                    <td className={`px-5 py-2.5 text-right font-semibold ${gap > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {slots.length > 0 ? (gap > 0 ? `-${sgd(gap)}` : '✓') : '—'}
                    </td>
                    <td className="px-5 py-2.5 text-right font-semibold text-gray-700">{sgd(n.raised)}</td>
                    <td className="px-5 py-2.5 text-right text-gray-400">{sgd(n.target)}</td>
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
