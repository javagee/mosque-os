import { NextResponse } from 'next/server'
import { getBooking, saveBooking } from '@/lib/facility-store'
import { getAdminTenantId } from '@/lib/tenant-scope'

export const dynamic = 'force-dynamic'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenantId = await getAdminTenantId()
  const { id } = await params
  const booking = await getBooking(id, tenantId)
  if (!booking) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { status, admin_notes } = await req.json()
  if (!['confirmed', 'rejected', 'cancelled'].includes(status)) {
    return NextResponse.json({ error: 'status must be confirmed, rejected or cancelled' }, { status: 400 })
  }
  const updated = { ...booking, status, admin_notes: admin_notes || booking.admin_notes }
  await saveBooking(updated, tenantId)
  return NextResponse.json(updated)
}
