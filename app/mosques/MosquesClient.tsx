'use client'

import { useState } from 'react'
import type { MosqueSG, District } from '@/lib/mosques-sg'
import { DISTRICTS, DISTRICT_MOSQUE_COUNTS } from '@/lib/mosques-sg'

const DISTRICT_COORDS: Record<District, { cx: number; cy: number }> = {
  North: { cx: 160, cy: 70 },
  East:  { cx: 290, cy: 130 },
  South: { cx: 160, cy: 260 },
  West:  { cx: 70,  cy: 190 },
}

// Simplified SVG paths for Singapore's 4 planning regions
const DISTRICT_PATHS: Record<District, string> = {
  North:  'M100,15 L240,15 L270,70 L220,120 L140,130 L80,100 Z',
  East:   'M240,15 L340,45 L370,140 L310,200 L240,160 L220,120 L270,70 Z',
  South:  'M80,100 L140,130 L220,120 L240,160 L230,270 L190,320 L110,310 L50,250 L55,160 Z',
  West:   'M55,160 L50,250 L110,310 L190,320 L230,270 L240,160 L220,120 L140,130 L80,100 Z',
}

export default function MosquesClient({ mosques }: { mosques: MosqueSG[] }) {
  const [district, setDistrict] = useState<District | 'ALL'>('ALL')
  const [search, setSearch] = useState('')

  const participating = mosques.filter(m => m.imara_url)
  const activeMosques = district === 'ALL' ? mosques : mosques.filter(m => m.district === district)
  const filtered = activeMosques.filter(m =>
    !search || m.name.toLowerCase().includes(search.toLowerCase()) || m.area?.toLowerCase().includes(search.toLowerCase())
  )

  const districtCounts = DISTRICTS.reduce((acc, d) => {
    acc[d] = mosques.filter(m => m.district === d).length
    return acc
  }, {} as Record<District, number>)

  const participatingByDistrict = district === 'ALL'
    ? participating.length
    : participating.filter(m => m.district === district).length

  return (
    <div className="min-h-screen bg-[#F5F7F4]">
      {/* Header */}
      <div className="bg-[#1A3D2B] px-5 pt-14 pb-8">
        <p className="text-[#C9A84C] text-xs font-semibold tracking-widest uppercase mb-1">Find Opportunities</p>
        <h1 className="text-white text-3xl font-bold mb-2">
          {district === 'ALL' ? 'All Singapore' : `${district} district`}
        </h1>
        <p className="text-white/60 text-sm">
          {mosques.length} mosques · {participating.length} on Imara
        </p>
      </div>

      <div className="px-4 -mt-4">
        {/* Map Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-gray-500">
              {district === 'ALL' ? 'All Singapore' : `${district} district · participating mosques`}
            </p>
            {district !== 'ALL' && (
              <button
                onClick={() => setDistrict('ALL')}
                className="text-xs text-[#1A3D2B] font-semibold flex items-center gap-1"
              >
                All Singapore ↺
              </button>
            )}
          </div>

          {/* SVG Map */}
          <svg viewBox="0 0 400 350" className="w-full h-44" role="img" aria-label="Singapore district map">
            <rect width="400" height="350" fill="#E8F0EB" rx="12" />
            {DISTRICTS.map(d => {
              const isActive = district === d || district === 'ALL'
              const isSelected = district === d
              return (
                <g key={d} className="cursor-pointer" onClick={() => setDistrict(prev => prev === d ? 'ALL' : d)}>
                  <path
                    d={DISTRICT_PATHS[d]}
                    fill={isSelected ? '#1A3D2B' : isActive ? '#D1E8D8' : '#C5D5C8'}
                    stroke="white"
                    strokeWidth="2"
                    className="transition-all"
                  />
                  <text
                    x={DISTRICT_COORDS[d].cx}
                    y={DISTRICT_COORDS[d].cy - 8}
                    textAnchor="middle"
                    className="text-[10px] font-bold"
                    fill={isSelected ? 'white' : '#1A3D2B'}
                    fontSize="11"
                    fontWeight="700"
                  >
                    {d.toUpperCase()}
                  </text>
                  <text
                    x={DISTRICT_COORDS[d].cx}
                    y={DISTRICT_COORDS[d].cy + 8}
                    textAnchor="middle"
                    fill={isSelected ? 'rgba(255,255,255,0.75)' : '#4A7A5A'}
                    fontSize="9"
                  >
                    {districtCounts[d]} mosques
                  </text>
                </g>
              )
            })}
            <text x="200" y="338" textAnchor="middle" fill="#A0B4A5" fontSize="8">SINGAPORE STRAIT</text>
          </svg>

          <p className="text-[11px] text-gray-400 mt-2">
            {district === 'ALL'
              ? 'Tap a district to filter. Green = available Imara slots; grey = not yet activated.'
              : `${district} selected. Tap a mosque to open its Imara microsite.`}
          </p>
        </div>

        {/* District tabs */}
        <div className="grid grid-cols-4 gap-1.5 mb-4">
          {DISTRICTS.map(d => (
            <button
              key={d}
              onClick={() => setDistrict(prev => prev === d ? 'ALL' : d)}
              className={`rounded-xl py-2.5 px-1 text-center transition-colors ${
                district === d
                  ? 'bg-[#1A3D2B] text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:border-[#1A3D2B]/30'
              }`}
            >
              <p className="text-xs font-bold">{d}</p>
              <p className="text-[10px] opacity-70 mt-0.5">{districtCounts[d]} mosques</p>
            </button>
          ))}
        </div>

        {/* Stats */}
        <div className="mb-4">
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
              <p className="text-2xl font-bold text-gray-300">
                {activeMosques.length - participatingByDistrict}
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5">Not yet active</p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-3">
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

        {/* Mosque list */}
        <div className="space-y-2 pb-24">
          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400 text-sm">No mosques found</div>
          )}
          {filtered.map(mosque => (
            <div
              key={mosque.id}
              className={`bg-white rounded-xl border p-4 flex items-center gap-3 ${
                mosque.imara_url ? 'border-[#1A3D2B]/20' : 'border-gray-100'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-lg ${
                mosque.imara_url ? 'bg-[#1A3D2B]' : 'bg-gray-100'
              }`}>
                {mosque.imara_url ? '🕌' : <span className="text-gray-400 text-xs font-bold">{mosque.name[0]}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold truncate ${mosque.imara_url ? 'text-[#1A3D2B]' : 'text-gray-800'}`}>
                  {mosque.name}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{mosque.area} · {mosque.district}</p>
              </div>
              {mosque.imara_url ? (
                <a
                  href={mosque.imara_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-shrink-0 px-3 py-1.5 bg-[#1A3D2B] text-white text-xs font-semibold rounded-lg hover:bg-[#2D6A4F] transition-colors"
                >
                  Visit →
                </a>
              ) : (
                <span className="flex-shrink-0 px-3 py-1.5 bg-gray-100 text-gray-400 text-xs font-semibold rounded-lg">
                  Not active
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex">
        <a href="/mosques" className="flex-1 py-3 flex flex-col items-center gap-0.5 text-[#1A3D2B]">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
            <circle cx="12" cy="11" r="3"/>
          </svg>
          <span className="text-[10px] font-semibold">Find mosques</span>
        </a>
        <a href="/" className="flex-1 py-3 flex flex-col items-center gap-0.5 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
          </svg>
          <span className="text-[10px] font-semibold">My Mosque</span>
        </a>
        <a href="/ramadan" className="flex-1 py-3 flex flex-col items-center gap-0.5 text-gray-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10a8 8 0 008-8 6 6 0 01-6-6 4 4 0 00-4-4z"/>
          </svg>
          <span className="text-[10px] font-semibold">Ramadan</span>
        </a>
      </div>
    </div>
  )
}
