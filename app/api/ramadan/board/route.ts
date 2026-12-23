import { NextRequest, NextResponse } from 'next/server'
import { getRamadanConfig, getAllRamadanNights, getNightSlots } from '@/lib/ramadan-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const mosque = req.nextUrl.searchParams.get('mosque')
  const tenantId = mosque && mosque !== '__main__' ? mosque : null
  const year = new Date().getFullYear()
  const [config, nights, ...allNightSlots] = await Promise.all([
    getRamadanConfig(year, tenantId),
    getAllRamadanNights(year, tenantId),
    ...Array.from({ length: 30 }, (_, i) => getNightSlots(year, i + 1, tenantId)),
  ])

  // Compact slot summary per night for the TV display
  const slotSummary: Record<number, { total: number; sponsored: number; held: number; available: number; amount: number }> = {}
  allNightSlots.forEach((nightSlots, i) => {
    const slots = nightSlots as Awaited<ReturnType<typeof getNightSlots>>
    if (slots.length) {
      slotSummary[i + 1] = {
        total: slots.length,
        sponsored: slots.filter(s => s.status === 'SPONSORED').length,
        held: slots.filter(s => s.status === 'HELD' || s.status === 'CLAIMED_PENDING').length,
        available: slots.filter(s => s.status === 'AVAILABLE').length,
        amount: slots[0]?.amount ?? 0,
      }
    }
  })

  // Recent named slot sponsors for TV donor wall
  const recentSlotSponsors = allNightSlots
    .flatMap((nightSlots, i) => {
      const slots = nightSlots as Awaited<ReturnType<typeof getNightSlots>>
      return slots
        .filter(s => s.status === 'SPONSORED' && !s.donor_anonymous && s.donor_name)
        .map(s => ({ name: s.donor_name!, night: i + 1, t: s.sponsored_at ?? '' }))
    })
    .sort((a, b) => b.t.localeCompare(a.t))
    .slice(0, 10)
    .map(({ name, night }) => ({ name, night }))

  return NextResponse.json({ config, nights, slotSummary, recentSlotSponsors })
}
