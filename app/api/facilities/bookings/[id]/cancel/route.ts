import { NextResponse } from 'next/server'
import { getBooking, saveBooking } from '@/lib/facility-store'

export const dynamic = 'force-dynamic'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const booking = await getBooking(id)
  if (!booking) return NextResponse.json({ error: 'Booking not found' }, { status: 404 })

  const { email } = await req.json()
  if (!email || booking.organizer_email.toLowerCase() !== email.toLowerCase()) {
    return NextResponse.json({ error: 'Email does not match booking' }, { status: 403 })
  }
  if (booking.status === 'cancelled') {
    return NextResponse.json({ error: 'Already cancelled' }, { status: 400 })
  }
  if (booking.status === 'confirmed') {
    return NextResponse.json({ error: 'Confirmed bookings must be cancelled by admin' }, { status: 400 })
  }

  const updated = { ...booking, status: 'cancelled' as const }
  await saveBooking(updated)
  return NextResponse.json({ ok: true })
}
