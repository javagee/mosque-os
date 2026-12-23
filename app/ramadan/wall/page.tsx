import Link from 'next/link'
import { getRamadanConfig, getAllRamadanNights, getNightSlots } from '@/lib/ramadan-store'

export const dynamic = 'force-dynamic'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

export default async function DonorWallPage({ searchParams }: { searchParams: Promise<{ mosque?: string }> }) {
  const { mosque } = await searchParams
  const tenantId = mosque && mosque !== '__main__' ? mosque : null
  const year = new Date().getFullYear()
  const [config, nights, ...allNightSlots] = await Promise.all([
    getRamadanConfig(year, tenantId),
    getAllRamadanNights(year, tenantId),
    ...Array.from({ length: 30 }, (_, i) => getNightSlots(year, i + 1, tenantId)),
  ])

  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'

  // Build combined sponsor list per night: confirmed legacy sponsors + sponsored slots
  const nightEntries = nights.map((night, i) => {
    const slots = (allNightSlots[i] ?? []).filter(s => s.status === 'SPONSORED')
    const legacySponsors = night.sponsors.filter(s => s.status === 'confirmed')
    const hasActivity = slots.length > 0 || legacySponsors.length > 0
    return { night, slots, legacySponsors, hasActivity }
  }).filter(e => e.hasActivity)

  const totalSponsors =
    nightEntries.reduce((s, e) => s + e.slots.filter(sl => !sl.donor_anonymous).length + e.legacySponsors.filter(sp => !sp.anonymous).length, 0)

  return (
    <main className="min-h-screen bg-[#F0F4F3]">
      <div className="bg-[#1A3D2B] px-4 py-8 text-center">
        <p className="text-[#C9A84C] font-semibold text-sm mb-1">{mosqueName}</p>
        <h1 className="text-2xl font-bold text-white">Ramadan Donor Wall</h1>
        {config.hijri_month && <p className="text-white/50 text-sm mt-1">{config.hijri_month}</p>}
        <p className="text-white/40 text-xs mt-2">{totalSponsors} named sponsor{totalSponsors !== 1 ? 's' : ''} this Ramadan</p>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="mb-4 flex items-center justify-between">
          <Link href={mosque ? `/ramadan?mosque=${mosque}` : '/ramadan'} className="text-sm text-[#1A3D2B] font-semibold hover:underline">← Back to board</Link>
        </div>

        {nightEntries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center">
            <p className="text-gray-400 text-sm">No confirmed sponsors yet. Be the first!</p>
            <Link href="/ramadan" className="inline-block mt-4 px-5 py-2.5 bg-[#1A3D2B] text-white text-sm font-semibold rounded-xl hover:bg-[#2D6A4F] transition-colors">
              Sponsor a night
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {nightEntries.map(({ night, slots, legacySponsors }) => (
              <div key={night.night} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="bg-[#1A3D2B]/5 px-5 py-3 flex items-center justify-between">
                  <h2 className="font-bold text-[#1A3D2B] text-sm">Night {night.night}</h2>
                  <span className="text-xs text-gray-400">{sgd(night.raised)} raised</span>
                </div>
                <div className="divide-y divide-gray-50">
                  {slots.map(slot => (
                    <div key={slot.id} className="flex items-center gap-3 px-5 py-3">
                      <div className="w-8 h-8 rounded-full bg-[#1A3D2B]/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-[#1A3D2B]">
                          {slot.donor_anonymous || !slot.donor_name ? '?' : slot.donor_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">
                          {slot.donor_anonymous ? 'Anonymous' : slot.donor_name}
                        </p>
                        <p className="text-xs text-gray-400">{slot.meal_type.charAt(0) + slot.meal_type.slice(1).toLowerCase()}</p>
                      </div>
                      <span className="text-sm font-bold text-[#1A3D2B] flex-shrink-0">{sgd(slot.amount)}</span>
                    </div>
                  ))}
                  {legacySponsors.map(s => (
                    <div key={s.id} className="flex items-center gap-3 px-5 py-3">
                      <div className="w-8 h-8 rounded-full bg-[#1A3D2B]/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-[#1A3D2B]">
                          {s.anonymous ? '?' : s.donor_name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">
                          {s.anonymous ? 'Anonymous' : s.donor_name}
                        </p>
                        {s.message && <p className="text-xs text-gray-400 italic truncate">&ldquo;{s.message}&rdquo;</p>}
                      </div>
                      <span className="text-sm font-bold text-[#1A3D2B] flex-shrink-0">{sgd(s.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
