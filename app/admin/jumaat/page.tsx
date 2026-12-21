import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import AdminSidebarLayout from '@/components/admin/AdminSidebarLayout'
import JumaatAdminConfig from './JumaatAdminConfig'
import {
  getBoardConfig, getPeriodSlots, getBoardPeriodSummary,
  getUpcomingFridays, cycleForDate,
} from '@/lib/board-store'

export const dynamic = 'force-dynamic'

export default async function JumaatAdminPage() {
  const jar = await cookies()
  if (!jar.get('admin_auth')?.value) redirect('/admin/login')

  const year = String(new Date().getFullYear())
  const config = await getBoardConfig('jumaat', year)

  // Load next 12 Fridays + 4 past Fridays for pending verifications
  const upcoming = getUpcomingFridays(12)
  const past: string[] = []
  for (let i = 1; i <= 4; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i * 7)
    // Find the most recent Friday before today
    const day = d.getDay()
    d.setDate(d.getDate() - ((day + 2) % 7)) // go back to Friday
    const iso = d.toISOString().slice(0, 10)
    if (!past.includes(iso)) past.push(iso)
  }
  const allDates = [...past.reverse(), ...upcoming]

  const summaries = await Promise.all(
    allDates.map(async date => {
      const cycle = cycleForDate(date)
      const cfg = cycle === year ? config : await getBoardConfig('jumaat', cycle)
      return getBoardPeriodSummary('jumaat', cycle, date, cfg)
    })
  )

  // Collect all CLAIMED_PENDING slots for the pending panel
  const pendingSlots = (await Promise.all(
    allDates.map(async date => {
      const cycle = cycleForDate(date)
      const slots = await getPeriodSlots('jumaat', cycle, date)
      return slots.filter(s => s.status === 'CLAIMED_PENDING')
    })
  )).flat()

  // Slots by period for the grid
  const slotsByPeriod = Object.fromEntries(
    await Promise.all(
      allDates.map(async date => {
        const cycle = cycleForDate(date)
        const slots = await getPeriodSlots('jumaat', cycle, date)
        return [date, slots] as const
      })
    )
  )

  return (
    <AdminSidebarLayout>
      <JumaatAdminConfig
        config={config}
        summaries={summaries}
        pendingSlots={pendingSlots}
        slotsByPeriod={slotsByPeriod}
        upcomingFridays={upcoming}
      />
    </AdminSidebarLayout>
  )
}
