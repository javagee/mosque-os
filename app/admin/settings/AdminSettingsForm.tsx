'use client'

import { useState } from 'react'

export default function AdminSettingsForm({ initialEmail, initialEnableZakat }: { initialEmail: string; initialEnableZakat: boolean }) {
  const [email, setEmail] = useState(initialEmail)
  const [enableZakat, setEnableZakat] = useState(initialEnableZakat)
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
        body: JSON.stringify({ notificationEmail: email, enableZakat }),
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
