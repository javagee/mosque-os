'use client'

import { useState } from 'react'
import Link from 'next/link'

const MOCK_HALAQAHS = [
  {
    id: 'seed_0',
    name: 'Fiqh Ibadah',
    subject: 'Islamic Jurisprudence',
    schedule: 'Every Saturday 9:00am',
    venue: 'Dewan Utama',
    level: 'Foundational',
    learners: [
      { id: 'l1', name: 'Ahmad Faris' },
      { id: 'l2', name: 'Nurul Ain' },
      { id: 'l3', name: 'Zulfikri Hassan' },
    ],
    materials: [
      { id: 'm1', title: 'Week 1: Pillars of Islam', type: 'notes' },
      { id: 'm2', title: 'Week 2: Purity & Wudu', type: 'notes' },
    ],
  },
]

type AttendanceRecord = Record<string, boolean>

export default function EducatorPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [attendance, setAttendance] = useState<AttendanceRecord>({})
  const [attendanceSaved, setAttendanceSaved] = useState(false)
  const [matTitle, setMatTitle] = useState('')
  const [materials, setMaterials] = useState(MOCK_HALAQAHS[0].materials)

  const halaqah = MOCK_HALAQAHS.find(h => h.id === selectedId) ?? MOCK_HALAQAHS[0]
  const today = new Date().toLocaleDateString('en-SG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  function toggleAttendance(id: string) {
    setAttendance(prev => ({ ...prev, [id]: !prev[id] }))
    setAttendanceSaved(false)
  }

  function saveAttendance() {
    setAttendanceSaved(true)
  }

  function addMaterial(e: React.FormEvent) {
    e.preventDefault()
    if (!matTitle.trim()) return
    setMaterials(prev => [...prev, { id: `m_${Date.now()}`, title: matTitle, type: 'notes' }])
    setMatTitle('')
  }

  return (
    <div className="min-h-screen bg-[#F0F4F3]">
      {/* Header */}
      <div className="bg-[#1A3D2B] text-white px-5 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <div className="text-[10px] text-[#C9A84C] font-semibold uppercase tracking-widest">Al-Lawh · Educator Portal</div>
            <div className="font-bold mt-0.5">Ustaz Muhammad Selamat</div>
          </div>
          <Link href="/admin/lawh" className="text-xs text-green-300/60 hover:text-white">Admin ↗</Link>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">

        {/* Class selector */}
        <div>
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">My Classes</div>
          <div className="space-y-2">
            {MOCK_HALAQAHS.map(h => (
              <button
                key={h.id}
                onClick={() => setSelectedId(h.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${(selectedId === h.id || (!selectedId && MOCK_HALAQAHS[0].id === h.id)) ? 'bg-[#1A3D2B] text-white border-transparent' : 'bg-white border-gray-100 hover:border-[#1A3D2B]/20'}`}
              >
                <div className="font-semibold">{h.name}</div>
                <div className="text-xs opacity-70 mt-0.5">{h.schedule} · {h.venue}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Attendance */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-semibold text-[#1A3D2B]">Attendance</h2>
            {attendanceSaved && <span className="text-xs text-emerald-600 font-semibold">✓ Saved</span>}
          </div>
          <p className="text-xs text-gray-400 mb-4">{today}</p>
          <div className="space-y-2 mb-4">
            {halaqah.learners.map(l => (
              <label key={l.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors">
                <input
                  type="checkbox"
                  checked={!!attendance[l.id]}
                  onChange={() => toggleAttendance(l.id)}
                  className="w-4 h-4 accent-[#1A3D2B]"
                />
                <span className="text-sm font-medium text-gray-800">{l.name}</span>
                <span className="ml-auto text-xs font-medium">{attendance[l.id] ? '✅ Present' : '—'}</span>
              </label>
            ))}
          </div>
          <button
            onClick={saveAttendance}
            className="w-full py-2.5 bg-[#1A3D2B] text-white rounded-xl text-sm font-semibold hover:bg-[#1A3D2B]/90 transition-colors"
          >
            Save Attendance
          </button>
        </div>

        {/* Materials */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100">
          <h2 className="font-semibold text-[#1A3D2B] mb-4">Class Materials</h2>
          <div className="space-y-2 mb-4">
            {materials.map((m, i) => (
              <div key={m.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                <div className="w-7 h-7 rounded-lg bg-[#1A3D2B]/10 flex items-center justify-center text-[#1A3D2B] text-xs font-bold">{i + 1}</div>
                <span className="text-sm text-gray-700">{m.title}</span>
                <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-medium">{m.type}</span>
              </div>
            ))}
          </div>
          <form onSubmit={addMaterial} className="flex gap-2">
            <input
              value={matTitle}
              onChange={e => setMatTitle(e.target.value)}
              placeholder="Add material title…"
              className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30"
            />
            <button type="submit" className="px-4 py-2 bg-[#1A3D2B] text-white rounded-xl text-sm font-semibold">Add</button>
          </form>
        </div>

      </div>
    </div>
  )
}
