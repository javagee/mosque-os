import { NextRequest, NextResponse } from 'next/server'
import { expireHeldBoardSlots, getUpcomingFridays } from '@/lib/board-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const year = String(new Date().getFullYear())
  // Check the next 12 Fridays for held slots to expire
  const periods = getUpcomingFridays(12)
  const released = await expireHeldBoardSlots('jumaat', year, periods)
  console.log(`[cron] expireHeldBoardSlots jumaat ${year}: released ${released}`)
  return NextResponse.json({ ok: true, released, board_id: 'jumaat', cycle: year })
}
