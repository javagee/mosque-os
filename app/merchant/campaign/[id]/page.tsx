'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import type { Campaign } from '@/types'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

type Stats = {
  coupons_sold: number
  coupons_redeemed: number
  total_revenue: number
  merchant_portion: number
  mosque_portion: number
}

export default function MerchantCampaignPage() {
  const { id } = useParams<{ id: string }>()
  const [authed, setAuthed] = useState(false)
  const [pin, setPin] = useState('')
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    // Try to load campaign info and check auth
    Promise.all([
      fetch(`/api/campaigns/${id}`).then(r => r.ok ? r.json() : null),
      fetch(`/api/merchant/campaign/${id}/stats`).then(r => r.ok ? r.json() : null),
    ]).then(([camp, st]) => {
      if (camp) setCampaign(camp)
      if (st) { setStats(st); setAuthed(true) }
      setChecking(false)
    }).catch(() => setChecking(false))
  }, [id])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/merchant/campaign/${id}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      })
      if (res.ok) {
        const st = await fetch(`/api/merchant/campaign/${id}/stats`).then(r => r.ok ? r.json() : null)
        if (st) setStats(st)
        setAuthed(true)
      } else {
        const data = await res.json()
        setError(data.error ?? 'Incorrect PIN')
        setPin('')
      }
    } catch {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleLogout() {
    await fetch(`/api/merchant/campaign/${id}/auth`, { method: 'DELETE' })
    setAuthed(false)
    setStats(null)
    setPin('')
  }

  if (checking) {
    return <div className="min-h-screen bg-[#1A3D2B] flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#C9A84C] border-t-transparent rounded-full animate-spin" /></div>
  }

  const campName = campaign?.name ?? 'Campaign'

  if (!authed) {
    return (
      <div className="min-h-screen bg-[#1A3D2B] flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <p className="text-[#C9A84C] text-xl font-semibold tracking-wide mb-1">إِمَارَة · Imara</p>
            <h1 className="text-2xl font-bold text-white">Campaign Portal</h1>
            <p className="text-green-300/60 text-sm mt-1">{campName}</p>
          </div>
          <div className="bg-white/8 border border-white/10 backdrop-blur-sm rounded-2xl p-7">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-green-300/70 mb-2 uppercase tracking-wide">Campaign PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={pin}
                  onChange={e => { setPin(e.target.value); setError('') }}
                  placeholder="Enter your PIN"
                  autoFocus
                  className="w-full px-4 py-3 text-sm bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-[#C9A84C]/50 transition-all"
                />
              </div>
              {error && <p className="text-sm text-red-400 bg-red-900/20 px-3 py-2 rounded-lg text-center">{error}</p>}
              <button
                type="submit"
                disabled={!pin || loading}
                className="w-full py-3.5 bg-[#C9A84C] text-[#1A3D2B] font-bold rounded-xl hover:bg-[#D4B865] disabled:opacity-40 transition-colors"
              >
                {loading ? 'Verifying…' : 'Enter →'}
              </button>
            </form>
          </div>
          <p className="text-center text-xs text-green-300/30 mt-6">Imara · Mosque Management Platform</p>
        </div>
      </div>
    )
  }

  const pct = stats && campaign?.total_coupons
    ? Math.min(100, Math.round((stats.coupons_sold / campaign.total_coupons) * 100))
    : null

  return (
    <div className="min-h-screen bg-[#F0F4F3]">
      <div className="bg-[#1A3D2B] px-4 pt-6 pb-8">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-4">
            <Link href="/merchant/redeem" className="text-white/50 hover:text-white text-sm transition-colors">← Redeem portal</Link>
            <button onClick={handleLogout} className="text-white/40 hover:text-white text-xs transition-colors">Sign out</button>
          </div>
          <p className="text-[#C9A84C] text-sm font-semibold mb-1">{campaign?.merchant_name}</p>
          <h1 className="text-2xl font-bold text-white">{campName}</h1>
          <p className="text-white/50 text-sm mt-0.5">Campaign dashboard</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        {stats && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Coupons sold', value: String(stats.coupons_sold), sub: campaign?.total_coupons ? `of ${campaign.total_coupons}` : undefined },
                { label: 'Redeemed', value: String(stats.coupons_redeemed), sub: 'at merchant' },
                { label: 'Total collected', value: sgd(stats.total_revenue), sub: 'from buyers' },
                { label: 'Merchant portion', value: sgd(stats.merchant_portion), sub: 'pending settlement' },
              ].map(({ label, value, sub }) => (
                <div key={label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                  <p className="text-xs text-gray-400 mb-1">{label}</p>
                  <p className="text-2xl font-bold text-[#1A3D2B]">{value}</p>
                  {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
                </div>
              ))}
            </div>

            {pct !== null && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                  <span>Campaign progress</span>
                  <span>{pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100">
                  <div className="h-2 rounded-full bg-[#1A3D2B] transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-gray-400 mt-1.5">{stats.coupons_sold} sold · {(campaign?.total_coupons ?? 0) - stats.coupons_sold} remaining</p>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <p className="text-xs text-gray-400 mb-2">Revenue split</p>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Mosque portion</span>
                <span className="font-semibold text-[#1A3D2B]">{sgd(stats.mosque_portion)}</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-gray-600">Merchant portion</span>
                <span className="font-semibold text-[#1A3D2B]">{sgd(stats.merchant_portion)}</span>
              </div>
            </div>
          </>
        )}

        {campaign?.redemption_end && (
          <p className="text-xs text-gray-400 text-center">Campaign ends {new Date(campaign.redemption_end).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        )}
      </div>
    </div>
  )
}
