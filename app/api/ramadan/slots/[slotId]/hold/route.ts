import { NextRequest, NextResponse } from 'next/server'
import { getRamadanSlot, holdSlotAtomic } from '@/lib/ramadan-store'

export const dynamic = 'force-dynamic'

function generateHoldToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let t = ''
  for (let i = 0; i < 32; i++) t += chars[Math.floor(Math.random() * chars.length)]
  return t
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slotId: string }> }) {
  const { slotId } = await params
  const year = new Date().getFullYear()
  const body = await req.json().catch(() => ({})) as { mosque_id?: string }
  const mosqueId = body.mosque_id ?? null

  const slot = await getRamadanSlot(year, slotId, mosqueId)
  if (!slot) return NextResponse.json({ error: 'Slot not found' }, { status: 404 })

  // booking_cutoff is advisory only — admin can still accept walk-in sponsorships after cutoff

  const holdToken = generateHoldToken()
  const result = await holdSlotAtomic(year, slotId, holdToken, mosqueId)

  if (!result) {
    return NextResponse.json({ error: 'Slot is no longer available' }, { status: 409 })
  }

  return NextResponse.json({
    slot_id: slotId,
    hold_token: result.holdToken,
    expires_at: result.expiresAt,
    amount: slot.amount,
    night: slot.night,
    meal_type: slot.meal_type,
  })
}
