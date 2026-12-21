import { NextResponse } from 'next/server'
import {
  getBoardConfig, getBoardPeriodSummary, getUpcomingFridays, cycleForDate,
} from '@/lib/board-store'

export const dynamic = 'force-dynamic'

export async function GET() {
  const fridays = getUpcomingFridays(12)
  const year = String(new Date().getFullYear())
  const config = await getBoardConfig('jumaat', year)

  const summaries = await Promise.all(
    fridays.map(async date => {
      const cycle = cycleForDate(date)
      // If cycle differs from current year, get that cycle's config too
      const cfg = cycle === year ? config : await getBoardConfig('jumaat', cycle)
      return getBoardPeriodSummary('jumaat', cycle, date, cfg)
    })
  )

  return NextResponse.json({ config, fridays: summaries })
}
