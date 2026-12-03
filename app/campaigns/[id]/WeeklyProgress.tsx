'use client'

import { useState, useEffect } from 'react'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

type WeekData = {
  week_key: string
  raised: number
  target: number
  pct: number
  sponsors: { name: string; amount: number }[]
  next_friday: string
  fully_sponsored: boolean
}

export default function WeeklyProgress({ campaignId }: { campaignId: string }) {
  const [data, setData] = useState<WeekData | null>(null)

  useEffect(() => {
    fetch(`/api/campaigns/${campaignId}/weekly`)
      .then(r => r.ok ? r.json() : null)
      .then(d => setData(d))
      .catch(() => {})
  }, [campaignId])

  if (!data) return null

  return (
    <div className={`rounded-2xl border p-5 mb-6 ${data.fully_sponsored ? 'bg-[#1A3D2B] border-[#1A3D2B] text-white' : 'bg-white border-gray-100'}`}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className={`text-xs font-semibold mb-0.5 ${data.fully_sponsored ? 'text-green-300/70' : 'text-gray-400'}`}>This Friday — {data.next_friday}</p>
          <p className={`font-bold text-sm ${data.fully_sponsored ? 'text-white' : 'text-[#1A3D2B]'}`}>
            {data.fully_sponsored ? '✓ Fully sponsored — JazakAllah Khayran!' : 'Sponsorship open'}
          </p>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${data.fully_sponsored ? 'bg-white/15 text-white' : 'bg-[#1A3D2B]/10 text-[#1A3D2B]'}`}>
          {data.pct}%
        </span>
      </div>

      <div className={`w-full h-2 rounded-full mb-2 ${data.fully_sponsored ? 'bg-white/20' : 'bg-gray-100'}`}>
        <div
          className={`h-2 rounded-full transition-all ${data.fully_sponsored ? 'bg-[#C9A84C]' : 'bg-[#1A3D2B]'}`}
          style={{ width: `${data.pct}%` }}
        />
      </div>

      <div className={`flex justify-between text-xs ${data.fully_sponsored ? 'text-green-300/70' : 'text-gray-400'}`}>
        <span>Raised: <strong className={data.fully_sponsored ? 'text-white' : 'text-[#1A3D2B]'}>{sgd(data.raised)}</strong></span>
        <span>Target: <strong className={data.fully_sponsored ? 'text-white' : 'text-[#1A3D2B]'}>{sgd(data.target)}</strong></span>
      </div>

      {data.sponsors.length > 0 && (
        <div className={`mt-3 pt-3 border-t ${data.fully_sponsored ? 'border-white/15' : 'border-gray-100'}`}>
          <p className={`text-xs mb-1.5 ${data.fully_sponsored ? 'text-green-300/60' : 'text-gray-400'}`}>Sponsors this week</p>
          <div className="space-y-1">
            {data.sponsors.slice(0, 5).map((s, i) => (
              <div key={i} className="flex justify-between text-xs">
                <span className={data.fully_sponsored ? 'text-white/80' : 'text-gray-600'}>{s.name}</span>
                <span className={`font-semibold ${data.fully_sponsored ? 'text-[#C9A84C]' : 'text-[#1A3D2B]'}`}>{sgd(s.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
