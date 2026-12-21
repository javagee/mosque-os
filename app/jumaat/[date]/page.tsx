import { notFound } from 'next/navigation'
import {
  getBoardConfig, getPeriodSlots, getBoardPeriodSummary,
  cycleForDate, formatFridayDate,
} from '@/lib/board-store'
import JumaatDaySlotGrid from './JumaatDaySlotGrid'

export const dynamic = 'force-dynamic'

function sgd(cents: number) {
  return new Intl.NumberFormat('en-SG', { style: 'currency', currency: 'SGD', minimumFractionDigits: 0 }).format(cents / 100)
}

export default async function JumaatDayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound()

  const cycle = cycleForDate(date)
  const config = await getBoardConfig('jumaat', cycle)
  const slots = await getPeriodSlots('jumaat', cycle, date)
  const summary = await getBoardPeriodSummary('jumaat', cycle, date, config)
  const pct = Math.min(100, Math.round((summary.raised / summary.target) * 100))
  const mosqueName = process.env.NEXT_PUBLIC_MOSQUE_NAME ?? 'Our Mosque'

  return (
    <main className="min-h-screen bg-[#F0F4F3]">
      {/* Header */}
      <div className="bg-[#1A3D2B] px-4 py-6">
        <div className="max-w-lg mx-auto">
          <a href="/jumaat" className="text-[#C9A84C] text-sm font-semibold hover:underline">← Jumaat Board</a>
          <h1 className="text-xl font-bold text-white mt-2">{formatFridayDate(date)}</h1>
          <p className="text-white/60 text-sm mt-0.5">{mosqueName}</p>

          {/* Progress */}
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-white/80">{sgd(summary.raised)} raised</span>
              <span className="text-[#C9A84C] font-semibold">{sgd(summary.target)} target</span>
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C9A84C] rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-white/50 text-xs mt-1 text-right">{pct}% funded</p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        {slots.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
            <p className="text-gray-400 text-sm">No sponsorship slots have been configured for this Friday yet.</p>
            <p className="text-xs text-gray-300 mt-2">Check back closer to the date, or contact the mosque directly.</p>
          </div>
        ) : (
          <JumaatDaySlotGrid slots={slots} date={date} />
        )}

        <p className="text-center text-xs text-gray-400 pb-4">
          JazakAllah Khayran — your name will appear on the board once your payment is verified.
        </p>
      </div>
    </main>
  )
}
