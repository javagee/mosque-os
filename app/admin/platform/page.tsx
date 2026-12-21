export const dynamic = 'force-dynamic'

import AdminSidebarLayout from '@/components/admin/AdminSidebarLayout'

const COUNTRIES = [
  { code: 'SG', name: 'Singapore', currency: 'SGD', mosques: 71, flag: '🇸🇬', active: true },
  { code: 'MY', name: 'Malaysia', currency: 'MYR', mosques: 5, flag: '🇲🇾', active: true },
  { code: 'ID', name: 'Indonesia', currency: 'IDR', mosques: 3, flag: '🇮🇩', active: true },
  { code: 'BN', name: 'Brunei', currency: 'BND', mosques: 2, flag: '🇧🇳', active: false },
  { code: 'JO', name: 'Jordan', currency: 'JOD', mosques: 1, flag: '🇯🇴', active: false },
  { code: 'KH', name: 'Cambodia', currency: 'KHR', mosques: 1, flag: '🇰🇭', active: false },
]

const SOLUTIONS = [
  { id: 'finance', label: 'Finance & Donations', desc: 'Zakat, Sadaqah, Campaigns, Waqf, PayNow', active: true, color: 'emerald' },
  { id: 'events', label: 'Events & Facilities', desc: 'Room booking, event registration, Halal catering', active: true, color: 'emerald' },
  { id: 'ramadan', label: 'Ramadan Board', desc: 'Night sponsorships, Iftar, Sahur coordination', active: true, color: 'emerald' },
  { id: 'lawh', label: 'Al-Lawh LMS', desc: 'Halaqah management, attendance, materials', active: true, color: 'emerald' },
  { id: 'qurbani', label: 'Qurbani', desc: 'Animal slaughter coordination & distribution', active: false, color: 'gray' },
  { id: 'jemaah', label: 'Jemaah Management', desc: 'Member registry, prayer tracking', active: false, color: 'gray' },
]

const SALES_ACCESS = [
  {
    name: 'Ustaz Muhammad Selamat',
    email: 'muhammad.selamat@imara.sg',
    role: 'Regional Sales Manager',
    region: 'Singapore',
    orgs: ['Masjid Khalid', 'Masjid Sultan', 'Masjid Al-Istiqamah'],
    since: 'Dec 2024',
  },
]

export default function PlatformPage() {
  return (
    <AdminSidebarLayout mosqueName="IMARA">
      <div className="p-6 max-w-6xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold text-[#C9A84C] uppercase tracking-widest">Global Super Admin</span>
            </div>
            <h1 className="text-2xl font-bold text-[#1A3D2B]">IMARA Platform</h1>
            <p className="text-sm text-gray-500 mt-1">Multi-country mosque management infrastructure</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-[#1A3D2B]">83</div>
            <div className="text-xs text-gray-500">Active Mosques</div>
          </div>
        </div>

        {/* Country Profiles */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Country Profiles</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {COUNTRIES.map(c => (
              <div key={c.code} className={`bg-white rounded-2xl p-4 border ${c.active ? 'border-[#1A3D2B]/15' : 'border-gray-100 opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl">{c.flag}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${c.active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-400'}`}>
                    {c.active ? 'LIVE' : 'PENDING'}
                  </span>
                </div>
                <div className="font-bold text-[#1A3D2B] text-sm">{c.code} · {c.name}</div>
                <div className="text-xs text-gray-500 mt-0.5">{c.currency} · {c.mosques} mosque{c.mosques !== 1 ? 's' : ''}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Organisation Account */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Organisation Account</h2>
          <div className="bg-white rounded-2xl p-5 border border-[#1A3D2B]/15">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-[#1A3D2B] flex items-center justify-center text-white font-bold text-sm">MK</div>
                  <div>
                    <div className="font-bold text-[#1A3D2B]">Masjid Khalid</div>
                    <div className="text-xs text-gray-500">Singapore · Standard Plan · Since Jan 2024</div>
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">ACTIVE</span>
            </div>

            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Solution Portfolio</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {SOLUTIONS.map(s => (
                <div key={s.id} className={`flex items-start gap-3 p-3 rounded-xl ${s.active ? 'bg-emerald-50 border border-emerald-100' : 'bg-gray-50 border border-gray-100'}`}>
                  <div className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${s.active ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                    {s.active && (
                      <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <div>
                    <div className={`text-sm font-semibold ${s.active ? 'text-[#1A3D2B]' : 'text-gray-400'}`}>{s.label}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sales Access */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Sales Access</h2>
          <div className="space-y-3">
            {SALES_ACCESS.map(s => (
              <div key={s.email} className="bg-white rounded-2xl p-5 border border-[#1A3D2B]/15">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#C9A84C]/20 flex items-center justify-center font-bold text-[#C9A84C] text-sm flex-shrink-0">
                      {s.name.split(' ').map(w => w[0]).slice(0, 2).join('')}
                    </div>
                    <div>
                      <div className="font-semibold text-[#1A3D2B]">{s.name}</div>
                      <div className="text-xs text-gray-500">{s.role} · {s.region} · Since {s.since}</div>
                      <div className="text-xs text-gray-400">{s.email}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-blue-100 text-blue-700">SALES</span>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="text-xs text-gray-500 mb-2">Assigned Organisations</div>
                  <div className="flex flex-wrap gap-2">
                    {s.orgs.map(o => (
                      <span key={o} className="text-xs px-2.5 py-1 bg-[#1A3D2B]/8 text-[#1A3D2B] rounded-lg font-medium">{o}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Platform Stats */}
        <section>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Countries', value: '6', sub: '3 live' },
              { label: 'Mosques', value: '83', sub: 'across SG/MY/ID' },
              { label: 'Solutions', value: '4', sub: 'active at MK' },
              { label: 'Platform Uptime', value: '99.9%', sub: 'last 30 days' },
            ].map(stat => (
              <div key={stat.label} className="bg-white rounded-2xl p-4 border border-gray-100 text-center">
                <div className="text-2xl font-bold text-[#1A3D2B]">{stat.value}</div>
                <div className="text-xs font-medium text-gray-700 mt-0.5">{stat.label}</div>
                <div className="text-[11px] text-gray-400">{stat.sub}</div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </AdminSidebarLayout>
  )
}
