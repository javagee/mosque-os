'use client'

import { useState, useEffect, useCallback } from 'react'
import type { MosqueSG, District } from '@/lib/mosques-sg'
import { DISTRICTS } from '@/lib/mosques-sg'
import { SG_PATHS } from '@/lib/singapore-paths'
import { MUIS_PATHS } from '@/lib/muis-district-paths'

// Label positions within each MUIS district's visible clipped area
const DISTRICT_LABEL: Record<District, { x: number; y: number }> = {
  North: { x: 240, y: 135 },  // Yishun/AMK area
  East:  { x: 610, y: 290 },  // Tampines/Bedok area
  South: { x: 410, y: 365 },  // Queenstown/CBD area
  West:  { x: 118, y: 365 },  // Jurong area
}

// Distinct fill per district (all-visible mode)
const DISTRICT_FILL: Record<District, string> = {
  North: '#B8D4C4',  // sage
  East:  '#B8C8D4',  // blue-grey
  South: '#D4C8B8',  // warm sand
  West:  '#C4D4B8',  // lime-sage
}

type DiscoveryResult = {
  id: string
  name: string
  district: District
  area?: string
  imara_url?: string
  available: number
  total: number
  amounts: number[]
}

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

const LAYLATUL_QADR_NOTES: Record<number, string> = {
  21: 'Laylatul Qadr search night',
  23: 'Laylatul Qadr search night',
  25: 'Laylatul Qadr search night',
  27: 'Laylatul Qadr — most likely night',
  29: 'Laylatul Qadr search night',
}

export default function MosquesClient({ mosques, ramadanYear }: { mosques: MosqueSG[]; ramadanYear: number }) {
  const [district, setDistrict] = useState<District | 'ALL'>('ALL')
  const [search, setSearch] = useState('')
  const [selectedNight, setSelectedNight] = useState<number | null>(null)
  const [discoveryResults, setDiscoveryResults] = useState<DiscoveryResult[]>([])
  const [loadingDiscovery, setLoadingDiscovery] = useState(false)

  const activeMosques = district === 'ALL' ? mosques : mosques.filter(m => m.district === district)
  const filtered = activeMosques.filter(m =>
    !search || m.name.toLowerCase().includes(search.toLowerCase()) || m.area?.toLowerCase().includes(search.toLowerCase())
  )

  const participating = mosques.filter(m => m.imara_url)
  const participatingByDistrict = district === 'ALL'
    ? participating.length
    : participating.filter(m => m.district === district).length

  const districtCounts = DISTRICTS.reduce((acc, d) => {
    acc[d] = mosques.filter(m => m.district === d).length
    return acc
  }, {} as Record<District, number>)

  const fetchDiscovery = useCallback(async (night: number) => {
    setLoadingDiscovery(true)
    try {
      const qs = new URLSearchParams({ year: String(ramadanYear), night: String(night) })
      if (district !== 'ALL') qs.set('district', district)
      const res = await fetch(`/api/mosques/ramadan?${qs}`)
      if (res.ok) setDiscoveryResults(await res.json())
    } finally {
      setLoadingDiscovery(false)
    }
  }, [ramadanYear, district])

  useEffect(() => {
    if (selectedNight) fetchDiscovery(selectedNight)
    else setDiscoveryResults([])
  }, [selectedNight, fetchDiscovery])

  const filteredDiscovery = district === 'ALL'
    ? discoveryResults
    : discoveryResults.filter(r => r.district === district)

  const openCount = filteredDiscovery.filter(r => r.available > 0).length

  return (
    <div className="min-h-screen bg-[#F5F7F4]">
      {/* Header */}
      <div className="bg-[#1A3D2B] px-5 pt-14 pb-8">
        <div className="max-w-lg mx-auto">
          <p className="text-[#C9A84C] text-xs font-semibold tracking-widest uppercase mb-1">Central IMARA</p>
          <h1 className="text-white text-3xl font-bold mb-1">
            {selectedNight ? `Night ${selectedNight}` : 'Find an open mosque.'}
          </h1>
          <p className="text-white/60 text-sm">
            {selectedNight
              ? `Ramadan ${ramadanYear} · ${openCount} mosque${openCount !== 1 ? 's' : ''} with open slots`
              : `Ramadan ${ramadanYear} · ${participating.length} participating`}
          </p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 -mt-4 pb-24 space-y-4">

        {/* Night selector card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <p className="text-xs font-semibold text-gray-500 mb-3 uppercase tracking-wide">
            Select a Ramadan night
            {selectedNight && (
              <button
                onClick={() => setSelectedNight(null)}
                className="ml-2 text-gray-400 font-normal normal-case tracking-normal hover:text-gray-600"
              >
                × clear
              </button>
            )}
          </p>
          <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
            {Array.from({ length: 30 }, (_, i) => i + 1).map(n => (
              <button
                key={n}
                onClick={() => setSelectedNight(prev => prev === n ? null : n)}
                className={`flex-shrink-0 w-9 h-9 rounded-full text-xs font-bold transition-colors ${
                  selectedNight === n
                    ? 'bg-[#1A3D2B] text-white'
                    : n >= 21
                    ? 'bg-[#1A3D2B]/10 text-[#1A3D2B] hover:bg-[#1A3D2B]/25'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          {selectedNight && LAYLATUL_QADR_NOTES[selectedNight] && (
            <p className="text-[10px] text-[#C9A84C] font-semibold mt-2">
              ✦ {LAYLATUL_QADR_NOTES[selectedNight]}
            </p>
          )}
          {!selectedNight && (
            <p className="text-[11px] text-gray-400 mt-2">Nights 21–30 highlighted · odd nights are Laylatul Qadr search nights</p>
          )}
        </div>

        {/* Discovery results */}
        {selectedNight && (
          <div>
            <p className="text-xs font-semibold text-[#1A3D2B] uppercase tracking-widest mb-2">
              Night {selectedNight} · Ramadan {ramadanYear}
            </p>
            {loadingDiscovery ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-8 flex items-center justify-center">
                <div className="w-5 h-5 border-2 border-[#1A3D2B] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredDiscovery.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center text-gray-400 text-sm">
                No participating mosques in this area yet.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredDiscovery.map(mosque => {
                  const pct = mosque.total > 0 ? Math.round(((mosque.total - mosque.available) / mosque.total) * 100) : 0
                  const isFull = mosque.total > 0 && mosque.available === 0
                  const hasSlots = mosque.total > 0
                  return (
                    <div key={mosque.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                          <p className="font-bold text-[#1A3D2B] text-sm">{mosque.name}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{mosque.area} · {mosque.district}</p>
                        </div>
                        {hasSlots ? (
                          isFull ? (
                            <span className="flex-shrink-0 px-2.5 py-1 bg-gray-100 text-gray-500 text-xs font-semibold rounded-full">Full</span>
                          ) : (
                            <span className="flex-shrink-0 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full">{mosque.available} open</span>
                          )
                        ) : (
                          <span className="flex-shrink-0 px-2.5 py-1 bg-gray-50 text-gray-400 text-xs rounded-full">No slots yet</span>
                        )}
                      </div>
                      {hasSlots && (
                        <>
                          <div className="w-full h-1.5 bg-gray-100 rounded-full mb-2">
                            <div
                              className={`h-1.5 rounded-full transition-all ${isFull ? 'bg-gray-400' : 'bg-[#1A3D2B]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <p className="text-xs text-gray-400">
                              {mosque.amounts.length > 0 && `From ${sgd(mosque.amounts[0])} per slot`}
                            </p>
                            {!isFull && mosque.imara_url && (
                              <a
                                href={`${mosque.imara_url}/ramadan/${selectedNight}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-[#1A3D2B] hover:underline"
                              >
                                View slots →
                              </a>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Map card — full-width, flagship */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <p className="text-xs font-semibold text-gray-500">
              {district === 'ALL' ? 'All Singapore · tap a district to filter' : `${district} district selected`}
            </p>
            {district !== 'ALL' && (
              <button onClick={() => setDistrict('ALL')} className="text-xs text-[#1A3D2B] font-semibold">
                All ↺
              </button>
            )}
          </div>

          <svg
            viewBox="0 0 800 497"
            className="w-full h-64"
            role="img"
            aria-label="Singapore MUIS mosque district map"
          >
            <defs>
              {/* Island outline clip — combines all URA planning region paths */}
              <clipPath id="sg-island">
                {SG_PATHS.map((path, i) => <path key={i} d={path.d} />)}
              </clipPath>
            </defs>

            {/* MUIS administrative district polygons, clipped to actual island shape */}
            {MUIS_PATHS.map((path, i) => {
              const isSelected = district === path.district
              return (
                <path
                  key={i}
                  d={path.d}
                  fill={
                    isSelected ? '#1A3D2B' :
                    district === 'ALL' ? DISTRICT_FILL[path.district] : '#C5D5C8'
                  }
                  stroke="white"
                  strokeWidth="1.5"
                  clipPath="url(#sg-island)"
                  className="cursor-pointer transition-colors"
                  onClick={() => setDistrict(prev => prev === path.district ? 'ALL' : path.district)}
                />
              )
            })}

            {/* District labels — one per MUIS district, non-interactive */}
            {DISTRICTS.map(d => {
              const pos = DISTRICT_LABEL[d]
              const isSelected = district === d
              return (
                <g key={d} style={{ pointerEvents: 'none' }}>
                  <text
                    x={pos.x} y={pos.y - 12}
                    textAnchor="middle" dominantBaseline="auto"
                    fill={isSelected ? 'white' : '#1A3D2B'}
                    fontSize="20" fontWeight="800"
                  >
                    {d.toUpperCase()}
                  </text>
                  <text
                    x={pos.x} y={pos.y + 12}
                    textAnchor="middle" dominantBaseline="auto"
                    fill={isSelected ? 'rgba(255,255,255,0.8)' : '#4A7A5A'}
                    fontSize="14"
                  >
                    {districtCounts[d]} mosques
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* District tabs */}
        <div className="grid grid-cols-4 gap-1.5">
          {DISTRICTS.map(d => (
            <button
              key={d}
              onClick={() => setDistrict(prev => prev === d ? 'ALL' : d)}
              className={`rounded-xl py-2.5 px-1 text-center transition-colors ${
                district === d ? 'bg-[#1A3D2B] text-white' : 'bg-white border border-gray-200 text-gray-700 hover:border-[#1A3D2B]/30'
              }`}
            >
              <p className="text-xs font-bold">{d}</p>
              <p className="text-[10px] opacity-70 mt-0.5">{districtCounts[d]} mosques</p>
            </button>
          ))}
        </div>

        {/* Stats (shown when no night selected) */}
        {!selectedNight && (
          <div>
            <p className="text-xs font-semibold text-[#1A3D2B] uppercase tracking-widest mb-2">
              {district === 'ALL' ? 'All Singapore' : `${district} district`} · Imara Status
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-white rounded-xl border border-gray-100 p-3">
                <p className="text-2xl font-bold text-[#1A3D2B]">{activeMosques.length}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">Total mosques</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-100 p-3">
                <p className="text-2xl font-bold text-[#1A3D2B]">{participatingByDistrict}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">On Imara</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-100 p-3">
                <p className="text-2xl font-bold text-gray-300">{activeMosques.length - participatingByDistrict}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">Not yet active</p>
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search mosque name or area…"
            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/20 focus:border-[#1A3D2B]"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">×</button>
          )}
        </div>

        {/* Mosque directory */}
        <div className="space-y-2">
          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400 text-sm">No mosques found</div>
          )}
          {filtered.map(mosque => (
            <div
              key={mosque.id}
              className={`bg-white rounded-xl border p-4 flex items-center gap-3 ${mosque.imara_url ? 'border-[#1A3D2B]/20' : 'border-gray-100'}`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-lg ${mosque.imara_url ? 'bg-[#1A3D2B]' : 'bg-gray-100'}`}>
                {mosque.imara_url ? '🕌' : <span className="text-gray-400 text-xs font-bold">{mosque.name[0]}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold truncate ${mosque.imara_url ? 'text-[#1A3D2B]' : 'text-gray-800'}`}>{mosque.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">{mosque.area} · {mosque.district}</p>
              </div>
              {mosque.imara_url ? (
                <a href={mosque.imara_url} target="_blank" rel="noopener noreferrer"
                  className="flex-shrink-0 px-3 py-1.5 bg-[#1A3D2B] text-white text-xs font-semibold rounded-lg hover:bg-[#2D6A4F] transition-colors">
                  Visit →
                </a>
              ) : (
                <span className="flex-shrink-0 px-3 py-1.5 bg-gray-100 text-gray-400 text-xs font-semibold rounded-lg">Not active</span>
              )}
            </div>
          ))}
        </div>

      </div>

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex">
        <a href="/mosques" className="flex-1 py-3 flex flex-col items-center gap-0.5 text-[#1A3D2B]">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
            <circle cx="12" cy="11" r="3"/>
          </svg>
          <span className="text-[10px] font-semibold">Find mosques</span>
        </a>
        <a href="/" className="flex-1 py-3 flex flex-col items-center gap-0.5 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3"/>
          </svg>
          <span className="text-[10px] font-semibold">My Mosque</span>
        </a>
        <a href="/ramadan" className="flex-1 py-3 flex flex-col items-center gap-0.5 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10a8 8 0 008-8 6 6 0 01-6-6 4 4 0 00-4-4z"/>
          </svg>
          <span className="text-[10px] font-semibold">Ramadan</span>
        </a>
      </div>
    </div>
  )
}
