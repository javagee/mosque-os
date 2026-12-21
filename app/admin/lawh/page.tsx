'use client'

import AdminSidebarLayout from '@/components/admin/AdminSidebarLayout'
import { useEffect, useState } from 'react'
import type { Halaqah } from '@/lib/lawh-store'

const LEVELS = ['Halaqah', 'Foundational', 'Madrasah', 'Advanced'] as const

const SEED_HALAQAH: Partial<Halaqah>[] = [
  { name: 'Fiqh Ibadah', subject: 'Islamic Jurisprudence', ustaz: 'Ustaz Muhammad Selamat', schedule: 'Every Saturday 9:00am', venue: 'Dewan Utama', level: 'Foundational', learners: [
    { id: 'l1', name: 'Ahmad Faris', email: 'ahmad@example.com', enrolled_at: '2024-01-10T00:00:00Z' },
    { id: 'l2', name: 'Nurul Ain', email: 'nurul@example.com', enrolled_at: '2024-01-10T00:00:00Z' },
    { id: 'l3', name: 'Zulfikri Hassan', email: 'zul@example.com', enrolled_at: '2024-01-10T00:00:00Z' },
  ] },
  { name: 'Sirah Nabawiyyah', subject: 'Prophetic Biography', ustaz: 'Ustaz Hisham Abdullah', schedule: 'Every Sunday 10:30am', venue: 'Bilik Al-Hikmah', level: 'Halaqah', learners: [
    { id: 'l4', name: 'Maryam Zulkifli', email: 'maryam@example.com', enrolled_at: '2024-02-05T00:00:00Z' },
    { id: 'l5', name: 'Hafiz Rahman', email: 'hafiz@example.com', enrolled_at: '2024-02-05T00:00:00Z' },
  ] },
  { name: 'Tajweed Al-Quran', subject: 'Quran Recitation', ustaz: 'Ustaz Farouk Ismail', schedule: 'Mon & Wed 8:00pm', venue: 'Musolla Annex', level: 'Foundational', learners: [
    { id: 'l6', name: 'Siti Hajar', email: 'siti@example.com', enrolled_at: '2024-03-01T00:00:00Z' },
    { id: 'l7', name: 'Rasyid Omar', email: 'rasyid@example.com', enrolled_at: '2024-03-01T00:00:00Z' },
    { id: 'l8', name: 'Fatin Liyana', email: 'fatin@example.com', enrolled_at: '2024-03-01T00:00:00Z' },
    { id: 'l9', name: 'Irfan Khalil', email: 'irfan@example.com', enrolled_at: '2024-03-15T00:00:00Z' },
  ] },
]

export default function LawhAdminPage() {
  const [halaqahs, setHalaqahs] = useState<Halaqah[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({ name: '', subject: '', ustaz: '', schedule: '', venue: '', level: 'Halaqah' as typeof LEVELS[number] })
  const [selected, setSelected] = useState<Halaqah | null>(null)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/lawh')
      const data = await res.json()
      if (Array.isArray(data) && data.length > 0) {
        setHalaqahs(data)
      } else {
        // Seed with demo data for the POC
        setHalaqahs(SEED_HALAQAH.map((h, i) => ({
          id: `seed_${i}`,
          name: h.name!,
          subject: h.subject!,
          ustaz: h.ustaz!,
          schedule: h.schedule!,
          venue: h.venue!,
          level: h.level!,
          learners: h.learners!,
          materials: [],
          attendance: [],
          created_at: '2024-01-01T00:00:00Z',
          active: true,
        })))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch('/api/admin/lawh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const h = await res.json()
      setHalaqahs(prev => [h, ...prev])
      setShowForm(false)
      setForm({ name: '', subject: '', ustaz: '', schedule: '', venue: '', level: 'Halaqah' })
    } finally {
      setSubmitting(false)
    }
  }

  if (selected) return <HalaqahDetail halaqah={selected} onBack={() => setSelected(null)} />

  return (
    <AdminSidebarLayout mosqueName="Masjid Khalid">
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#C9A84C] uppercase tracking-widest mb-1">Education</div>
            <h1 className="text-2xl font-bold text-[#1A3D2B]">Al-Lawh LMS</h1>
            <p className="text-sm text-gray-500 mt-1">Islamic Learning Management System</p>
          </div>
          <button
            onClick={() => setShowForm(v => !v)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#1A3D2B] text-white rounded-xl text-sm font-semibold hover:bg-[#1A3D2B]/90 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Halaqah
          </button>
        </div>

        {showForm && (
          <form onSubmit={create} className="bg-white rounded-2xl p-5 border border-[#1A3D2B]/15 space-y-4">
            <h2 className="font-semibold text-[#1A3D2B]">Create Halaqah</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {([
                ['name', 'Class Name', 'e.g. Fiqh Ibadah'],
                ['subject', 'Subject', 'e.g. Islamic Jurisprudence'],
                ['ustaz', 'Ustaz / Educator', 'e.g. Ustaz Ahmad'],
                ['schedule', 'Schedule', 'e.g. Every Saturday 9am'],
                ['venue', 'Venue', 'e.g. Dewan Utama'],
              ] as [keyof typeof form, string, string][]).map(([k, label, placeholder]) => (
                <div key={k}>
                  <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">{label}</label>
                  <input
                    required
                    value={form[k]}
                    onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
                    placeholder={placeholder}
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30"
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Level</label>
                <select
                  value={form.level}
                  onChange={e => setForm(f => ({ ...f, level: e.target.value as typeof LEVELS[number] }))}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30"
                >
                  {LEVELS.map(l => <option key={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={submitting} className="px-5 py-2.5 bg-[#1A3D2B] text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                {submitting ? 'Creating…' : 'Create Halaqah'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 text-gray-500 rounded-xl text-sm hover:bg-gray-100">
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Active Classes', value: halaqahs.length },
            { label: 'Total Learners', value: halaqahs.reduce((acc, h) => acc + h.learners.length, 0) },
            { label: 'Educators', value: new Set(halaqahs.map(h => h.ustaz)).size },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl p-4 border border-gray-100 text-center">
              <div className="text-2xl font-bold text-[#1A3D2B]">{s.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Halaqah list */}
        {loading ? (
          <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
        ) : (
          <div className="space-y-3">
            {halaqahs.map(h => (
              <button
                key={h.id}
                onClick={() => setSelected(h)}
                className="w-full text-left bg-white rounded-2xl p-5 border border-gray-100 hover:border-[#1A3D2B]/30 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#1A3D2B]">{h.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#1A3D2B]/8 text-[#1A3D2B] font-medium">{h.level}</span>
                    </div>
                    <div className="text-sm text-gray-500 mt-0.5">{h.subject}</div>
                    <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-400">
                      <span>👤 {h.ustaz}</span>
                      <span>🕐 {h.schedule}</span>
                      <span>📍 {h.venue}</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <div className="text-lg font-bold text-[#1A3D2B]">{h.learners.length}</div>
                    <div className="text-[10px] text-gray-400">learners</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </AdminSidebarLayout>
  )
}

function HalaqahDetail({ halaqah, onBack }: { halaqah: Halaqah; onBack: () => void }) {
  const [enrollName, setEnrollName] = useState('')
  const [enrollEmail, setEnrollEmail] = useState('')
  const [learners, setLearners] = useState(halaqah.learners)

  function enroll(e: React.FormEvent) {
    e.preventDefault()
    if (!enrollName.trim()) return
    setLearners(prev => [...prev, { id: `l_${Date.now()}`, name: enrollName, email: enrollEmail, enrolled_at: new Date().toISOString() }])
    setEnrollName('')
    setEnrollEmail('')
  }

  return (
    <AdminSidebarLayout mosqueName="Masjid Khalid">
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#1A3D2B] transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          All Classes
        </button>

        <div className="bg-white rounded-2xl p-5 border border-[#1A3D2B]/15">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-[#1A3D2B]">{halaqah.name}</h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">{halaqah.level}</span>
              </div>
              <p className="text-sm text-gray-500 mt-0.5">{halaqah.subject}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-gray-100">
            <div><div className="text-[10px] text-gray-400 uppercase tracking-wide">Educator</div><div className="text-sm font-medium text-[#1A3D2B] mt-0.5">{halaqah.ustaz}</div></div>
            <div><div className="text-[10px] text-gray-400 uppercase tracking-wide">Schedule</div><div className="text-sm font-medium text-[#1A3D2B] mt-0.5">{halaqah.schedule}</div></div>
            <div><div className="text-[10px] text-gray-400 uppercase tracking-wide">Venue</div><div className="text-sm font-medium text-[#1A3D2B] mt-0.5">{halaqah.venue}</div></div>
          </div>
        </div>

        {/* Enrol learner */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100">
          <h2 className="font-semibold text-[#1A3D2B] mb-3">Roster ({learners.length} learners)</h2>
          <form onSubmit={enroll} className="flex gap-2 mb-4">
            <input
              value={enrollName}
              onChange={e => setEnrollName(e.target.value)}
              placeholder="Learner name"
              className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30"
            />
            <input
              value={enrollEmail}
              onChange={e => setEnrollEmail(e.target.value)}
              placeholder="Email (optional)"
              type="email"
              className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A3D2B]/30"
            />
            <button type="submit" className="px-4 py-2 bg-[#1A3D2B] text-white rounded-xl text-sm font-semibold">Enrol</button>
          </form>
          <div className="space-y-2">
            {learners.length === 0 && <p className="text-sm text-gray-400 py-4 text-center">No learners enrolled yet</p>}
            {learners.map((l, i) => (
              <div key={l.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                <div className="w-7 h-7 rounded-full bg-[#1A3D2B]/10 flex items-center justify-center text-[#1A3D2B] font-bold text-xs flex-shrink-0">{i + 1}</div>
                <div>
                  <div className="text-sm font-medium text-gray-800">{l.name}</div>
                  {l.email && <div className="text-xs text-gray-400">{l.email}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminSidebarLayout>
  )
}
