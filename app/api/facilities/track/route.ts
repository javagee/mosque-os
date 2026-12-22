import { NextResponse } from 'next/server'
import { getBooking, getBookingsByEmail } from '@/lib/facility-store'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const ref = searchParams.get('ref')?.toUpperCase().trim()
  const email = searchParams.get('email')?.trim()

  if (!email) return NextResponse.json({ error: 'email required' }, { status: 400 })

  if (ref) {
    const booking = await getBooking(ref)
    if (!booking || booking.organizer_email.toLowerCase() !== email.toLowerCase()) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }
    return NextResponse.json([booking])
  }

  const bookings = await getBookingsByEmail(email)
  return NextResponse.json(bookings)
}
