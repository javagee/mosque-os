import { NextRequest, NextResponse } from 'next/server'
import { expireHeldSlots } from '@/lib/ramadan-store'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const year = new Date().getFullYear()
  const released = await expireHeldSlots(year)
  console.log(`[cron] expireHeldSlots ${year}: released ${released}`)
  return NextResponse.json({ ok: true, released, year })
}
