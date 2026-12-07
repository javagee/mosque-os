'use client'

import { useState, useRef } from 'react'
import type { Campaign, CampaignPackage, ProgressUnit } from '@/types'
import type { CampaignInsertData } from '@/lib/db/types'
import AdminSidebarLayout from '@/components/admin/AdminSidebarLayout'

async function uploadImage(file: File): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Upload failed')
  return data.url as string
}

const PROGRESS_UNITS: { value: ProgressUnit; label: string }[] = [
  { value: 'amount', label: 'Amount (S$)' },
  { value: 'coupons', label: 'Coupons' },
  { value: 'boxes', label: 'Boxes' },
  { value: 'meals', label: 'Meals' },
  { value: 'packs', label: 'Packs' },
  { value: 'items', label: 'Items' },
]

// SYS-003: target increase with audit trail
function TargetAdjuster({
  form,
  set,
  editingCampaign,
}: {
  form: CampaignInsertData
  set: (key: keyof CampaignInsertData, value: unknown) => void
  editingCampaign: Campaign
}) {
  const [open, setOpen] = useState(false)
  const [newTarget, setNewTarget] = useState('')
  const [reason, setReason] = useState('')

  // Floor = already-raised amount in cents (cannot decrease below this)
  const alreadyRaisedCents = form.campaign_type === 'tiered'
    ? (editingCampaign.packages ?? []).reduce((s, p) => s + (p.slots_sponsored ?? 0) * p.amount, 0)
    : editingCampaign.coupons_sold * editingCampaign.coupon_price

  const newCents = Math.round(parseFloat(newTarget || '0') * 100)
  const tooLow = newCents > 0 && newCents < alreadyRaisedCents

  // For coupon campaigns, target is expressed as number of vouchers
  const newCapacity = form.campaign_type !== 'tiered'
    ? Math.round(newCents / (form.coupon_price || 100))
    : null

  // Current capacity in cents for display
  const currentCents = form.campaign_type === 'tiered'
    ? (form.campaign_target ?? 0)
    : (form.total_coupons ?? 0) * (form.coupon_price ?? 0)

  function apply() {
    if (!newCents || tooLow || !reason.trim()) return
    const history = [...(form.target_history ?? []), {
      target: newCents,
      changed_at: new Date().toISOString(),
      reason: reason.trim(),
    }]
    if (form.campaign_type === 'tiered') {
      set('campaign_target', newCents)
    } else {
      set('total_coupons', newCapacity!)
    }
    set('target_history', history)
    setOpen(false); setNewTarget(''); setReason('')
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-[#1A3D2B] hover:underline font-semibold"
      >
        + Adjust target
      </button>
    )
  }

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
      <p className="text-xs font-semibold text-amber-800">Adjust campaign target</p>

      <div className="text-xs text-amber-700 space-y-0.5">
        <p>Current target: <strong>S${(currentCents / 100).toFixed(0)}</strong></p>
        <p>Already raised: <strong>S${(alreadyRaisedCents / 100).toFixed(0)}</strong> — cannot set target below this</p>
      </div>

      <div>
        <label className="text-xs text-gray-500 mb-1 block">
          {form.campaign_type === 'tiered' ? 'New total target (S$)' : 'New total target (S$)'}
        </label>
        <input
          type="number"
          min={(alreadyRaisedCents / 100).toFixed(0)}
          step="1"
          value={newTarget}
          onChange={e => setNewTarget(e.target.value)}
          placeholder={form.campaign_type === 'tiered' ? '50000' : '5000'}
          className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none ${tooLow ? 'border-red-400 bg-red-50' : 'border-amber-200'}`}
        />
        {tooLow && (
          <p className="text-xs text-red-600 mt-1 font-semibold">
            Cannot decrease below already-raised amount (S${(alreadyRaisedCents / 100).toFixed(0)})
          </p>
        )}
        {newCapacity !== null && newCents > 0 && !tooLow && (
          <p className="text-xs text-amber-700 mt-1">= {newCapacity} vouchers at S${(form.coupon_price / 100).toFixed(2)} each</p>
        )}
      </div>

      <div>
        <label className="text-xs text-gray-500 mb-1 block">Reason *</label>
        <input
          type="text"
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="e.g. Increased demand, extended campaign"
          className="w-full px-3 py-2 text-sm border border-amber-200 rounded-lg focus:outline-none"
        />
      </div>

      {form.target_history && form.target_history.length > 0 && (
        <div className="text-xs text-amber-700 space-y-0.5">
          <p className="font-semibold">History:</p>
          {form.target_history.slice(-3).map((h, i) => (
            <p key={i}>{new Date(h.changed_at).toLocaleDateString('en-SG')} — {h.reason}</p>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={apply}
          disabled={!newTarget || !reason.trim() || tooLow}
          className="px-3 py-1.5 bg-amber-600 text-white text-xs rounded-lg hover:bg-amber-700 disabled:opacity-40 transition-colors"
        >
          Apply
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-3 py-1.5 text-xs text-gray-500 border border-gray-200 rounded-lg">Cancel</button>
      </div>
    </div>
  )
}

// SYS-001/002/007: package editor with slot counts and deletion protection
function PackageEditor({
  packages,
  onChange,
  editingCampaignId,
}: {
  packages: CampaignPackage[]
  onChange: (pkgs: CampaignPackage[]) => void
  editingCampaignId: string | undefined
}) {
  const [newLabel, setNewLabel] = useState('')
  const [newAmount, setNewAmount] = useState('')
  const [newSlotCount, setNewSlotCount] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  function addPackage() {
    const label = newLabel.trim()
    const amount = Math.round(parseFloat(newAmount || '0') * 100)
    if (!label || amount <= 0) return
    const slotCount = newSlotCount ? parseInt(newSlotCount, 10) : undefined
    onChange([...packages, { label, amount, slot_count: slotCount, slots_sponsored: 0 }])
    setNewLabel(''); setNewAmount(''); setNewSlotCount('')
  }

  async function removePackage(label: string) {
    setDeleting(label); setDeleteError(null)
    // SYS-002: check if any verified orders use this package
    if (editingCampaignId) {
      try {
        const res = await fetch(`/api/admin/campaigns/${editingCampaignId}/packages/check?label=${encodeURIComponent(label)}`)
        const data = await res.json()
        if (data.count > 0) {
          setDeleteError(`Cannot remove "${label}" — ${data.count} verified order${data.count > 1 ? 's' : ''} exist for this package.`)
          setDeleting(null)
          return
        }
      } catch { /* non-fatal, allow deletion */ }
    }
    onChange(packages.filter(p => p.label !== label))
    setDeleting(null)
  }

  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 mb-2">Packages</label>
      {deleteError && <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-2">{deleteError}</p>}
      <div className="space-y-2 mb-3">
        {packages.map(pkg => (
          <div key={pkg.label} className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2.5">
            <span className="flex-1 text-sm font-semibold text-gray-800">{pkg.label}</span>
            <span className="text-sm text-[#1A3D2B] font-bold">S${(pkg.amount / 100).toFixed(0)}</span>
            {pkg.slot_count != null && (
              <span className="text-xs text-gray-400">{pkg.slots_sponsored ?? 0}/{pkg.slot_count} slots</span>
            )}
            <button
              type="button"
              onClick={() => removePackage(pkg.label)}
              disabled={deleting === pkg.label}
              className="text-red-400 hover:text-red-600 text-xs font-bold px-2 py-1 rounded disabled:opacity-40"
            >
              {deleting === pkg.label ? '…' : '×'}
            </button>
          </div>
        ))}
        {packages.length === 0 && <p className="text-xs text-gray-400">No packages yet.</p>}
      </div>
      <div className="flex gap-2 flex-wrap">
        <input
          type="text"
          value={newLabel}
          onChange={e => setNewLabel(e.target.value)}
          placeholder="Label (e.g. Silver)"
          className="flex-1 min-w-0 px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30"
        />
        <input
          type="number"
          value={newAmount}
          onChange={e => setNewAmount(e.target.value)}
          placeholder="S$ amount"
          className="w-24 px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30"
        />
        <input
          type="number"
          value={newSlotCount}
          onChange={e => setNewSlotCount(e.target.value)}
          placeholder="# slots"
          className="w-20 px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30"
        />
        <button
          type="button"
          onClick={addPackage}
          className="px-4 py-2 bg-[#1A3D2B] text-white text-sm rounded-xl hover:bg-[#2D6A4F] transition-colors"
        >
          Add
        </button>
      </div>
      <p className="text-xs text-gray-400 mt-1.5">Leave slots blank for unlimited.</p>
    </div>
  )
}

const EMPTY_FORM: CampaignInsertData = {
  name: '',
  merchant_name: '',
  description: '',
  coupon_price: 0,
  currency: 'sgd',
  total_coupons: undefined,
  redemption_end: '',
  image_url: '',
  active: true,
  show_progress: true,
  progress_unit: 'amount',
  mosque_split_pct: 100,
}

function fmt(cents: number) {
  return `S$${(cents / 100).toFixed(2)}`
}

function CampaignForm({
  initial,
  onSave,
  onCancel,
  editingCampaignId,
  editingCampaign,
}: {
  initial: CampaignInsertData
  onSave: (data: CampaignInsertData) => Promise<void>
  onCancel: () => void
  editingCampaignId?: string
  editingCampaign?: Campaign
}) {
  const [form, setForm] = useState<CampaignInsertData>(initial)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const set = (key: keyof CampaignInsertData, value: unknown) =>
    setForm(f => ({ ...f, [key]: value }))

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const url = await uploadImage(file)
      set('image_url', url)
    } catch {
      setError('Image upload failed. Check Cloudinary settings.')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) { setError('Campaign name is required'); return }
    if (!form.merchant_name.trim()) { setError('Merchant name is required'); return }
    if (!form.coupon_price || form.coupon_price <= 0) { setError('Price must be greater than 0'); return }
    setSaving(true)
    try {
      await onSave(form)
    } catch (e) {
      setError(String(e))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">Campaign name *</label>
          <input
            type="text"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="e.g. Spring Chicken Meal"
            className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">Merchant name *</label>
          <input
            type="text"
            value={form.merchant_name}
            onChange={e => set('merchant_name', e.target.value)}
            placeholder="e.g. Roti Prata House"
            className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
        </div>
      </div>

      {/* Campaign type selector */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-1.5">Campaign type</label>
        <select
          value={form.campaign_type ?? 'coupon'}
          onChange={e => set('campaign_type', e.target.value)}
          className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B] bg-white"
        >
          <option value="coupon">Coupon — standard fundraising voucher</option>
          <option value="product">Product — physical delivery with address</option>
          <option value="tiered">Tiered (Saham Akhirat) — package slot sponsorships</option>
          <option value="recurring_weekly">Recurring Weekly (Infaq Jumaat) — weekly targets</option>
        </select>
        {(form.campaign_type === 'recurring_weekly' || !form.campaign_type) && (
          <p className="text-xs text-[#1A3D2B] bg-emerald-50 rounded-lg px-3 py-2 mt-2">
            Scroll down to set <strong>Denomination buttons</strong> (quick-select amounts shown to donors) and <strong>Weekly target</strong>.
          </p>
        )}
        {form.campaign_type === 'tiered' && (
          <p className="text-xs text-[#1A3D2B] bg-emerald-50 rounded-lg px-3 py-2 mt-2">
            Scroll down to add <strong>Packages</strong> (each package is a named slot with a price and total slot count — e.g. &quot;Gold · S$500 · 20 slots&quot;).
          </p>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-1.5">Description</label>
        <textarea
          value={form.description ?? ''}
          onChange={e => set('description', e.target.value)}
          placeholder="What does this voucher include?"
          rows={3}
          className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B] resize-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">Voucher price (S$) *</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">S$</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={form.coupon_price ? form.coupon_price / 100 : ''}
              onChange={e => set('coupon_price', Math.round(parseFloat(e.target.value || '0') * 100))}
              placeholder="18.00"
              className="w-full pl-8 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
            />
          </div>
          {form.coupon_price > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              {(() => {
                const pct = form.mosque_split_pct ?? 100
                const mosque = Math.floor(form.coupon_price * pct / 100)
                return `Mosque: ${fmt(mosque)} · Merchant: ${fmt(form.coupon_price - mosque)}`
              })()}
            </p>
          )}
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">Total vouchers (capacity)</label>
          <input
            type="number"
            min="1"
            value={form.total_coupons ?? ''}
            onChange={e => set('total_coupons', e.target.value ? parseInt(e.target.value) : undefined)}
            placeholder="e.g. 100"
            className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">Redemption deadline</label>
          <input
            type="date"
            value={form.redemption_end ? form.redemption_end.slice(0, 10) : ''}
            onChange={e => set('redemption_end', e.target.value ? new Date(e.target.value).toISOString() : '')}
            className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-1.5">Campaign Image</label>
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
          <input
            type="url"
            value={form.image_url ?? ''}
            onChange={e => set('image_url', e.target.value)}
            placeholder="Or paste a public image URL…"
            className="flex-1 px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
          {form.image_url && (
            <button type="button" onClick={() => set('image_url', '')}
              className="text-gray-400 hover:text-red-500 text-lg leading-none">×</button>
          )}
        </div>
      </div>

      {/* Mosque revenue split */}
      <div>
        <label className="block text-xs font-semibold text-gray-500 mb-1.5">Mosque revenue split (%)</label>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min="0"
            max="100"
            step="1"
            value={form.mosque_split_pct ?? 100}
            onChange={e => set('mosque_split_pct', Math.min(100, Math.max(0, parseInt(e.target.value || '100', 10))))}
            className="w-24 px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
          <span className="text-sm text-gray-500">% goes to mosque · rest to merchant at settlement</span>
        </div>
        <p className="text-xs text-gray-400 mt-1">Default 100% — mosque receives full payment, settles with merchant separately</p>
      </div>

      {/* ARCH-001: progress unit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">Progress unit</label>
          <select
            value={form.progress_unit ?? 'amount'}
            onChange={e => set('progress_unit', e.target.value as ProgressUnit)}
            className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B] bg-white"
          >
            {PROGRESS_UNITS.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </div>
        {/* Campaign target for tiered campaigns */}
        {form.campaign_type === 'tiered' && (
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Campaign target (S$)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">S$</span>
              <input
                type="number"
                min="0"
                step="1"
                value={form.campaign_target ? form.campaign_target / 100 : ''}
                onChange={e => set('campaign_target', Math.round(parseFloat(e.target.value || '0') * 100))}
                placeholder="50000"
                className="w-full pl-8 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
              />
            </div>
          </div>
        )}
        {/* Weekly target for recurring_weekly campaigns */}
        {form.campaign_type === 'recurring_weekly' && (
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Weekly target (S$)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">S$</span>
              <input
                type="number"
                min="0"
                step="1"
                value={form.weekly_target ? form.weekly_target / 100 : ''}
                onChange={e => set('weekly_target', Math.round(parseFloat(e.target.value || '0') * 100))}
                placeholder="600"
                className="w-full pl-8 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
              />
            </div>
          </div>
        )}
      </div>

      {/* MOS-006: denominations for recurring_weekly */}
      {form.campaign_type === 'recurring_weekly' && (
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">Denomination buttons (S$, comma-separated)</label>
          <input
            type="text"
            value={(form.denominations ?? []).map(d => d / 100).join(', ')}
            onChange={e => {
              const vals = e.target.value.split(',').map(s => Math.round(parseFloat(s.trim()) * 100)).filter(v => v > 0)
              set('denominations', vals.length ? vals : undefined)
            }}
            placeholder="10, 20, 50, 100"
            className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
          <p className="text-xs text-gray-400 mt-1">Each value creates a quick-select button on the donor-facing campaign page. E.g. <strong>10, 20, 50, 100</strong> → four buttons at S$10, S$20, S$50, S$100.</p>
        </div>
      )}

      {/* MOS-007 / SYS-001 / SYS-002: packages editor for tiered campaigns */}
      {form.campaign_type === 'tiered' && (
        <PackageEditor
          packages={form.packages ?? []}
          onChange={pkgs => set('packages', pkgs)}
          editingCampaignId={editingCampaignId}
        />
      )}

      {/* SYS-003: target increase with audit trail (edit mode only) */}
      {editingCampaignId && editingCampaign && (
        <TargetAdjuster form={form} set={set} editingCampaign={editingCampaign} />
      )}

      {/* SYS-006: show_progress toggle */}
      <div className="flex items-center gap-3 pt-1 border-t border-gray-100">
        <button
          type="button"
          onClick={() => set('show_progress', !(form.show_progress ?? true))}
          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${(form.show_progress ?? true) ? 'bg-[#1A3D2B]' : 'bg-gray-300'}`}
        >
          <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${(form.show_progress ?? true) ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
        <span className="text-sm text-gray-600">
          {(form.show_progress ?? true) ? 'Progress bar visible to donors' : 'Progress bar hidden from donors'}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => set('active', !form.active)}
          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${form.active ? 'bg-[#1A3D2B]' : 'bg-gray-300'}`}
        >
          <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${form.active ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
        <span className="text-sm text-gray-600">
          {form.active ? 'Active — visible to buyers' : 'Inactive — hidden from buyers'}
        </span>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] disabled:opacity-50 transition-colors"
        >
          {saving ? 'Saving…' : 'Save campaign'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 text-sm text-gray-500 border border-gray-200 rounded-xl hover:border-gray-300 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function CampaignsAdmin({ initialCampaigns, mosqueName }: { initialCampaigns: Campaign[]; mosqueName: string }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns)
  const [panel, setPanel] = useState<'closed' | 'new' | { id: string }>('closed')
  const [toggling, setToggling] = useState<string | null>(null)

  const editing = panel !== 'closed' && panel !== 'new' ? campaigns.find(c => c.id === (panel as { id: string }).id) : null

  async function handleCreate(data: CampaignInsertData) {
    const res = await fetch('/api/admin/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error(await res.text())
    const created: Campaign = await res.json()
    setCampaigns(cs => [created, ...cs])
    setPanel('closed')
  }

  async function handleUpdate(id: string, data: CampaignInsertData) {
    const res = await fetch(`/api/admin/campaigns/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error(await res.text())
    const updated: Campaign = await res.json()
    setCampaigns(cs => cs.map(c => c.id === id ? updated : c))
    setPanel('closed')
  }

  async function toggleActive(campaign: Campaign) {
    setToggling(campaign.id)
    try {
      const res = await fetch(`/api/admin/campaigns/${campaign.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !campaign.active }),
      })
      if (res.ok) {
        const updated: Campaign = await res.json()
        setCampaigns(cs => cs.map(c => c.id === campaign.id ? updated : c))
      }
    } finally {
      setToggling(null)
    }
  }

  const formInitial: CampaignInsertData = editing
    ? {
        name: editing.name,
        merchant_name: editing.merchant_name,
        description: editing.description ?? '',
        coupon_price: editing.coupon_price,
        currency: editing.currency,
        total_coupons: editing.total_coupons,
        redemption_end: editing.redemption_end ?? '',
        image_url: editing.image_url ?? '',
        active: editing.active,
        campaign_type: editing.campaign_type,
        mosque_split_pct: editing.mosque_split_pct,
        merchant_pin: editing.merchant_pin,
        delivery_threshold_qty: editing.delivery_threshold_qty,
        packages: editing.packages,
        weekly_target: editing.weekly_target,
        denominations: editing.denominations,
        progress_unit: editing.progress_unit ?? 'amount',
        show_progress: editing.show_progress ?? true,
        campaign_target: editing.campaign_target,
        target_history: editing.target_history,
      }
    : EMPTY_FORM

  return (
    <AdminSidebarLayout mosqueName={mosqueName}>
      <div className="p-6 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[#C9A84C] text-xs font-semibold tracking-widest mb-0.5">CAMPAIGNS</p>
            <h1 className="text-2xl font-bold text-[#1A3D2B]">{mosqueName}</h1>
            <p className="text-sm text-gray-400 mt-0.5">{campaigns.length} campaign{campaigns.length !== 1 ? 's' : ''} total</p>
          </div>
          <button
            onClick={() => setPanel('new')}
            className="px-4 py-2 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] transition-colors"
          >
            + New campaign
          </button>
        </div>

        {/* Create / Edit panel */}
        {panel !== 'closed' && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-bold text-gray-800">
                {panel === 'new' ? 'New campaign' : `Edit — ${editing?.name}`}
              </h2>
              <button onClick={() => setPanel('closed')} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>
            <div className="px-6 py-5">
              <CampaignForm
                key={panel === 'new' ? 'new' : (panel as { id: string }).id}
                initial={formInitial}
                onSave={panel === 'new'
                  ? handleCreate
                  : (data) => handleUpdate((panel as { id: string }).id, data)
                }
                onCancel={() => setPanel('closed')}
                editingCampaignId={typeof panel === 'object' ? (panel as { id: string }).id : undefined}
                editingCampaign={editing ?? undefined}
              />
            </div>
          </div>
        )}

        {/* Campaign list */}
        {campaigns.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
            <p className="font-semibold text-gray-500">No campaigns yet</p>
            <p className="text-sm text-gray-400 mt-1">Click "New campaign" to create your first voucher campaign.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {campaigns.map(campaign => (
              <div key={campaign.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex items-start gap-4 p-5">
                  {campaign.image_url && (
                    <img
                      src={campaign.image_url}
                      alt={campaign.name}
                      className="w-16 h-16 rounded-xl object-cover flex-shrink-0 bg-gray-100"
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-gray-900">{campaign.name}</h3>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        campaign.active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}>
                        {campaign.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mb-2">{campaign.merchant_name}</p>
                    {campaign.description && (
                      <p className="text-xs text-gray-400 mb-2 line-clamp-2">{campaign.description}</p>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                      <span className="font-semibold text-[#1A3D2B]">
                        S${(campaign.coupon_price / 100).toFixed(2)} per voucher
                      </span>
                      <span>·</span>
                      <span>{campaign.coupons_sold} sold</span>
                      {campaign.total_coupons && <><span>·</span><span>of {campaign.total_coupons} total</span></>}
                      {campaign.redemption_end && (
                        <><span>·</span><span>Expires {new Date(campaign.redemption_end).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}</span></>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => toggleActive(campaign)}
                      disabled={toggling === campaign.id}
                      className={`text-xs px-3 py-1.5 rounded-lg border font-semibold transition-colors disabled:opacity-50 ${
                        campaign.active
                          ? 'border-gray-200 text-gray-500 hover:border-red-200 hover:text-red-600'
                          : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                      }`}
                    >
                      {toggling === campaign.id ? '…' : campaign.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => setPanel({ id: campaign.id })}
                      className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-gray-300 transition-colors"
                    >
                      Edit
                    </button>
                    <a
                      href={`/campaigns/${campaign.id}`}
                      target="_blank"
                      rel="noopener"
                      className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-gray-300 transition-colors"
                    >
                      View ↗
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminSidebarLayout>
  )
}
