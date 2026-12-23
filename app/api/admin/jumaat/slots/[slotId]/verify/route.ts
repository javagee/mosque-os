import { NextRequest, NextResponse } from 'next/server'
import { findBoardSlot, verifyBoardSlot, appendBoardAuditEvent } from '@/lib/board-store'
import { getAdminTenantId } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

function isAuthed(req: NextRequest) {
  return !!req.cookies.get('admin_auth')?.value
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slotId: string }> }) {
  if (!isAuthed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const tenantId = await getAdminTenantId()
  const { slotId } = await params

  const slot = await findBoardSlot('jumaat', slotId, tenantId)
  if (!slot) return NextResponse.json({ error: 'Slot not found' }, { status: 404 })
  if (slot.status === 'SPONSORED') return NextResponse.json({ error: 'Already sponsored' }, { status: 409 })

  // Delegate to the shared PayNow order verify endpoint if there is an order reference.
  if (slot.order_reference) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const res = await fetch(`${appUrl}/api/orders/${slot.order_reference}/verify`, {
      method: 'POST',
      headers: { Cookie: req.headers.get('Cookie') ?? '' },
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      return NextResponse.json({ error: data.error ?? 'Verification failed' }, { status: res.status })
    }
  }

  const verified = await verifyBoardSlot('jumaat', slot.cycle, slotId, undefined, tenantId)
  if (!verified) return NextResponse.json({ error: 'Verification failed' }, { status: 500 })

  await appendBoardAuditEvent('jumaat', slot.cycle, {
    actor: 'admin',
    action: 'slot.verified',
    entity_type: 'BoardSlot',
    entity_id: slotId,
    after: { status: 'SPONSORED' },
  }, tenantId).catch(() => {})

  return NextResponse.json({ success: true, slot: verified })
}
