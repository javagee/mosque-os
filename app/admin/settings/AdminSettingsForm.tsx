'use client'

import { useState } from 'react'

export default function AdminSettingsForm({
  initialEmail,
  initialEnableZakat,
  transactionCount,
  annualAllocation,
  year,
  mosqueProfile,
}: {
  initialEmail: string
  initialEnableZakat: boolean
  transactionCount: number
  annualAllocation: number
  year: number
  mosqueProfile: { name: string; address: string; phone: string; website: string }
}) {
  const [email, setEmail] = useState(initialEmail)
  const [enableZakat, setEnableZakat] = useState(initialEnableZakat)
  const [allocation, setAllocation] = useState(annualAllocation)
  const [mosqueName, setMosqueName] = useState(mosqueProfile.name)
  const [mosqueAddress, setMosqueAddress] = useState(mosqueProfile.address)
  const [mosquePhone, setMosquePhone] = useState(mosqueProfile.phone)
  const [mosqueWebsite, setMosqueWebsite] = useState(mosqueProfile.website)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSaved(false)

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationEmail: email, enableZakat, annualAllocation: allocation, mosqueName, mosqueAddress, mosquePhone, mosqueWebsite }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Failed to save')
      } else {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    } catch {
      setError('Network error — please try again')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {/* Mosque Profile */}
      <div className="space-y-3">
        <div>
          <p className="text-sm font-semibold text-gray-700">Mosque name</p>
          <input
            type="text"
            value={mosqueName}
            onChange={e => setMosqueName(e.target.value)}
            placeholder="e.g. Masjid Khalid"
            className="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-700">Address</p>
          <input
            type="text"
            value={mosqueAddress}
            onChange={e => setMosqueAddress(e.target.value)}
            placeholder="e.g. 1 Jalan Mas Puteh, Singapore 128608"
            className="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="text-sm font-semibold text-gray-700">Phone</p>
            <input
              type="tel"
              value={mosquePhone}
              onChange={e => setMosquePhone(e.target.value)}
              placeholder="e.g. +65 6777 1234"
              className="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
            />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-700">Website</p>
            <input
              type="url"
              value={mosqueWebsite}
              onChange={e => setMosqueWebsite(e.target.value)}
              placeholder="e.g. https://masjidhkhalid.sg"
              className="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-gray-100" />

      <div>
        <label className="block text-sm font-600 text-gray-700 mb-1.5">
          Admin notification email
        </label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="e.g. admin@yourmasjid.org"
          className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
        />
        <p className="text-xs text-gray-400 mt-1.5">
          Leave blank to disable payment notifications. This overrides the{' '}
          <code className="font-mono bg-gray-100 px-1 py-0.5 rounded text-xs">ADMIN_NOTIFICATION_EMAIL</code>{' '}
          environment variable.
        </p>
      </div>

      <div className="flex items-center justify-between py-3 border-t border-gray-100">
        <div>
          <p className="text-sm font-600 text-gray-700">Enable Zakat collection</p>
          <p className="text-xs text-gray-400 mt-0.5">Show Zakat as a donation category on the homepage.</p>
        </div>
        <button
          type="button"
          onClick={() => setEnableZakat(v => !v)}
          className={`w-11 h-6 rounded-full transition-colors flex-shrink-0 ${enableZakat ? 'bg-[#1A3D2B]' : 'bg-gray-300'}`}
        >
          <div className={`w-5 h-5 bg-white rounded-full m-0.5 transition-transform shadow-sm ${enableZakat ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
      </div>

      {/* ARCH-002: Annual transaction quota */}
      <div className="py-3 border-t border-gray-100 space-y-3">
        <div>
          <p className="text-sm font-600 text-gray-700">Annual transaction allocation</p>
          <p className="text-xs text-gray-400 mt-0.5">Set the max verified transactions per year. Used to monitor usage.</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min={1}
            value={allocation}
            onChange={e => setAllocation(parseInt(e.target.value, 10) || 1000)}
            className="w-28 px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30 focus:border-[#1A3D2B]"
          />
          <span className="text-xs text-gray-500">transactions / year</span>
        </div>
        <div className="bg-gray-50 rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-xs text-gray-500">
            <span>Used in {year}: <strong className="text-[#1A3D2B]">{transactionCount}</strong></span>
            <span>Limit: <strong>{allocation}</strong></span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${transactionCount / allocation >= 0.9 ? 'bg-red-500' : transactionCount / allocation >= 0.7 ? 'bg-amber-500' : 'bg-[#1A3D2B]'}`}
              style={{ width: `${Math.min(100, Math.round(transactionCount / allocation * 100))}%` }}
            />
          </div>
          {transactionCount / allocation >= 0.8 && (
            <p className="text-xs text-amber-700 font-semibold">Warning: approaching annual allocation limit</p>
          )}
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#1A3D2B] text-white text-sm font-semibold hover:bg-[#2D6A4F] disabled:opacity-50 transition-colors"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        {saved && (
          <span className="text-sm text-[#1A3D2B] font-600">✓ Saved</span>
        )}
      </div>
    </form>
  )
}
