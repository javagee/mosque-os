'use client'

import { useState } from 'react'

const MOCK_ENROLLED = [
  {
    id: 'seed_0',
    name: 'Fiqh Ibadah',
    subject: 'Islamic Jurisprudence',
    ustaz: 'Ustaz Muhammad Selamat',
    schedule: 'Every Saturday 9:00am',
    venue: 'Dewan Utama',
    level: 'Foundational',
    nextClass: 'Saturday, 28 Dec 2026',
    materials: [
      { id: 'm1', title: 'Week 1: Pillars of Islam', type: 'notes', desc: 'Introduction to the five pillars and their significance.' },
      { id: 'm2', title: 'Week 2: Purity & Wudu', type: 'notes', desc: 'Conditions and rulings of purification before prayer.' },
      { id: 'm3', title: 'Week 3 Recording', type: 'audio', desc: 'Audio recording of the class session on Solat.' },
    ],
    attendance: [
      { date: 'Sat 7 Dec', present: true },
      { date: 'Sat 14 Dec', present: true },
      { date: 'Sat 21 Dec', present: false },
    ],
  },
  {
    id: 'seed_2',
    name: 'Tajweed Al-Quran',
    subject: 'Quran Recitation',
    ustaz: 'Ustaz Farouk Ismail',
    schedule: 'Mon & Wed 8:00pm',
    venue: 'Musolla Annex',
    level: 'Foundational',
    nextClass: 'Monday, 23 Dec 2026',
    materials: [
      { id: 'm4', title: 'Makharij al-Huruf Chart', type: 'notes', desc: 'Reference chart for letter articulation points.' },
    ],
    attendance: [
      { date: 'Mon 9 Dec', present: true },
      { date: 'Wed 11 Dec', present: false },
      { date: 'Mon 16 Dec', present: true },
    ],
  },
]

export default function LearnerPortal() {
  const [selected, setSelected] = useState(MOCK_ENROLLED[0])

  const present = selected.attendance.filter(a => a.present).length
  const total = selected.attendance.length
  const pct = total ? Math.round((present / total) * 100) : 0

  return (
    <div className="min-h-screen bg-[#F0F4F3]">
      {/* Header */}
      <div className="bg-[#1A3D2B] text-white px-5 py-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-[10px] text-[#C9A84C] font-semibold uppercase tracking-widest">Al-Lawh · Learner Portal</div>
          <div className="font-bold mt-0.5">Ahmad Faris</div>
          <div className="text-xs text-green-300/60 mt-0.5">Masjid Khalid</div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">

        {/* Enrolled classes */}
        <div>
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">My Classes ({MOCK_ENROLLED.length})</div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {MOCK_ENROLLED.map(h => (
              <button
                key={h.id}
                onClick={() => setSelected(h)}
                className={`flex-shrink-0 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border ${selected.id === h.id ? 'bg-[#1A3D2B] text-white border-transparent' : 'bg-white text-gray-600 border-gray-200 hover:border-[#1A3D2B]/30'}`}
              >
                {h.name}
              </button>
            ))}
          </div>
        </div>

        {/* Class info card */}
        <div className="bg-white rounded-2xl p-5 border border-[#1A3D2B]/15">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#1A3D2B]/8 text-[#1A3D2B] font-semibold">{selected.level}</span>
              <h1 className="text-xl font-bold text-[#1A3D2B] mt-1">{selected.name}</h1>
              <p className="text-sm text-gray-500">{selected.subject}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100 text-sm">
            <div>
              <div className="text-[10px] text-gray-400 uppercase tracking-wide">Educator</div>
              <div className="font-medium text-gray-800 mt-0.5">{selected.ustaz}</div>
            </div>
            <div>
              <div className="text-[10px] text-gray-400 uppercase tracking-wide">Schedule</div>
              <div className="font-medium text-gray-800 mt-0.5">{selected.schedule}</div>
            </div>
            <div>
              <div className="text-[10px] text-gray-400 uppercase tracking-wide">Venue</div>
              <div className="font-medium text-gray-800 mt-0.5">{selected.venue}</div>
            </div>
            <div>
              <div className="text-[10px] text-gray-400 uppercase tracking-wide">Next Class</div>
              <div className="font-medium text-emerald-700 mt-0.5">{selected.nextClass}</div>
            </div>
          </div>
        </div>

        {/* Attendance summary */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[#1A3D2B]">My Attendance</h2>
            <span className={`text-sm font-bold ${pct >= 70 ? 'text-emerald-600' : 'text-amber-600'}`}>{pct}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
            <div className={`h-2 rounded-full ${pct >= 70 ? 'bg-emerald-500' : 'bg-amber-400'}`} style={{ width: `${pct}%` }} />
          </div>
          <div className="space-y-2">
            {selected.attendance.map((a, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50">
                <span className="text-sm text-gray-600">{a.date}</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${a.present ? 'bg-emerald-100 text-emerald-700' : 'bg-red-50 text-red-500'}`}>
                  {a.present ? 'Present' : 'Absent'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Materials */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100">
          <h2 className="font-semibold text-[#1A3D2B] mb-4">Class Materials</h2>
          <div className="space-y-3">
            {selected.materials.map(m => (
              <div key={m.id} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${m.type === 'audio' ? 'bg-purple-100' : 'bg-blue-50'}`}>
                  {m.type === 'audio' ? (
                    <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
                  ) : (
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  )}
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-800">{m.title}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{m.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
