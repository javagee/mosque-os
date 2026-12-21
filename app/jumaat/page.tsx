import Link from 'next/link'
import {
  getBoardConfig, getBoardPeriodSummary, getUpcomingFridays,
  cycleForDate, formatFridayDate,
} from '@/lib/board-store'
import type { BoardPeriodSummary } from '@/lib/board-store'

export const dynamic = 'force-dynamic'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

function PeriodCard({ summary }: { summary: BoardPeriodSummary }) {
  const pct = Math.min(100, Math.round((summary.raised / summary.target) * 100))
  const isSponsored = summary.status === 'sponsored'
  const isPartial = summary.status === 'partial'

  return (
    <Link href={`/jumaat/${summary.period}`}>
      <div className={`rounded-2xl border p-4 flex flex-col gap-2 hover:shadow-md transition-shadow cursor-pointer ${
        isSponsored ? 'bg-[#1A3D2B] text-white border-[#1A3D2B]' :
        isPartial ? 'bg-amber-50 border-amber-300 text-gray-800' :
        'bg-white border-gray-200 text-gray-800'
      }`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className={`text-xs font-semibold ${isSponsored ? 'text-[#C9A84C]' : 'text-gray-400'}`}>
              Friday
            </p>
            <p className={`text-sm font-bold leading-tight ${isSponsored ? 'text-white' : 'text-[#1A3D2B]'}`}>
              {new Date(summary.period + 'T00:00:00').toLocaleDateString('en-SG', { day: 'numeric', month: 'short' })}
            </p>
          </div>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap ${
            isSponsored ? 'bg-[#C9A84C]/20 text-[#C9A84C]' :
            isPartial ? 'bg-amber-200 text-amber-800' :
            'bg-emerald-100 text-emerald-700'
          }`}>
            {isSponsored ? 'Sponsored' : isPartial ? 'Partial' : 'Open'}
          </span>
        </div>

        {/* Progress bar */}
        <div>
          <div className={`h-1.5 rounded-full overflow-hidden ${isSponsored ? 'bg-white/20' : 'bg-gray-100'}`}>
            <div
              className={`h-full rounded-full transition-all ${isSponsored ? 'bg-[#C9A84C]' : isPartial ? 'bg-amber-400' : 'bg-[#1A3D2B]'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <p className={`text-[10px] ${isSponsored ? 'text-white/60' : 'text-gray-400'}`}>
              {sgd(summary.raised)} raised
            </p>
            <p className={`text-[10px] ${isSponsored ? 'text-white/60' : 'text-gray-400'}`}>
              {pct}%
            </p>
          </div>
        </div>

        {summary.available_slots > 0 && !isSponsored && (
          <p className="text-[10px] text-emerald-600 font-semibold">{summary.available_slots} slots open</p>
        )}
      </div>
    </Link>
  )
}

export default async function JumaatBoardPage() {
  const year = String(new Date().getFullYear())
  const config = await getBoardConfig('jumaat', year)
  const fridays = getUpcomingFridays(12)

  const summaries = await Promise.all(
    fridays.map(async date => {
      const cycle = cycleForDate(date)
      const cfg = cycle === year ? config : await getBoardConfig('jumaat', cycle)
      return getBoardPeriodSummary('jumaat', cycle, date, cfg)
    })
  )

  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'
  const totalRaised = summaries.reduce((s, x) => s + x.raised, 0)
  const sponsoredCount = summaries.filter(x => x.status === 'sponsored').length

  return (
    <main className="min-h-screen bg-[#F0F4F3]">
      {/* Header */}
      <div className="bg-[#1A3D2B] px-4 py-8 text-center">
        <p className="text-[#C9A84C] font-semibold text-sm mb-1">{mosqueName}</p>
        <h1 className="text-2xl font-bold text-white">Jumaat Board</h1>
        <p className="text-white/60 text-sm mt-1">
          {config.label ?? 'Weekly Friday Sponsorship'}
        </p>
        <div className="flex justify-center gap-6 mt-4">
          <div className="text-center">
            <p className="text-[#C9A84C] text-xl font-bold">{sgd(totalRaised)}</p>
            <p className="text-white/50 text-xs mt-0.5">raised this period</p>
          </div>
          <div className="text-center">
            <p className="text-[#C9A84C] text-xl font-bold">{sponsoredCount}</p>
            <p className="text-white/50 text-xs mt-0.5">fully sponsored</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <p className="text-xs text-gray-400 mb-4 text-center">Select a Friday to sponsor Jamuan Jumaat, Nasi Amal, or other activities.</p>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {summaries.map(s => <PeriodCard key={s.period} summary={s} />)}
        </div>

        <p className="text-xs text-gray-400 text-center mt-8">
          JazakAllah Khayran for supporting the Friday congregation.
        </p>
      </div>
    </main>
  )
}
