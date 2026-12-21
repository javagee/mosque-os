import { NextRequest, NextResponse } from 'next/server'
import { findBoardSlot, holdBoardSlotAtomic } from '@/lib/board-store'

export const dynamic = 'force-dynamic'

function generateHoldToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let t = ''
  for (let i = 0; i < 32; i++) t += chars[Math.floor(Math.random() * chars.length)]
  return t
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ slotId: string }> }) {
  const { slotId } = await params
  const slot = await findBoardSlot('jumaat', slotId)
  if (!slot) return NextResponse.json({ error: 'Slot not found' }, { status: 404 })

  const holdToken = generateHoldToken()
  const result = await holdBoardSlotAtomic('jumaat', slot.cycle, slotId, holdToken)
  if (!result) return NextResponse.json({ error: 'Slot is no longer available' }, { status: 409 })

  return NextResponse.json({
    slot_id: slotId,
    hold_token: result.holdToken,
    expires_at: result.expiresAt,
    amount: slot.amount,
    period: slot.period,
    activity: slot.activity,
  })
}
