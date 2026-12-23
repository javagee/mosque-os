import { NextRequest, NextResponse } from 'next/server'
import { createBoardSlot, cycleForDate } from '@/lib/board-store'
import type { BoardSlot, BoardActivity } from '@/lib/board-store'
import { getAdminTenantId } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

function isAuthed(req: NextRequest) {
  return !!req.cookies.get('admin_auth')?.value
}

function slotId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let id = ''
  for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)]
  return `JUM-${id}`
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ date: string }> }) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { date } = await params

  // Validate YYYY-MM-DD
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid date format' }, { status: 400 })
  }

  const { amount_cents, quantity, activity } = await req.json() as {
    amount_cents: number
    quantity: number
    activity?: BoardActivity
  }

  if (!amount_cents || amount_cents < 100 || !quantity || quantity < 1 || quantity > 100) {
    return NextResponse.json({ error: 'amount_cents and quantity are required' }, { status: 400 })
  }

  const tenantId = await getAdminTenantId()
  const cycle = cycleForDate(date)
  const created: string[] = []

  for (let i = 0; i < quantity; i++) {
    const slot: BoardSlot = {
      id: slotId(),
      board_id: 'jumaat',
      cycle,
      period: date,
      amount: amount_cents,
      activity: activity ?? 'JAMUAN',
      status: 'AVAILABLE',
    }
    await createBoardSlot(slot, tenantId)
    created.push(slot.id)
  }

  return NextResponse.json({ created: created.length, slot_ids: created }, { status: 201 })
}
